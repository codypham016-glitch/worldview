import type { Metadata } from "next";
import Link from "next/link";
import { Columns, developingUpdates, LeadStory } from "@/components/front";
import { Aside, LinkList, Notice, PageHead, Section, StoryCard, StoryList, Unavailable } from "@/components/ui";
import { hubs } from "@/content/hubs";
import { publishers } from "@/content/sources";
import type { CardData } from "@/lib/card";
import { groupPublishers } from "@/lib/current-events";
import { formatDate, formatDateTime, plural } from "@/lib/format";
import { countries, countryName, getCountry } from "@/lib/snapshot";
import { clusterCard, clusterCards, clusterHubs, developingCard, eventCard, eventCountries, eventClass, getDesk, withImages } from "@/lib/stories";
import { getEventsOn, WINDOW_DAYS } from "@/lib/wikipedia";

export const metadata: Metadata = { title: "Live news and developing stories", description: "Cited reports from many publishers, grouped by story and filtered by subject, country, publisher and date." };
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 80) ?? "";
const PAGE = 30;

export default async function Live({ searchParams }: { searchParams: Promise<Search> }) {
  const q = await searchParams;
  const f = { subject: one(q.subject), country: one(q.country).toUpperCase(), publisher: one(q.publisher), date: one(q.date), kind: one(q.kind), from: one(q.from) };
  const show = Math.min(400, Math.max(PAGE, Number(one(q.show)) || PAGE));
  const desk = await getDesk();

  const validDate = /^20\d\d-\d\d-\d\d$/.test(f.date) && f.date <= desk.today && !Number.isNaN(Date.parse(f.date)) ? f.date : "";
  // Dates outside the four-week window are read from that day's page.
  const older = validDate && !desk.events.some((e) => e.date === validDate) ? await getEventsOn(validDate) : undefined;
  const events = older ? (older.ok ? older.data : []) : desk.events;
  const subject = (list: string[]) => !f.subject || (f.subject === "other" ? list.length === 0 : list.includes(f.subject));
  const via = (name: string) => name.replace(/^.*\bvia\s+/i, "").trim().toLowerCase();

  const fromEvents: CardData[] = f.from ? [] : events
    .filter((e) => subject(eventClass(e).hubs) && (!f.country || eventCountries(e).includes(f.country)) && (!validDate || e.date === validDate)
      && (!f.publisher || e.sources.some((s) => via(s.publisher) === f.publisher.toLowerCase())) && (f.kind !== "major" || new Set(e.sources.map((s) => via(s.publisher))).size > 1))
    .map(eventCard);
  const clusters = desk.clusters
    .filter((c) => subject(clusterHubs(c)) && (!f.country || c.articles.some((a) => a.countries.includes(f.country))) && (!validDate || c.articles.some((a) => a.published.startsWith(validDate)))
      && (!f.publisher || c.publishers.some((p) => p.toLowerCase() === f.publisher.toLowerCase())) && (f.kind !== "major" || c.publishers.length > 1)
      && (!f.from || c.articles.some((a) => (publishers.find((p) => p.id === a.publisherId)?.based === "United States") === (f.from === "us"))));
  const cards = [...clusters.map(clusterCard), ...fromEvents].sort((a, b) => (b.updated ?? b.date).localeCompare(a.updated ?? a.date));
  const days = new Map<string, CardData[]>();
  for (const c of cards.slice(0, show)) { const d = (c.updated ?? c.date).slice(0, 10); days.set(d, [...(days.get(d) ?? []), c]); }

  const developing = desk.developing.filter((s) => s.days > 1 && subject(eventClass(s.events[0]!).hubs) && (!f.country || s.events.some((e) => eventCountries(e).includes(f.country))));
  const leading = desk.leading.filter((s) => developing.includes(s)).slice(0, 8);
  const chosen = leading.length >= 3 ? leading : developing.slice(0, 8);
  const top = await withImages(chosen.map((s) => ({ card: developingCard(s), article: s.article })));
  // The lead is the first of the leading stories with a photograph of the event itself.
  const lead = top.find((c) => c.image) ?? top[0];
  const leadStory = chosen[lead ? top.indexOf(lead) : 0];
  const rest = top.filter((c) => c !== lead);
  const more = developing.filter((s) => !top.some((c) => c.key === `developing:${s.slug}`)).slice(0, 24);
  const showStories = !validDate && !f.publisher && !f.kind && !f.from;
  // When the portal is down, the most widely reported stories from the feeds take its place, and the page says so.
  const wide = showStories && !top.length && desk.eventsError ? await clusterCards(clusters.filter((c) => c.publishers.length > 1).slice(0, 6)) : [];

  const names = [...new Map([...publishers.filter((p) => desk.news.articles.some((a) => a.publisherId === p.id)).map((p) => p.name), ...groupPublishers(desk.events).filter((p) => p.count >= 3).map((p) => p.name)].map((n) => [n.toLowerCase(), n])).values()].sort((a, b) => a.localeCompare(b));
  const mentions = new Map<string, number>();
  for (const e of desk.events) for (const iso of eventCountries(e)) mentions.set(iso, (mentions.get(iso) ?? 0) + 1);
  for (const c of desk.clusters) for (const iso of new Set(c.articles.flatMap((a) => a.countries))) mentions.set(iso, (mentions.get(iso) ?? 0) + 1);
  const named = [...mentions.keys()].map((iso) => ({ iso, name: countryName(iso) })).sort((a, b) => a.name.localeCompare(b.name));
  const filtered = Object.values(f).some(Boolean);
  const down = desk.news.status.filter((s) => !s.ok);
  const link = (extra: Record<string, string>) => `/live?${new URLSearchParams({ ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), ...extra })}`;
  const chosenFilters = [hubs.find((h) => h.slug === f.subject)?.short ?? (f.subject === "other" ? "Other subjects" : ""), f.country && getCountry(f.country) ? countryName(f.country) : "", names.find((n) => n.toLowerCase() === f.publisher.toLowerCase()) ?? "", validDate && formatDate(validDate), f.kind === "major" ? "More than one publisher" : "", f.from === "us" ? "US publishers" : f.from === "abroad" ? "Publishers outside the US" : ""].filter(Boolean);

  return (
    <div className="wrap">
      <PageHead title="Live news" intro="What is being reported now, grouped by story. Every item names its source and date."
        updated={[desk.news.checkedAt && `Publisher feeds checked ${formatDateTime(desk.news.checkedAt)}.`, desk.eventsAt && `Current Events portal checked ${formatDateTime(desk.eventsAt)}.`].filter(Boolean).join(" ") || undefined} />

      {desk.eventsIncomplete && <div style={{ marginBottom: 28 }}><Notice title="Some days are missing.">Part of the past four weeks could not be read from the Current Events portal, so a developing story may be absent or shorter than it should be. Reason: {desk.eventsIncomplete.replace(/\.$/, "")}.</Notice></div>}

      <details className="filter-fold" open={filtered}>
        <summary>Filter by subject, country, publisher or date<span>{chosenFilters.length ? chosenFilters.join(", ") : "Showing everything"}</span></summary>
        <form className="filters" action="/live" method="get" aria-label="Filter news">
          <div className="field"><label htmlFor="f-subject">Subject</label><select id="f-subject" name="subject" defaultValue={f.subject}><option value="">All subjects</option>{hubs.map((h) => <option key={h.slug} value={h.slug}>{h.short}</option>)}<option value="other">Other</option></select></div>
          <div className="field"><label htmlFor="f-country">Country</label><select id="f-country" name="country" defaultValue={f.country}><option value="">All countries</option>{f.country && getCountry(f.country) && !named.some((n) => n.iso === f.country) && <option value={f.country}>{countryName(f.country)}</option>}{named.map((n) => <option key={n.iso} value={n.iso}>{n.name}</option>)}</select></div>
          <div className="field"><label htmlFor="f-publisher">Publisher</label><select id="f-publisher" name="publisher" defaultValue={names.find((n) => n.toLowerCase() === f.publisher.toLowerCase()) ?? ""}><option value="">All publishers</option>{names.map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
          <div className="field"><label htmlFor="f-date">Date</label><input className="input" id="f-date" type="date" name="date" max={desk.today} min="2016-01-01" defaultValue={validDate} /></div>
          <div className="field"><label htmlFor="f-kind">Coverage</label><select id="f-kind" name="kind" defaultValue={f.kind}><option value="">All reports</option><option value="major">More than one publisher</option></select></div>
          {desk.news.articles.length > 0 && <div className="field"><label htmlFor="f-from">Reported from</label><select id="f-from" name="from" defaultValue={f.from}><option value="">Anywhere</option><option value="us">US publishers</option><option value="abroad">Publishers outside the US</option></select></div>}
          <div className="row"><button className="btn" type="submit">Apply</button>{filtered && <Link href="/live">Clear</Link>}</div>
        </form>
      </details>

      {showStories && lead && leadStory && <LeadStory card={lead} updates={developingUpdates(leadStory)} updatesTitle="Latest updates" />}

      {showStories && (
        <Section id="developing" title="Developing stories" intro={`Stories with entries on more than one day in the past ${WINDOW_DAYS} days.`}>
          {rest.length ? (
            <Columns at="minmax(0, 4fr) minmax(0, 4fr) minmax(0, 4fr)">
              {rest.slice(0, 2).map((c) => <StoryCard key={c.key} card={c} variant={c.image ? "image" : "text"} />)}
              <StoryList cards={rest.slice(2, 7)} variant="brief" />
            </Columns>
          ) : desk.eventsError ? <Unavailable source="Wikipedia's Current Events portal" url="https://en.wikipedia.org/wiki/Portal:Current_events" reason={desk.eventsError}>It is what tracks stories over several days.</Unavailable> : !lead && <p>No developing story matches these filters.</p>}
          {wide.length > 0 && <div style={{ marginTop: 32 }}><h3 className="column-title">Reported by several publishers</h3><Columns>{wide.slice(0, 2).map((c) => <StoryCard key={c.key} card={c} variant="image" />)}<StoryList cards={wide.slice(2)} variant="brief" heading="h4" /></Columns></div>}
          {more.length > 0 && <details style={{ marginTop: 28 }}><summary>{plural(more.length, "more developing story", "more developing stories")}</summary><LinkList items={more.map((s) => ({ href: `/developing/${encodeURIComponent(s.slug)}`, title: s.label, note: `${plural(s.events.length, "update")}, latest ${formatDate(s.latest, true)}` }))} /></details>}
        </Section>
      )}

      <section className="section" id="feed">
        <div className="section-head">
          <h2>{validDate ? `Reports from ${formatDate(validDate)}` : "Latest reports"}</h2>
          <p role="status">{plural(cards.length, "item")}{f.country && getCountry(f.country) ? ` naming ${countryName(f.country)}` : ""}{cards.length > show ? `, showing the newest ${show}` : ""}</p>
        </div>
        <div className="split">
          <div>
            {older && !older.ok && <Unavailable source={`The Current Events page for ${formatDate(validDate)}`} reason={older.reason} />}
            {cards.length === 0 && !(older && !older.ok) && <p>Nothing matches these filters. {filtered && <Link href="/live">Clear the filters</Link>}</p>}
            <div className="stack-lg">
              {[...days.entries()].map(([d, list]) => <div key={d}>{!validDate && <h3 className="column-title">{formatDate(d)}</h3>}<StoryList cards={list} heading={validDate ? "h3" : "h4"} /></div>)}
            </div>
            {cards.length > show && <p style={{ marginTop: 28 }}><Link className="btn quiet" href={`${link({ show: String(show + PAGE * 2) })}#feed`} scroll={false}>Show more reports</Link></p>}
          </div>
          <aside className="stack-lg">
            <Aside title="Countries in these reports">
              <ul className="links">{countries.filter((c) => mentions.has(c.iso3)).map((c) => ({ c, n: mentions.get(c.iso3)! })).sort((a, b) => b.n - a.n).slice(0, 10).map(({ c, n }) => <li key={c.iso3}><Link className="go" href={`/live?country=${c.iso3}`} aria-current={f.country === c.iso3 ? "true" : undefined} style={{ display: "flex", justifyContent: "space-between", gap: 16, paddingBlock: 9 }}><strong>{c.name}</strong><span>{n}</span></Link></li>)}</ul>
            </Aside>
            <Aside title="Where this comes from">
              <div className="stack small muted">
                <p>Volunteers list notable events in Wikipedia&rsquo;s Current Events portal, each with a citation. Worldview adds headlines from {plural(publishers.length, "publisher")} that offer public feeds.</p>
                <p>Nothing here refreshes by the second. The portal is checked every 15 minutes and feeds every 10.</p>
                <p><Link href="/sources">Sources and methods</Link></p>
              </div>
            </Aside>
            {down.length > 0 && (
              down.length === desk.news.status.length
                ? <Notice title="Publisher feeds are not reachable right now.">Only Current Events entries are shown until they respond. <Link href="/sources#feeds">See each feed&rsquo;s status</Link></Notice>
                : <Notice title={`${down.length} of ${desk.news.status.length} feeds did not respond.`}><Link href="/sources#feeds">See which ones</Link></Notice>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}
