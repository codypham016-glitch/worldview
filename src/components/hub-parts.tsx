import Link from "next/link";
import type { ReactNode } from "react";
import { PaperCard } from "@/components/data-parts";
import { Columns, LeadStory } from "@/components/front";
import { HistoryLine, pointsOf } from "@/components/history-line";
import { FollowButton } from "@/components/keep-buttons";
import { LinkList, Notice, PageHead, Section, StoryCard, StoryList } from "@/components/ui";
import { explainers } from "@/content/explainers";
import { hubs, type Hub } from "@/content/hubs";
import { papers, reports } from "@/content/library";
import { timelines } from "@/content/timelines";
import type { CardData } from "@/lib/card";
import { type CurrentEvent } from "@/lib/current-events";
import { formatDate, plural } from "@/lib/format";
import { currentCards, currentFor, eventClass, pictured, type Desk } from "@/lib/stories";
import { inSentence } from "@/lib/text";
import { Moment } from "./time";

export interface HubProps { hub: Hub; desk: Desk; cards: CardData[] }

/** News for one subject with licensed pictures. The first card is the strongest one that has a photograph. */
export async function hubCards(desk: Desk, hub: Hub, limit = 13): Promise<CardData[]> {
  const cards = currentCards(desk, (x) => x.hubs.includes(hub.slug), limit, new Set(), hub.slug);
  const shown = [...(await pictured(desk, cards.slice(0, 7))), ...cards.slice(7)];
  const lead = shown.slice(0, 4).find((c) => c.image) ?? shown[0];
  return lead ? [lead, ...shown.filter((c) => c !== lead)] : [];
}

export function HubHead({ hub, desk, art, top }: { hub: Hub; desk: Desk; art?: ReactNode; top?: boolean }) {
  const checked = desk.news.checkedAt ?? desk.eventsAt;
  return (
    <PageHead title={hub.name} intro={hub.intro} crumbs={[["Explore", "/explore"]]} art={art} artTop={top}
      actions={<FollowButton item={{ kind: "hub", id: hub.slug, title: hub.name, href: `/explore/${hub.slug}` }} />}
      updated={checked ? <>News checked <Moment iso={checked} />.</> : undefined} />
  );
}

export const NoNews = ({ desk }: { desk: Desk }) => <Notice title="No current reports were found.">{desk.eventsError ? `The news source did not respond: ${desk.eventsError}.` : "The connected sources have listed nothing on this subject in four weeks."}</Notice>;
export const allNews = (hub: Hub) => ({ href: `/live?subject=${hub.slug}`, label: `All ${hub.slug === "technology" ? hub.short : hub.short.toLowerCase()} news` });

/** A lead story with a row of headlines under it. */
export function LeadNews({ hub, desk, cards }: HubProps) {
  const [lead, ...rest] = cards;
  if (!lead) return <Section id="now" title="Current developments"><NoNews desk={desk} /></Section>;
  return (
    <>
      <div id="now" className="section"><LeadStory card={lead} /></div>
      <Section title="Current developments" more={allNews(hub)}>
        <Columns at="repeat(3, minmax(0, 1fr))">
          {[0, 1].map((i) => rest[i] && <ul className="list tight" key={rest[i].key}><li><StoryCard card={rest[i]} /></li>{rest[i + 6] && <li><StoryCard card={rest[i + 6]!} variant="brief" /></li>}</ul>)}
          <StoryList cards={rest.slice(2, 6)} variant="brief" />
        </Columns>
      </Section>
    </>
  );
}

/** Headlines in columns with one picture, for hubs that open with something other than news. */
export function ColumnNews({ hub, desk, cards }: HubProps) {
  const [lead, ...rest] = cards;
  return (
    <Section id="now" title="Current developments" more={allNews(hub)}>
      {lead ? (
        <Columns at="minmax(0, 5fr) minmax(0, 3.5fr) minmax(0, 3.5fr)">
          <StoryCard card={lead} variant="feature" />
          <StoryList cards={rest.slice(0, 5)} variant="brief" />
          <StoryList cards={rest.slice(5, 10)} variant="brief" />
        </Columns>
      ) : <NoNews desk={desk} />}
    </Section>
  );
}

const DAY = 86_400_000;
/** Entries per day over four weeks, newest on the right. */
export function Activity({ events, latestDay, days = 28 }: { events: CurrentEvent[]; latestDay: string; days?: number }) {
  const end = Date.parse(latestDay);
  const counts = Array.from({ length: days }, () => 0);
  for (const e of events) { const i = days - 1 - Math.round((end - Date.parse(e.date)) / DAY); if (i >= 0 && i < days) counts[i]!++; }
  const max = Math.max(3, ...counts);
  return (
    <svg className="activity" viewBox={`0 0 ${days * 6} 34`} role="img" aria-label={`Entries on ${counts.filter(Boolean).length} of the past ${days} days`}>
      {counts.map((n, i) => { const h = n ? Math.max(6, (n / max) * 32) : 2; return <rect key={i} className={n ? undefined : "none"} x={i * 6} y={34 - h} width={4} height={h} />; })}
    </svg>
  );
}

