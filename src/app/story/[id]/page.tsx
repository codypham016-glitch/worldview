import type { Metadata } from "next";
import Link from "next/link";
import { ChangeList } from "@/components/changes";
import { CiteButton } from "@/components/cite";
import { CoverageRows, Differ, independence, oneCountry } from "@/components/coverage";
import { UsChart } from "@/components/data-parts";
import { Context } from "@/components/front";
import { SaveButton } from "@/components/keep-buttons";
import { Connections, StoryHistory, StoryTop } from "@/components/story-parts";
import { Time } from "@/components/time";
import { LinkList, Section, SourceCount, WikiText } from "@/components/ui";
import { StudiesSection } from "@/components/studies";
import { allSubtopics, getHub } from "@/content/hubs";
import { CITE } from "@/content/promise";
import { articleSource } from "@/lib/cite";
import { getUsIndicator } from "@/content/indicators";
import { agencyOf, compareCoverage, oneEach } from "@/lib/compare";
import { plural } from "@/lib/format";
import { headlineOf } from "@/lib/front";
import { matchText } from "@/lib/search";
import { researchQuery } from "@/lib/studies";
import { articleFor, countryName, site } from "@/lib/snapshot";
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
        <p className="intro">Worldview keeps publisher headlines for seven days and stores no articles. If you saved this page, search for its subject to find newer reports.</p>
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
  const topic = allSubtopics.find((t) => subtopics.includes(t.slug))?.name;
  const studyQueries = [researchQuery(lead.title), [topic, countries[0] && countryName(countries[0])].filter(Boolean).join(" ")];
  const oldestFirst = [...reports, ...more].sort((a, b) => a.published.localeCompare(b.published));

  return (
    <div className="wrap">
      <StoryTop
        crumbs={[["News", "/live"], ...(card!.hubs[0] ? [[getHub(card!.hubs[0])!.name, `/explore/${card!.hubs[0]}`] as [string, string]] : [["Other", "/live?subject=other"] as [string, string]])]}
        title={lead.title}
        marker={wider ? "Developing" : undefined}
        meta={<>
          <span>First report <Time iso={story.first} /></span>
          {story.latest > story.first && <span>Latest <Time iso={story.latest} /></span>}
          {story.publishers.length > 1 ? <SourceCount names={story.publishers} /> : <span>1 source</span>}
        </>}
        flags={<>
          {note && <span>{note}.</span>}
          {lead.category !== "Original reporting" && <span>{lead.category}</span>}
          {changes.some((c) => c.kind === "correction") && <a href="#changes">Corrected by its publisher</a>}
          {wider && <span>Update to <Link href={`/developing/${encodeURIComponent(wider.slug)}`}>{wider.label}</Link></span>}
        </>}
        actions={<><a className="btn" href={lead.url}>Read the {lead.category === "Opinion" ? "opinion piece" : "report"} at {lead.publisher}</a><SaveButton item={{ key: `story:${story.id}`, href: lead.url, title: lead.title, type: `Report from ${lead.publisher}` }} /><CiteButton label={CITE.story} what={`for ${plural(oldestFirst.length, "report")} in this story`} items={oldestFirst.map((a) => ({ label: a.publisher, source: articleSource(a, !!agencyOf(a)) }))} /></>}
        picture={{ image: card!.image, alt: card!.image?.caption ?? "", hub: card!.hubs[0], country: countries[0] }}
      />
      <div className="split">
        <div>
          {oldestFirst.length > 0 && (
            <Section id="coverage" title={reports.length > 1 ? "What happened, newsroom by newsroom" : "What happened"}>
              <CoverageRows articles={oldestFirst.slice(0, 8)} summaries comparison={compared} />
              {oldestFirst.length > 8 && <details style={{ marginTop: "var(--sp-16)" }}><summary>{plural(oldestFirst.length - 8, "later report")}</summary><div style={{ marginTop: "var(--sp-16)" }}><CoverageRows articles={oldestFirst.slice(8)} summaries /></div></details>}
              <p className="source">{independence(compared)}{oneCountry(compared)}</p>
            </Section>
          )}
          {context && <Section id="why" title={context.title}><Context context={context} plain /></Section>}
          {compared.differ.length > 0 && <Section id="differ" title="Where reports differ"><Differ items={compared.differ} /></Section>}
          <StoryHistory timeline={history} title={lead.title} />
          {series && <Section id="data" title="The figures behind it" more={{ href: `/economy#${series.slug}`, label: "All US measures" }}><UsChart indicator={series} /></Section>}
          {subject && <Section id="background" title={`Background: ${subject.name}`} more={{ href: `/profiles/${subject.slug}`, label: "Full profile" }}><WikiText article={articleFor(subject.wiki)!} paragraphs={1} retrieved={site.retrieved} /></Section>}
          <StudiesSection queries={studyQueries} />
          {cited.length > 0 && <Section title="Related entries with citations"><LinkList items={cited.map((e) => ({ href: eventHref(e), title: e.text }))} /></Section>}
          {changes.length > 0 && <Section id="changes" title="What has changed"><ChangeList changes={changes} /></Section>}
          {opinion.length > 0 && (
            <Section title="Opinion" intro={reports.length ? undefined : "No news report is grouped with it yet."}>
              <CoverageRows articles={opinion} summaries={!reports.length} />
            </Section>
          )}
        </div>
        <Connections people={people} countries={countries} developing={related} timelines={timelinesFor(text).filter((t) => t !== history)} explainers={explainersFor(hubs, people)} />
      </div>
    </div>
  );
}
