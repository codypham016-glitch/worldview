import type { Metadata } from "next";
import Link from "next/link";
import { oneEach, CoverageRows } from "@/components/coverage";
import { SaveButton } from "@/components/keep-buttons";
import { Connections, ReportCertainty, StoryHistory, StoryTop } from "@/components/story-parts";
import { Time } from "@/components/time";
import { Aside, Facts, LinkList, Section, WikiText } from "@/components/ui";
import { getHub } from "@/content/hubs";
import { formatDateTime, plural } from "@/lib/format";
import { matchText } from "@/lib/search";
import { articleFor, countryName, site } from "@/lib/snapshot";
import { clusterCards, eventHref, eventText, explainersFor, getDesk, historyOf, profilesFor, relatedDeveloping, timelinesFor } from "@/lib/stories";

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
  const several = story.publishers.length > 1;

  return (
    <div className="wrap">
      <StoryTop
        crumbs={[["Live", "/live"], ...(card!.hubs[0] ? [[getHub(card!.hubs[0])!.name, `/explore/${card!.hubs[0]}`] as [string, string]] : [])]}
        title={lead.title}
        standfirst={lead.summary}
        meta={<>
          <span>Headline and summary: <strong>{lead.publisher}</strong></span>
          <span>Published <Time iso={lead.published} /></span>
          {story.latest > lead.published && <span>Latest report <Time iso={story.latest} /></span>}
          {countries.length > 0 && <span>{countries.slice(0, 3).map(countryName).join(", ")}</span>}
          {lead.category !== "Original reporting" && <span className="tag">{lead.category}</span>}
        </>}
        actions={<><a className="btn" href={lead.url}>Read the {lead.category === "Opinion" ? "opinion piece" : "report"} at {lead.publisher}</a><SaveButton item={{ key: `story:${story.id}`, href: lead.url, title: lead.title, type: `Report from ${lead.publisher}` }} /></>}
        picture={{ image: card!.image, pictured: card!.pictured, alt: card!.pictured ?? card!.image?.caption ?? "", hub: card!.hubs[0], country: countries[0] }}
      />
      <div className="split">
        <div>
          {reports.length > 0 && <Section id="coverage" title={several ? "What happened, newsroom by newsroom" : "What happened"} intro={several ? "The same event in each publisher’s own words. Compare what they put first and what they leave out." : undefined}>
            <CoverageRows articles={reports} summaries />
            {more.length > 0 && <details style={{ marginTop: 18 }}><summary>{plural(more.length, "more report")} from the same publishers</summary><CoverageRows articles={more} summaries /></details>}
          </Section>}
          {reports.length > 0 && <ReportCertainty story={story} />}
          {opinion.length > 0 && (
            <Section title="Opinion" intro={reports.length ? "Commentary, kept apart from reporting." : "This is an argument by its author. No connected publisher has a news report grouped with it, so nothing here is listed as known."}>
              <CoverageRows articles={opinion} summaries={!reports.length} />
            </Section>
          )}
          <StoryHistory timeline={historyOf(lead.title, hubs, subtopics)} title={lead.title} />
          {subject && <Section id="background" title={`Background: ${subject.name}`} more={{ href: `/profiles/${subject.slug}`, label: "Full profile" }}><WikiText article={articleFor(subject.wiki)!} paragraphs={1} retrieved={site.retrieved} /></Section>}
          {cited.length > 0 && <Section title="Related entries with citations" intro="From Wikipedia’s Current Events portal, each linked to its reports."><LinkList items={cited.map((e) => ({ href: eventHref(e), title: e.text }))} /></Section>}
        </div>
        <Connections people={people} countries={countries} developing={related} timelines={timelinesFor(text)} explainers={explainersFor(hubs, people)}>
          <Aside title="Story status"><Facts rows={[["First report", formatDateTime(story.first)], ["Latest report", formatDateTime(story.latest)], ["Coverage", `${plural(story.articles.length, "report")}, ${plural(story.publishers.length, "publisher")}`], ["Feeds checked", desk.news.checkedAt ? formatDateTime(desk.news.checkedAt) : ""]]} /></Aside>
        </Connections>
      </div>
    </div>
  );
}
