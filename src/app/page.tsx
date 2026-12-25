import type { Metadata } from "next";
import Link from "next/link";
import { Comparison } from "@/components/coverage";
import { UsChart } from "@/components/data-parts";
import { LeadStory } from "@/components/front";
import { Globe } from "@/components/globe";
import { Moment, Today } from "@/components/time";
import { Developing, Notice, Section, StoryCard, Unavailable } from "@/components/ui";
import { getUsIndicator } from "@/content/indicators";
import { mastheadLine } from "@/content/masthead";
import { isSpecific } from "@/lib/cluster";
import { oneEach } from "@/lib/compare";
import { formatDate } from "@/lib/format";
import { eachOnce } from "@/lib/front";
import { newsPlaces } from "@/lib/places";
import { clusterCard, contextFor, continues, developingCard, getDesk, reportOn, reportsOn, splitHeadline } from "@/lib/stories";

export const revalidate = 900;
export const metadata: Metadata = { alternates: { canonical: "/" } };

const showLine = mastheadLine !== "MASTHEAD_LINE" || process.env.VERCEL_ENV !== "production";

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
  const ongoing = [...running.filter((s) => direct.has(s)), ...running.filter((s) => !direct.has(s))].slice(0, 9);
  const lead = first ? clusterCard(first.story, first.also) : ongoing[0] && developingCard(ongoing[0]);
  const developing = (first ? ongoing : ongoing.slice(1)).slice(0, 8);

  const { list: inNews, rest } = newsPlaces(desk, new Set([...told.map((c) => c.id), ...ongoing.flatMap((s) => s.events.map((e) => e.id))]));

  return (
    <div className="wrap">
      <h1 className="sr">Worldview, today&rsquo;s news</h1>
      {showLine && <p className="masthead-line">{mastheadLine}</p>}
      <div className="masthead">
        <p><Today iso={desk.today} /></p>
        {desk.news.checkedAt && <p>Updated <Moment iso={desk.news.checkedAt} clock /></p>}
      </div>

      {desk.news.state !== "fresh" && <div style={{ marginBottom: "var(--sp-32)" }}><Notice title={desk.news.checkedAt ? "This news may be out of date." : "Publishers’ feeds are not available."}>{desk.news.checkedAt ? <>Most publishers were last read <Moment iso={desk.news.checkedAt} />. Newer reports may be missing.</> : "Only entries from Wikipedia’s Current Events portal are listed for now."}</Notice></div>}
      <div className="section">
        {lead ? (
          <>
            <LeadStory front card={lead} marker={!first || continues(desk, first.story) ? <Developing /> : undefined} context={contexts[at]} compare={first && oneEach(first.story).length > 1 ? { href: `${lead.href}#coverage`, sources: oneEach(first.story).length } : undefined} />
            {ranked.length > 0 && <ol className="secondary" aria-label="More top stories">{ranked.map(({ story, also }) => <li key={story.id}><StoryCard card={{ ...clusterCard(story, also), summary: "" }} variant="row" heading="h2" /></li>)}</ol>}
          </>
        ) : <Unavailable source="Current news" url="https://en.wikipedia.org/wiki/Portal:Current_events" reason={desk.eventsError}>Neither the publisher feeds nor the Current Events portal answered. History, country pages and data still work.</Unavailable>}
      </div>

      {developing.length > 0 && (
        <Section title="Developing stories" more={{ href: "/live#developing", label: "All ongoing stories" }}>
          <ol className="dense">{developing.map((s) => <li key={s.slug}><Link href={`/developing/${encodeURIComponent(s.slug)}`}>{s.label}</Link><time dateTime={s.latest}>{formatDate(s.latest).replace(/ \d{4}$/, "")}</time><p>{splitHeadline(s.events[0]!.text).title}</p></li>)}</ol>
        </Section>
      )}

      {compared && (
        <Section id="compare" title="One story, several newsrooms" more={{ href: "/live?kind=major", label: "More stories with several sources" }}>
          <Comparison story={compared.story} />
        </Section>
      )}

      {inNews.length > 0 && (
        <Section title="Around the world this week" more={{ href: "/map", label: "Open the world map" }}>
          <Globe places={inNews} others={rest} />
        </Section>
      )}

      <Section title="In numbers" more={{ href: "/economy", label: "All US economic measures" }}>
        <UsChart indicator={getUsIndicator("us-inflation")!} range={10} height={280} big />
      </Section>
    </div>
  );
}
