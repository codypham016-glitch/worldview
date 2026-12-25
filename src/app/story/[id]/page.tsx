import type { Metadata } from "next";
import Link from "next/link";
import { ChangeList } from "@/components/changes";
import { placeOf } from "@/lib/card";
import { CoverageBar, CoverageRows, Differ } from "@/components/coverage";
import { UsChart } from "@/components/data-parts";
import { Context } from "@/components/front";
import { SaveButton } from "@/components/keep-buttons";
import { Connections, StoryHistory, StoryTop } from "@/components/story-parts";
import { Support } from "@/components/support";
import { Time } from "@/components/time";
import { Developing, LinkList, Section, SourceCount, WikiText } from "@/components/ui";
import { getHub } from "@/content/hubs";
import { getUsIndicator } from "@/content/indicators";
import { compareCoverage, oneEach } from "@/lib/compare";
import { plural } from "@/lib/format";
import { headlineOf } from "@/lib/front";
import { matchText } from "@/lib/search";
import { articleFor, site } from "@/lib/snapshot";
import { clusterCard, contextFor, continues, eventHref, eventText, explainersFor, getDesk, historyOf, profilesFor, relatedDeveloping, seriesInNews, timelinesFor } from "@/lib/stories";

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
        <p className="intro">Headlines are kept for seven days. Search for the subject to find newer reports.</p>
        <p className="actions"><Link className="btn" href="/live">Go to the live feed</Link></p>
      </div>
    );
  }
  const { article: lead, note } = headlineOf(story);
  const card = clusterCard(story);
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
  const compared = compareCoverage(story);
  const ids = new Set(story.articles.map((a) => a.id));
  const changes = desk.news.changes.filter((c) => ids.has(c.articleId));
  const readAt = Object.fromEntries(reports.map((a) => [a.publisherId, desk.news.status.flatMap((x) => (x.publisherId === a.publisherId && x.fetchedAt ? [x.fetchedAt] : [])).sort()[0]]));
  const oldestFirst = [...reports, ...more].sort((a, b) => a.published.localeCompare(b.published));

  return (
    <div className="wrap">
      <StoryTop
        crumbs={[["News", "/live"], ...(card!.hubs[0] ? [[getHub(card!.hubs[0])!.name, `/explore/${card!.hubs[0]}`] as [string, string]] : [["Other", "/live?subject=other"] as [string, string]])]}
        title={lead.title}
        meta={<>
          <span>First report <Time iso={story.first} /></span>
          {story.latest > story.first && <span>Latest <Time iso={story.latest} /></span>}
          {story.publishers.length > 1 ? <SourceCount names={story.publishers} /> : <span>1 source</span>}
        </>}
        flags={<>
          {note && <span>{note}.</span>}
          {lead.category !== "Original reporting" && <span>{lead.category}</span>}
          {changes.some((c) => c.kind === "correction") && <a href="#changes">Corrected by its publisher</a>}
          {wider && <span className="flag"><Developing /><Link href={`/developing/${encodeURIComponent(wider.slug)}`}>{wider.label}</Link></span>}
        </>}
        actions={<><a className="btn" href={lead.url}>Read the {lead.category === "Opinion" ? "opinion piece" : "report"} at {lead.publisher}</a><SaveButton item={{ key: `story:${story.id}`, href: lead.url, title: lead.title, type: `Report from ${lead.publisher}` }} /></>}
        picture={{ image: card!.image, alt: card!.image?.caption ?? "", hub: card!.hubs[0], country: placeOf(lead.title, countries) }}
      />
      <div className="split blocks">
        <div>
          {oldestFirst.length > 0 && (
            <Section id="coverage" title={reports.length > 1 ? "The news, newsroom by newsroom" : "The news"}>
              <Support articles={reports} compared={compared} readAt={readAt} />
              <CoverageBar reports={compared.reports} />
              <CoverageRows articles={oldestFirst.slice(0, 8)} summaries comparison={compared} />
              {oldestFirst.length > 8 && <details style={{ marginTop: "var(--sp-16)" }}><summary>{plural(oldestFirst.length - 8, "later report")}</summary><div style={{ marginTop: "var(--sp-16)" }}><CoverageRows articles={oldestFirst.slice(8)} summaries /></div></details>}
              <p className="source"><Link href="/how-it-works#compare">How reports are counted</Link></p>
            </Section>
          )}
          {compared.differ.length > 0 && <Section id="differ" title="Where reports differ"><Differ items={compared.differ} /></Section>}
          {context && <Section id="why" title={context.title}><Context context={context} plain /></Section>}
          <StoryHistory timeline={history} title={lead.title} />
          {series && <Section id="data" title="The figures behind it" more={{ href: `/economy#${series.slug}`, label: "All US measures" }}><UsChart indicator={series} /></Section>}
          {subject && <Section id="background" title={`Background: ${subject.name}`} more={{ href: `/profiles/${subject.slug}`, label: "Full profile" }}><WikiText article={articleFor(subject.wiki)!} paragraphs={1} retrieved={site.retrieved} /></Section>}
          {cited.length > 0 && <Section title="Related entries with citations" intro="Written by Wikipedia volunteers."><LinkList items={cited.map((e) => ({ href: eventHref(e), title: e.text }))} /></Section>}
          {changes.length > 0 && <Section id="changes" title="What has changed"><ChangeList changes={changes} /></Section>}
          {opinion.length > 0 && (
            <Section title="Opinion" intro={reports.length ? undefined : "An argument by its author. No news report is grouped with it."}>
              <CoverageRows articles={opinion} summaries={!reports.length} />
            </Section>
          )}
        </div>
        <Connections people={people} countries={countries} developing={related} timelines={timelinesFor(text).filter((t) => t !== history)} explainers={explainersFor(hubs, people)} />
      </div>
    </div>
  );
}
