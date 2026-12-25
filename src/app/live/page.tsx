import type { Metadata } from "next";
import Link from "next/link";
import { CoverageRows } from "@/components/coverage";
import { Moment, Time } from "@/components/time";
import { Aside, LinkList, Notice, PageHead, Section, SectionTabs, StoryCard, Unavailable } from "@/components/ui";
import { hubs } from "@/content/hubs";
import { publishers } from "@/content/sources";
import type { CardData } from "@/lib/card";
import type { StoryCluster } from "@/lib/cluster";
import { oneEach } from "@/lib/compare";
import { groupPublishers, type DevelopingStory } from "@/lib/current-events";
import { formatDate, plural } from "@/lib/format";
import { countries, countryName, getCountry } from "@/lib/snapshot";
import { clusterCard, clusterHubs, continues, developingCard, eventCard, eventCountries, eventClass, getDesk } from "@/lib/stories";
import { getEventsOn, WINDOW_DAYS } from "@/lib/wikipedia";

export const metadata: Metadata = { title: "Live news and developing stories", description: "Cited reports from many publishers, grouped by story and filtered by subject, country, publisher and date." };
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 80) ?? "";
const PAGE = 30;

/** One row of the feed: when, what, who. Other publishers' versions open in place. */
function Row({ card, story, part, isNew, heading: H }: { card: CardData; story?: StoryCluster; part?: DevelopingStory; isNew: boolean; heading: "h3" | "h4" }) {
  const others = story ? oneEach(story).filter((a) => a.publisherId !== story.lead.publisherId) : [];
  const more = card.reports - 1;
  return (
    <li>
      <p className="when">{(card.updated ?? card.date).length > 10 ? <Time iso={card.updated ?? card.date} /> : "Date only"}</p>
      <article>
        <H className={`headline${card.title.length > 130 ? " long" : ""}`}><Link href={card.href}>{card.title}</Link></H>
        <div className="meta">
          {card.viaWikipedia ? <span>Wikipedia, citing <strong>{card.publisher}</strong></span> : <strong>{card.publisher}</strong>}
          {part ? <span className="flag">Update to <Link href={`/developing/${encodeURIComponent(part.slug)}`}>{part.label}</Link></span> : isNew && <span className="new">New event</span>}
          {card.kind && <span className="tag">{card.kind}</span>}
          {card.countries[0] && <span>{countryName(card.countries[0])}</span>}
          {!others.length && more > 0 && <span>{plural(card.reports, "report")}</span>}
        </div>
        {others.length > 0 && <details><summary>Also reported by {others.length === 1 ? others[0]!.publisher : plural(others.length, "other publisher")}</summary><CoverageRows articles={others} heading="h4" /></details>}
      </article>
    </li>
  );
}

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
    .filter((e) => (!desk.reported.has(e.id) || validDate || f.publisher) && subject(eventClass(e).hubs) && (!f.country || eventCountries(e).includes(f.country)) && (!validDate || e.date === validDate)
      && (!f.publisher || e.sources.some((s) => via(s.publisher) === f.publisher.toLowerCase())) && (f.kind !== "major" || new Set(e.sources.map((s) => via(s.publisher))).size > 1))
    .map(eventCard);
  const clusters = desk.clusters
    .filter((c) => subject(clusterHubs(c)) && (!f.country || c.articles.some((a) => a.countries.includes(f.country))) && (!validDate || c.articles.some((a) => a.published.startsWith(validDate)))
      && (!f.publisher || c.publishers.some((p) => p.toLowerCase() === f.publisher.toLowerCase())) && (f.kind !== "major" || c.publishers.length > 1)
      && (!f.from || c.articles.some((a) => (publishers.find((p) => p.id === a.publisherId)?.based === "United States") === (f.from === "us"))));
  const cards = [...clusters.map(clusterCard), ...fromEvents].sort((a, b) => (b.updated ?? b.date).localeCompare(a.updated ?? a.date));
  const byKey = new Map(clusters.map((c) => [`story:${c.id}`, c]));
  const entryStory = new Map<string, DevelopingStory>(desk.developing.filter((s) => !s.broad && s.days > 1).flatMap((s) => s.events.filter((e) => e.date > s.first).map((e) => [`event:${e.date}:${e.id}`, s] as const)));
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const days = new Map<string, { card: CardData; story?: StoryCluster; part?: DevelopingStory; isNew: boolean }[]>();
  for (const card of cards.slice(0, show)) {
    const story = byKey.get(card.key), d = (card.updated ?? card.date).slice(0, 10);
    const part = story ? continues(desk, story) : entryStory.get(card.key);
    days.set(d, [...(days.get(d) ?? []), { card, story, part, isNew: Boolean(story && oneEach(story).length > 1 && story.first > dayAgo) }]);
  }

  const matching = desk.developing.filter((s) => s.days > 1 && subject(eventClass(s.events[0]!).hubs) && (!f.country || s.events.some((e) => eventCountries(e).includes(f.country))));
  // Umbrella topics are listed apart, so a regional crisis does not stand in for the separate events inside it.
  const broad = matching.filter((s) => s.broad), specific = matching.filter((s) => !s.broad);
  const leading = desk.leading.filter((s) => specific.includes(s));
  const running = [...leading, ...specific.filter((s) => !leading.includes(s))].slice(0, 6);
  const more = specific.filter((s) => !running.includes(s)).slice(0, 24);
  const showStories = !validDate && !f.publisher && !f.kind && !f.from;
  const storyLinks = (list: DevelopingStory[]) => list.map((s) => ({ href: `/developing/${encodeURIComponent(s.slug)}`, title: s.label, note: `${plural(s.events.length, "update")}, latest ${formatDate(s.latest)}` }));

  const names = [...new Map([...publishers.filter((p) => desk.news.articles.some((a) => a.publisherId === p.id)).map((p) => p.name), ...groupPublishers(desk.events).filter((p) => p.count >= 3).map((p) => p.name)].map((n) => [n.toLowerCase(), n])).values()].sort((a, b) => a.localeCompare(b));
  const mentions = new Map<string, number>();
  for (const e of desk.events) for (const iso of eventCountries(e)) mentions.set(iso, (mentions.get(iso) ?? 0) + 1);
  for (const c of desk.clusters) for (const iso of new Set(c.articles.flatMap((a) => a.countries))) mentions.set(iso, (mentions.get(iso) ?? 0) + 1);
  const named = [...mentions.keys()].map((iso) => ({ iso, name: countryName(iso) })).sort((a, b) => a.name.localeCompare(b.name));
  const filtered = Object.values(f).some(Boolean);
  const down = desk.news.status.filter((s) => !s.ok);
  const link = (extra: Record<string, string>) => `/live?${new URLSearchParams({ ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), ...extra })}`;
  const chosenFilters = [hubs.find((h) => h.slug === f.subject)?.short ?? (f.subject === "other" ? "Other subjects" : ""), f.country && getCountry(f.country) ? countryName(f.country) : "", names.find((n) => n.toLowerCase() === f.publisher.toLowerCase()) ?? "", validDate && formatDate(validDate), f.kind === "major" ? "More than one publisher" : "", f.from === "us" ? "US publishers" : f.from === "abroad" ? "Publishers outside the US" : ""].filter(Boolean);

  const subjectLink = (slug: string) => { const p = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && k !== "subject")); if (slug) p.set("subject", slug); return p.size ? `/live?${p}` : "/live"; };

  return (
    <div className="wrap">
      <SectionTabs of="Today" current="/live" />
      <PageHead title="Live news" intro="What is being reported now, newest first. Every item names its source and time."
        updated={<>{desk.news.checkedAt && <>Most publisher feeds checked by <Moment iso={desk.news.checkedAt} />. </>}{desk.eventsAt && <>Current Events portal checked <Moment iso={desk.eventsAt} />.</>}</>} />

      {desk.news.state !== "fresh" && <div style={{ marginBottom: "var(--sp-32)" }}><Notice title={desk.news.checkedAt ? "This news may be out of date." : "Publishers’ feeds are not available."}>{desk.news.checkedAt ? <>Most publishers were last read <Moment iso={desk.news.checkedAt} />. Newer reports may be missing.</> : "Only entries from Wikipedia’s Current Events portal are listed for now."}</Notice></div>}
      {desk.eventsIncomplete && <div style={{ marginBottom: "var(--sp-32)" }}><Notice title="Some days are missing.">Part of the past four weeks could not be read from the Current Events portal, so a developing story may be absent or shorter than it should be. Reason: {desk.eventsIncomplete.replace(/\.$/, "")}.</Notice></div>}

      <div className="filter-bar">
      <nav aria-label="Subjects"><ul className="chips">
        {[["", "Everything"], ...hubs.map((h) => [h.slug, h.short]), ["other", "Other"]].map(([slug, label]) => <li key={slug}><Link className="chip" href={subjectLink(slug!)} aria-current={f.subject === slug ? "true" : undefined}>{label}</Link></li>)}
      </ul></nav>
      <details className="filter-fold" open={Object.entries(f).some(([k, v]) => v && k !== "subject")}>
        <summary>More filters<span>{chosenFilters.length ? chosenFilters.join(", ") : "Showing everything"}</span></summary>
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

      </div>

      {showStories && (
        <Section id="developing" title="Ongoing stories" intro={`Specific stories with cited entries on more than one day in the past ${WINDOW_DAYS} days.`}>
          {running.length ? <ul className="running">{running.map((s) => <li key={s.slug}><StoryCard card={{ ...developingCard(s), title: s.label, summary: "" }} variant="brief" /><p className="small" style={{ marginTop: "var(--sp-8)" }}>{plural(s.events.length, "update")} since {formatDate(s.first)}</p></li>)}</ul>
            : desk.eventsError ? <Unavailable source="Wikipedia's Current Events portal" url="https://en.wikipedia.org/wiki/Portal:Current_events" reason={desk.eventsError}>It is what tracks stories over several days.</Unavailable> : <p>No ongoing story matches these filters.</p>}
          {more.length > 0 && <details style={{ marginTop: "var(--sp-24)" }}><summary>{plural(more.length, "more ongoing story", "more ongoing stories")}</summary><LinkList items={storyLinks(more)} /></details>}
          {broad.length > 0 && <details style={{ marginTop: "var(--sp-4)" }}><summary>{plural(broad.length, "wider situation")} that gather several stories</summary><LinkList items={storyLinks(broad)} /></details>}
        </Section>
      )}

      <section className="section" id="feed">
        <div className="section-head">
          <h2>{validDate ? `Reports from ${formatDate(validDate)}` : "Latest reports"}</h2>
          <p><span role="status">{plural(cards.length, "item")}</span>{f.country && getCountry(f.country) ? ` naming ${countryName(f.country)}` : ""}{cards.length > show ? `, showing the newest ${show}` : ""}. “New event” marks something several publishers first reported in the last 24 hours. “Update to” marks a report that adds to an ongoing story.</p>
        </div>
        <div className="split">
          <div>
            {older && !older.ok && <Unavailable source={`The Current Events page for ${formatDate(validDate)}`} reason={older.reason} />}
            {cards.length === 0 && !(older && !older.ok) && <p>Nothing matches these filters. {filtered && <Link href="/live">Clear the filters</Link>}</p>}
            <div className="stack-lg">
              {[...days.entries()].map(([d, list]) => <div key={d}>{!validDate && <h3 className="day">{formatDate(d)}</h3>}<ul className="updates">{list.map((x) => <Row key={x.card.key} {...x} heading={validDate ? "h3" : "h4"} />)}</ul></div>)}
            </div>
            {cards.length > show && <p style={{ marginTop: "var(--sp-32)" }}><Link className="btn quiet" href={`${link({ show: String(show + PAGE * 2) })}#feed`} scroll={false}>Show more reports</Link></p>}
          </div>
          <aside className="stack-lg">
            <Aside title="Most mentioned countries">
              <ul className="links">{countries.filter((c) => mentions.has(c.iso3)).map((c) => ({ c, n: mentions.get(c.iso3)! })).sort((a, b) => b.n - a.n).slice(0, 8).map(({ c, n }) => <li key={c.iso3}><Link className="go" href={`/live?country=${c.iso3}`} aria-current={f.country === c.iso3 ? "true" : undefined} style={{ display: "flex", justifyContent: "space-between", gap: "var(--sp-16)", paddingBlock: "var(--sp-8)" }}><strong>{c.name}</strong><span>{n}</span></Link></li>)}</ul>
            </Aside>
            <Aside title="Where this comes from">
              <div className="stack small muted">
                <p>Headlines come from {plural(publishers.length, "publisher")} that offer public feeds. Wikipedia&rsquo;s Current Events portal, where volunteers list events with a citation, adds events they have not reported.</p>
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
