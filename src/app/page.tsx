import type { Metadata } from "next";
import Link from "next/link";
import { Comparison } from "@/components/coverage";
import { UsChart } from "@/components/data-parts";
import { Columns, LeadStory } from "@/components/front";
import { Globe } from "@/components/globe";
import { Notice, Section, SectionTabs, StoryList, Unavailable } from "@/components/ui";
import { explainers, readingMinutes } from "@/content/explainers";
import { hubs } from "@/content/hubs";
import { getUsIndicator } from "@/content/indicators";
import { allEvents, questionFor, timelines } from "@/content/timelines";
import { isSpecific } from "@/lib/cluster";
import { oneEach } from "@/lib/compare";
import { formatDate, plural } from "@/lib/format";
import { newsPlaces, places } from "@/lib/places";
import { clusterCard, clusterCards, contextFor, currentCards, developingCard, getDesk, reportOn, reportsOn, timelinesFor, withImages } from "@/lib/stories";
import { Moment } from "@/components/time";

export const revalidate = 900;
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const desk = await getDesk();

  // The lead is the most widely reported specific event. Among the first few, one with background
  // to explain it and a picture that fits goes first.
  const top = desk.clusters.filter((c) => c.lead.category === "Original reporting").slice(0, 14);
  const wide = top.filter((c) => oneEach(c).length > 1 && isSpecific(c.lead.title));
  const candidates = (wide.length ? wide : top).slice(0, 4);
  const [candidateCards, contexts] = await Promise.all([clusterCards(candidates, desk.developing), Promise.all(candidates.map((c) => contextFor(desk, c)))]);
  const worth = candidates.map((_, i) => (contexts[i] ? 2 : 0) + (candidateCards[i]!.image ? 1 : 0));
  const at = Math.max(0, worth.indexOf(Math.max(...worth)));
  const leadStory = candidates[at];
  // Stories that connected publishers are reporting too come before those known only from cited entries.
  const running = desk.leading.filter((s) => !leadStory || !reportOn([leadStory], s));
  const direct = new Set(running.filter((s) => reportsOn(desk.clusters, s.events).length));
  const ongoing = [...running.filter((s) => direct.has(s)), ...running.filter((s) => !direct.has(s))];
  const lead = candidateCards[at] ?? (await withImages(ongoing.slice(0, 1).map((s) => ({ card: developingCard(s), article: s.article }))))[0];
  const context = contexts[at];

  // One story per subject and country beside the lead, so a single large event does not fill the briefing.
  const others = [...wide, ...top.filter((c) => !wide.includes(c) && isSpecific(c.lead.title))].filter((c) => c !== leadStory);
  const seconds = others.filter((c, i) => others.findIndex((o) => o.lead.countries[0] === c.lead.countries[0] && o.lead.hubs[0] === c.lead.hubs[0]) === i).slice(0, 3);
  const second = seconds.length ? seconds.map(clusterCard) : ongoing.slice(1, 4).map(developingCard);

  const compared = leadStory && oneEach(leadStory).length > 1 ? leadStory : wide[0];
  const alsoCovered = others.filter((c) => c !== compared && !seconds.includes(c) && oneEach(c).length > 1).slice(0, 3);

  const { list: inNews, rest } = newsPlaces(desk);

  // What the main stories connect to: a timeline and an explainer when one fits, otherwise a daily choice.
  const day = Math.floor(Date.parse(desk.today) / 86_400_000);
  const headlines = [...top.map((c) => c.lead.title), ...desk.leading.map((s) => s.label)].join(". ");
  const behind = timelinesFor(headlines);
  const line = behind[0] ?? timelines[day % timelines.length]!;
  const guide = explainers.find((x) => behind.some((t) => t.slug === x.timeline) && x.timeline !== line.slug) ?? explainers.filter((x) => x.timeline !== line.slug)[day % (explainers.length - 1)]!;
  // Without an anniversary, a turning point from the timelines behind the news comes before one from any subject.
  const near = new Set((behind.length ? behind : [line]).map((t) => t.slug));
  const turning = allEvents.filter((e) => e.turning && near.has(e.timeline.slug));
  const onThisDay = allEvents.find((e) => e.date.length === 10 && e.date.slice(5) === desk.today.slice(5));
  const past = onThisDay ?? turning[day % turning.length]!;

  const used = new Set<string>([leadStory, compared, ...seconds, ...alsoCovered].flatMap((c) => (c ? [c.id] : [])));
  const subjects = hubs.map((h) => ({ h, card: currentCards(desk, (x) => x.hubs.includes(h.slug), 1, used, h.slug)[0] }));

  return (
    <div className="wrap">
      <SectionTabs of="Today" current="/" />
      <header className="front">
        <h1>Today&rsquo;s briefing</h1>
        <p>{formatDate(desk.today)}{desk.news.checkedAt && <>. News checked <Moment iso={desk.news.checkedAt} /></>}</p>
      </header>

      {desk.news.state !== "fresh" && <div style={{ marginBottom: "var(--sp-32)" }}><Notice title={desk.news.checkedAt ? "This news may be out of date." : "Publishers’ feeds are not available."}>{desk.news.checkedAt ? <>Most publishers were last read <Moment iso={desk.news.checkedAt} />. Newer reports may be missing.</> : "Only entries from Wikipedia’s Current Events portal are listed for now."}</Notice></div>}
      <div className="section">
        {lead ? (
          <div className="briefing">
            <LeadStory card={lead} context={context} compare={compared && compared === leadStory ? { href: "#compare", publishers: oneEach(compared).length } : undefined} />
            {second.length > 0 && <aside aria-label="More top stories"><StoryList cards={second} variant="brief" heading="h2" /></aside>}
          </div>
        ) : <Unavailable source="Current news" url="https://en.wikipedia.org/wiki/Portal:Current_events" reason={desk.eventsError}>Neither the publisher feeds nor the Current Events portal answered. History, country pages and data below still work.</Unavailable>}
        {ongoing.length > 0 && (
          <div className="ongoing">
            <h2>Ongoing stories</h2>
            <ul>{ongoing.slice(0, 4).map((s) => <li key={s.slug}><Link href={`/developing/${encodeURIComponent(s.slug)}`}>{s.label}</Link></li>)}<li><Link href="/live">All live news</Link></li></ul>
          </div>
        )}
      </div>

      {compared && (
        <Section id="compare" title="Compare the coverage" more={{ href: "/live?kind=major", label: "More stories with several publishers" }} intro={compared === leadStory ? "How different newsrooms put today’s main story." : "One event, as different newsrooms put it."}>
          <Comparison story={compared} title={compared !== leadStory} link />
          {alsoCovered.length > 0 && (
            <div className="also">
              <h3 className="column-title">Also reported by several publishers</h3>
              <ul>
                {alsoCovered.map((c) => (
                  <li key={c.id} className="story brief">
                    <h4 className="headline"><Link href={`/story/${c.id}`}>{c.lead.title}</Link></h4>
                    <div className="meta"><strong>{plural(oneEach(c).length, "publisher")}</strong><span>{oneEach(c).slice(0, 3).map((a) => a.publisher).join(", ")}</span></div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>
      )}

      {inNews.length > 0 && (
        <Section title="The world at a glance" more={{ href: "/map", label: "Open the world map" }} intro={`Countries named in the most stories over the seven days to ${formatDate(desk.today)}.`}>
          <Globe places={inNews} others={rest} days={7} latest={formatDate(desk.today)} />
        </Section>
      )}

      <Section title="Understand the background" more={{ href: "/research", label: "All explainers and research" }}>
        <Columns at="minmax(0, 5fr) minmax(0, 7fr)">
          <ul className="list">
            <li className="story">
              <h3 className="headline"><Link href={`/history/${line.slug}`}>{questionFor(line)}</Link></h3>
              <p>{line.summary}</p>
              <div className="meta"><strong>Timeline</strong><span>{plural(line.events.length, "event")} since {line.events[0]!.date.slice(0, 4)}</span></div>
            </li>
            <li className="story">
              <h3 className="headline"><Link href={`/research/explainers/${guide.slug}`}>{guide.question}</Link></h3>
              <div className="meta"><strong>Explainer</strong><span>{guide.title}</span><span>{readingMinutes(guide)} min read</span></div>
            </li>
            <li className="story">
              <h3 className="headline"><Link href={`/history/${past.timeline.slug}/${past.slug}`}>{past.title}</Link></h3>
              <div className="meta"><strong>{onThisDay ? "On this day" : "Turning point"}</strong><span>{formatDate(past.date)}</span></div>
            </li>
          </ul>
          <UsChart indicator={getUsIndicator("us-inflation")!} range={10} height={280} />
        </Columns>
      </Section>

      <Section title="Explore" more={{ href: "/explore", label: "All subjects and topics" }}>
        <ul className="routes">
          {subjects.map(({ h, card }) => (
            <li key={h.slug}>
              <h3><Link href={`/explore/${h.slug}`}>{h.name}</Link></h3>
              {card && <p className="latest"><Link href={card.href}>{card.title}</Link></p>}
            </li>
          ))}
        </ul>
        <ul className="shelf" aria-label="Reference">
          {[["Timelines", "/history"], ["People and organizations", "/profiles"], ["Elections", "/elections"], ["US economy", "/economy"], ["Country data", "/research/data"], ["Following", "/following"], ["Sources and methods", "/sources"]].map(([label, href]) => <li key={href}><Link className="chip" href={href!}>{label}</Link></li>)}
        </ul>
      </Section>
    </div>
  );
}
