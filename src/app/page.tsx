import type { Metadata } from "next";
import Link from "next/link";
import { Comparison } from "@/components/coverage";
import { UsChart } from "@/components/data-parts";
import { LeadStory } from "@/components/front";
import { Globe } from "@/components/globe";
import { Moment, Today } from "@/components/time";
import { Notice, Section, StoryCard, Unavailable } from "@/components/ui";
import { getUsIndicator } from "@/content/indicators";
import { mastheadLine } from "@/content/masthead";
import { isSpecific } from "@/lib/cluster";
import { oneEach } from "@/lib/compare";
import { formatDate } from "@/lib/format";
import { eachOnce } from "@/lib/front";
import { newsPlaces } from "@/lib/places";
import { clusterCard, contextFor, continues, developingCard, getDesk, reportOn, reportsOn } from "@/lib/stories";

export const revalidate = 900;
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const desk = await getDesk();

  // Each event once. The lead is the most widely reported specific event, and among the first few, one with background goes first.
  const events = eachOnce(desk.clusters.filter((c) => c.lead.category === "Original reporting" && isSpecific(c.lead.title)).slice(0, 40));
  const wide = events.filter(({ story }) => oneEach(story).length > 1);
  const candidates = (wide.length ? wide : events).slice(0, 4);
  const contexts = await Promise.all(candidates.map(({ story }) => contextFor(desk, story)));
  const at = Math.max(0, contexts.findIndex(Boolean));
  const first = candidates[at];

  // The comparison keeps one widely reported story for itself, so the same event is not told twice on the page.
  const compared = wide.filter((x) => x !== first).sort((a, b) => oneEach(b.story).length - oneEach(a.story).length)[0];
  const ranked = [...wide, ...events.filter((x) => !wide.includes(x))].filter((x) => x !== first && x !== compared).slice(0, 5);
  const told = [first, compared, ...ranked].flatMap((x) => (x ? [x.story, ...x.also] : []));

  // Stories that connected publishers are reporting too come before those known only from cited entries.
  const running = desk.leading.filter((s) => !told.some((c) => reportOn([c], s)));
  const direct = new Set(running.filter((s) => reportsOn(desk.clusters, s.events).length));
  const ongoing = [...running.filter((s) => direct.has(s)), ...running.filter((s) => !direct.has(s))].slice(0, 6);
  const lead = first ? clusterCard(first.story, first.also) : ongoing[0] && developingCard(ongoing[0]);
  const developing = first ? ongoing : ongoing.slice(1);

  const { list: inNews, rest } = newsPlaces(desk, new Set([...told.map((c) => c.id), ...ongoing.flatMap((s) => s.events.map((e) => e.id))]));

  return (
    <div className="wrap">
      <h1 className="sr">Worldview, today&rsquo;s news</h1>
      {mastheadLine() && <p className="masthead-line">{mastheadLine()}</p>}
      <div className="masthead">
        <p><Today iso={desk.today} /></p>
        {desk.news.checkedAt && <p>Updated <Moment iso={desk.news.checkedAt} clock /></p>}
      </div>

      {desk.news.state !== "fresh" && <div style={{ marginBottom: "var(--sp-32)" }}><Notice title={desk.news.checkedAt ? "This news may be out of date." : "Publishers’ feeds are not available."}>{desk.news.checkedAt ? <>Most publishers were last read <Moment iso={desk.news.checkedAt} />. Newer reports may be missing.</> : "Only entries from Wikipedia’s Current Events portal are listed for now."}</Notice></div>}
      <div className="section">
        {lead ? (
          <div className="briefing">
            <LeadStory card={lead} marker={!first || continues(desk, first.story) ? "Developing" : undefined} context={contexts[at]} compare={first && oneEach(first.story).length > 1 ? { href: `${lead.href}#coverage`, sources: oneEach(first.story).length } : undefined} />
            {ranked.length > 0 && <ol className="ranked" aria-label="More top stories">{ranked.map(({ story, also }) => <li key={story.id}><StoryCard card={clusterCard(story, also)} variant="brief" heading="h2" /></li>)}</ol>}
          </div>
        ) : <Unavailable source="Current news" url="https://en.wikipedia.org/wiki/Portal:Current_events" reason={desk.eventsError}>Neither the publisher feeds nor the Current Events portal answered. History, country pages and data still work.</Unavailable>}
      </div>

      {developing.length > 0 && (
        <Section title="Developing stories" more={{ href: "/live#developing", label: "All ongoing stories" }}>
          {/* A dense numbered list, set in type alone: the story, its latest turn and the day of it. */}
          <ol className="ranked dense">{developing.map((s) => {
            const latest = developingCard(s);
            return <li key={s.slug}><div><h3 className="headline"><Link href={latest.href}>{s.label}</Link></h3><p>{latest.title}</p></div><time dateTime={s.latest}>{formatDate(s.latest)}</time></li>;
          })}</ol>
        </Section>
      )}

      {compared && (
        <Section id="compare" title="One story, several newsrooms" more={{ href: "/live?kind=major", label: "More stories with several sources" }}>
          <Comparison story={compared.story} title link limit={2} />
        </Section>
      )}

      {inNews.length > 0 && (
        <Section title="The world at a glance" more={{ href: "/map", label: "Open the world map" }}>
          <Globe places={inNews} others={rest} days={7} latest={formatDate(desk.today)} />
        </Section>
      )}

      <Section title="In numbers" more={{ href: "/economy", label: "All US economic measures" }}>
        <div className="highlight"><UsChart indicator={getUsIndicator("us-inflation")!} range={10} height={280} /></div>
      </Section>
    </div>
  );
}
