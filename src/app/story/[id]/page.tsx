import type { Metadata } from "next";
import Link from "next/link";
import { ChangeList } from "@/components/changes";
import { Comparison, CoverageRows } from "@/components/coverage";
import { UsChart } from "@/components/data-parts";
import { Context } from "@/components/front";
import { SaveButton } from "@/components/keep-buttons";
import { Connections, ReportCertainty, StoryHistory, StoryTop } from "@/components/story-parts";
import { Moment, Time } from "@/components/time";
import { Aside, Facts, LinkList, Section, WikiText } from "@/components/ui";
import { getHub } from "@/content/hubs";
import { getUsIndicator } from "@/content/indicators";
import { oneEach } from "@/lib/compare";
import { plural } from "@/lib/format";
import { matchText } from "@/lib/search";
import { articleFor, site } from "@/lib/snapshot";
import { clusterCards, contextFor, continues, eventHref, eventText, explainersFor, getDesk, historyOf, profilesFor, relatedDeveloping, seriesInNews, timelinesFor } from "@/lib/stories";

export const revalidate = 600;
type Params = { params: Promise<{ id: string }> };
const find = async (params: Params["params"]) => { const { id } = await params; const desk = await getDesk(); return { desk, story: desk.clusters.find((c) => c.id === id || c.articles.some((a) => a.id === id)) }; };
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { story } = await find(params);
  return story ? { title: story.lead.title, description: story.lead.summary || undefined } : { title: "Story no longer listed", robots: { index: false } };
}