/** Stories a subject keeps returning to, with their pace of reporting. */
export const hubStories = (desk: Desk, hub: Hub, n = 5) => desk.developing.filter((s) => s.days > 1 && eventClass(s.events[0]!).hubs.includes(hub.slug)).sort((a, b) => b.events.length - a.events.length).slice(0, n);

export function Issues({ hub, desk, stories = true }: { hub: Hub; desk: Desk; stories?: boolean }) {
  const now = stories ? hubStories(desk, hub, 4) : [];
  const list = <ul className="list">{hub.issues.map((i) => <li key={i.title} className="story"><h3 className="headline"><Link href={i.href}>{i.title}</Link></h3><p className="measure">{i.body}</p></li>)}</ul>;
  return (
    <Section id="issues" title="The larger questions">
      {now.length ? <Columns at="minmax(0, 7fr) minmax(0, 5fr)">{list}<div><h3 className="column-title">Stories still developing</h3><LinkList items={now.map((s) => ({ href: `/developing/${encodeURIComponent(s.slug)}`, title: s.label, note: `${plural(s.events.length, "update")}, latest ${formatDate(s.latest)}` }))} /></div></Columns>
        : <Columns>{hub.issues.map((i) => <div key={i.title} className="story"><h3 className="headline"><Link href={i.href}>{i.title}</Link></h3><p>{i.body}</p></div>)}</Columns>}
    </Section>
  );
}

/** The subject's main timeline drawn as a history line, with its other timelines listed under it. */
export function HubHistory({ hub, desk, main }: { hub: Hub; desk: Desk; main: string }) {
  const t = timelines.find((x) => x.slug === main)!;
  const topics = new Set(hub.subtopics.map((x) => x.slug));
  const others = timelines.filter((x) => x !== t && (x.hub === hub.slug || x.subtopics.some((s) => topics.has(s)))).slice(0, 4);
  const now = currentFor(desk, t);
  return (
    <div className="band" id="history">
      <div className="wrap">
        <Section title="How we got here" more={{ href: "/history", label: "All timelines" }}>
          <div className="story feature" style={{ marginBottom: "var(--sp-48)" }}><h3 className="headline"><Link href={`/history/${t.slug}`}>{t.title}</Link></h3><p className="measure">{t.summary}</p></div>
          <HistoryLine points={pointsOf(t, 5)} now={now ? <Link href={now.href}>{now.title}</Link> : <Link href={`/history/${t.slug}#today`}>Where things stand now</Link>} />
          {others.length > 0 && <p className="inline-links" style={{ marginTop: "var(--sp-48)" }}><span className="muted" style={{ paddingBlock: "var(--sp-4)" }}>More history:</span>{others.map((o) => <Link key={o.slug} href={`/history/${o.slug}`}>{o.title}</Link>)}</p>}
        </Section>
      </div>
    </div>
  );
}

export const Topics = ({ hub }: { hub: Hub }) => (
  <Section id="topics" title="Topics" intro="Each topic has its own overview, news and reading.">
    <ul className="grid cols-3" style={{ rowGap: "var(--sp-24)" }}>{hub.subtopics.map((t) => <li key={t.slug}><h3 style={{ fontSize: "var(--fs-17)" }}><Link href={`/explore/${hub.slug}/${t.slug}`}>{t.name}</Link></h3><p className="small muted" style={{ marginTop: "var(--sp-4)" }}>{t.intro}</p></li>)}</ul>
  </Section>
);

export function Reading({ hub, title = "Research and explainers" }: { hub: Hub; title?: string }) {
  const mine = papers.filter((p) => p.hub === hub.slug), shelf = reports.filter((r) => r.hub === hub.slug), guides = explainers.filter((x) => x.hub === hub.slug);
  return (
    <Section id="research" title={title} more={{ href: "/research", label: "Research library" }}>
      <Columns at="minmax(0, 7fr) minmax(0, 5fr)">
        {mine.length ? <ul className="list">{mine.slice(-4).reverse().map((p) => <li key={p.slug}><PaperCard paper={p} /></li>)}</ul>
          : <div><h3 className="column-title">Regular reports</h3><LinkList items={shelf.map((r) => ({ href: r.url, title: r.title, note: `${r.publisher}. ${r.about}` }))} /></div>}
        <div className="stack-lg">
          {guides.length > 0 && <div><h3 className="column-title">Explainers</h3><LinkList items={guides.map((x) => ({ href: `/research/explainers/${x.slug}`, title: x.title, note: x.question }))} /></div>}
          {mine.length > 0 && shelf.length > 0 && <div><h3 className="column-title">Regular reports</h3><LinkList items={shelf.map((r) => ({ href: r.url, title: r.title, note: `${r.publisher}, ${inSentence(r.cadence)}` }))} /></div>}
        </div>
      </Columns>
    </Section>
  );
}

export const References = ({ hub }: { hub: Hub }) => (
  <Section id="sources" title="Go to the source">
    <Columns at="minmax(0, 8.4fr) minmax(0, 3.6fr)">
      <ul className="terms">{hub.references.map((r) => <li key={r.url}><a href={r.url}>{r.name}</a><span>{r.note}</span></li>)}</ul>
      <div><h3 className="column-title">Other subjects</h3><LinkList items={hubs.filter((h) => h !== hub).map((h) => ({ href: `/explore/${h.slug}`, title: h.name }))} /></div>
    </Columns>
  </Section>
);