export default async function Story({ params }: Params) {
  const { desk, story } = await find(params);
  if (!story) {
    return (
      <div className="wrap page-head">
        <h1>This story is no longer listed</h1>
        <p className="intro">Worldview keeps publisher headlines for seven days and stores no articles. If you saved this page, search for its subject to find newer reports.</p>
        <p className="actions"><Link className="btn" href="/live">Go to the live feed</Link></p>
      </div>
    );
  }
  const { lead } = story;
  const [card] = await clusterCards([story], desk.developing);
  const text = story.articles.map((a) => `${a.title}. ${a.summary}`).join(" ");
  const people = profilesFor(text);
  const countries = [...new Set(story.articles.flatMap((a) => a.countries))];
  const hubs = [...new Set(story.articles.flatMap((a) => a.hubs))];
  const subtopics = [...new Set(story.articles.flatMap((a) => a.subtopics))];
  const reports = oneEach(story);
  const more = story.articles.filter((a) => a.category !== "Opinion" && !reports.includes(a));
  const opinion = story.articles.filter((a) => a.category === "Opinion");
  const cited = desk.events.map((e) => ({ e, s: matchText(eventText(e), lead.title.split(/\s+/).slice(0, 4).join(" ")) })).filter((x) => x.s > 0).slice(0, 4).map((x) => x.e);
  const related = relatedDeveloping(desk, cited.flatMap((e) => e.topics.flatMap((t) => (t.article ? [t.article] : []))));
  // Someone or something the headline itself names, so the background is about the story and not a passing mention.
  const subject = profilesFor(lead.title).find((p) => articleFor(p.wiki));
  const context = await contextFor(desk, story);
  const wider = continues(desk, story);
  const history = historyOf(lead.title, hubs, subtopics);
  const series = getUsIndicator(seriesInNews(story) ?? "");
  // Different accounts of the event itself, so the opening does not rest on the lead publisher alone.
  const accounts = reports.filter((a) => a.summary && a.summary !== lead.summary).slice(0, 2);
  const ids = new Set(story.articles.map((a) => a.id));
  const changes = desk.news.changes.filter((c) => ids.has(c.articleId));
  const seen = story.articles.flatMap((a) => (a.firstSeen ? [a.firstSeen] : [])).sort()[0];
  const oldestFirst = [...reports, ...more].sort((a, b) => a.published.localeCompare(b.published));

  return (
    <div className="wrap">
      <StoryTop
        crumbs={[["Today", "/"], ...(card!.hubs[0] ? [[getHub(card!.hubs[0])!.name, `/explore/${card!.hubs[0]}`] as [string, string]] : [])]}
        title={lead.title}
        meta={<>
          <span>Headline from <strong>{lead.publisher}</strong></span>
          <span>Published <Time iso={lead.published} /></span>
          {story.latest > lead.published && <span>Latest report <Time iso={story.latest} /></span>}
          {lead.category !== "Original reporting" && <span className="tag">{lead.category}</span>}
          {changes.some((c) => c.kind === "correction") && <span className="flag"><a href="#changes">Corrected by its publisher</a></span>}
          {wider && <span className="flag">Update to <Link href={`/developing/${encodeURIComponent(wider.slug)}`}>{wider.label}</Link></span>}
        </>}
        actions={<><a className="btn" href={lead.url}>Read the {lead.category === "Opinion" ? "opinion piece" : "report"} at {lead.publisher}</a><SaveButton item={{ key: `story:${story.id}`, href: lead.url, title: lead.title, type: `Report from ${lead.publisher}` }} /></>}
        picture={{ image: card!.image, pictured: card!.pictured, alt: card!.pictured ?? card!.image?.caption ?? "", hub: card!.hubs[0], country: countries[0] }}
      />
      {(lead.summary || accounts.length > 0 || context) && (
        <div className={`section${context ? " split wide-side" : ""}`}>
          <section id="happened">
            <h2 className="half-title">What happened</h2>
            <div className="reading">
              {lead.summary ? <p className="report-text">{lead.summary} <cite className="small muted">{lead.publisher}</cite></p> : accounts.length === 0 && <p>{lead.publisher} gives no summary with its headline. Open the report for the details.</p>}
              {accounts.map((a) => <p key={a.id} className="report-text">{a.summary} <cite className="small muted">{a.publisher}</cite></p>)}
            </div>
          </section>
          {context && <section id="why"><Context context={context} heading="h2" /></section>}
        </div>
      )}
      {reports.length > 1 && (
        <Section id="coverage" title="How different sources report it" intro="The same event in each publisher’s own headline.">
          <Comparison story={story} />
        </Section>
      )}
      <div className="split">
        <div>
          {reports.length > 0 && <ReportCertainty story={story} />}
          <StoryHistory timeline={history} title={lead.title} />
          {series && <Section id="data" title="The figures behind it" more={{ href: `/economy#${series.slug}`, label: "All US measures" }}><UsChart indicator={series} /></Section>}
          {subject && <Section id="background" title={`Background: ${subject.name}`} more={{ href: `/profiles/${subject.slug}`, label: "Full profile" }}><WikiText article={articleFor(subject.wiki)!} paragraphs={1} retrieved={site.retrieved} /></Section>}
          {cited.length > 0 && <Section title="Related entries with citations" intro="Written by Wikipedia volunteers, each linked to the reports it cites."><LinkList items={cited.map((e) => ({ href: eventHref(e), title: e.text }))} /></Section>}
          {oldestFirst.length > 0 && (
            <Section id="sources" title="Original sources" intro={oldestFirst.length > 1 ? "Every report in this group, first to latest." : undefined}>
              <CoverageRows articles={oldestFirst.slice(0, 8)} summaries />
              {oldestFirst.length > 8 && <details style={{ marginTop: "var(--sp-16)" }}><summary>{plural(oldestFirst.length - 8, "later report")}</summary><div style={{ marginTop: "var(--sp-16)" }}><CoverageRows articles={oldestFirst.slice(8)} summaries /></div></details>}
            </Section>
          )}
          {changes.length > 0 && <Section id="changes" title="What has changed" intro="Differences between what these publishers’ feeds said earlier and now."><ChangeList changes={changes} /></Section>}
          {opinion.length > 0 && (
            <Section title="Opinion" intro={reports.length ? "Commentary, kept apart from reporting." : "This is an argument by its author. No connected publisher has a news report grouped with it, so nothing here is listed as known."}>
              <CoverageRows articles={opinion} summaries={!reports.length} />
            </Section>
          )}
        </div>
        <Connections people={people} countries={countries} developing={related} timelines={timelinesFor(text).filter((t) => t !== history)} explainers={explainersFor(hubs, people)}>
          <Aside title="Story status"><Facts rows={[["First report", <Moment iso={story.first} />], ["Latest report", <Moment iso={story.latest} />], ["Coverage", `${plural(story.articles.length, "report")}, ${plural(story.publishers.length, "publisher")}`], ["First seen here", seen ? <Moment iso={seen} /> : ""], ["Last checked", desk.news.checkedAt ? <Moment iso={desk.news.checkedAt} /> : ""]]} /></Aside>
        </Connections>
      </div>
    </div>
  );
}
