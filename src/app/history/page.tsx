import type { Metadata } from "next";
import Link from "next/link";
import { Picture } from "@/components/media";
import { TimelineExplorer } from "@/components/timeline-explorer";
import { PageHead, Section, SectionTabs } from "@/components/ui";
import { getIndicator } from "@/content/indicators";
import { allEvents, questionFor, timelines } from "@/content/timelines";
import { formatDate, formatValue, plural } from "@/lib/format";
import { eventImage, imageFor, latestOf, seriesFor } from "@/lib/snapshot";

export const metadata: Metadata = { title: "History", description: "Timelines and event pages that explain how today's politics, economy, technology and science came about." };
export const revalidate = 86400;

/** Days between two dates on the calendar, whatever the year. */
function calendarGap(a: string, b: string) {
  const at = (d: string) => Date.UTC(2000, Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))) / 86_400_000;
  const gap = Math.abs(at(a) - at(b));
  return Math.min(gap, 366 - gap);
}

export default function History() {
  const today = new Date().toISOString().slice(0, 10);
  const dated = allEvents.filter((e) => e.date.length === 10).map((e) => ({ e, gap: calendarGap(e.date, today) })).sort((a, b) => a.gap - b.gap || b.e.date.localeCompare(a.e.date));
  const lead = (dated.find((x) => eventImage(x.e) && x.gap <= 21) ?? dated.find((x) => eventImage(x.e)) ?? dated[0]!).e;
  const near = dated.filter((x) => x.e !== lead).slice(0, 3).map((x) => x.e);
  const image = eventImage(lead);
  const href = (e: (typeof allEvents)[number]) => `/history/${e.timeline.slug}/${e.slug}`;
  const then = ["population", "life-expectancy", "child-mortality", "gdp-per-capita"].flatMap((slug) => {
    const i = getIndicator(slug)!, s = seriesFor(i.code, "WLD"), a = s.find(([y]) => y === 1990), b = latestOf(s);
    return a && b ? [{ i, a: a[1], b: b[1], year: b[0] }] : [];
  });
  return (
    <div className="wrap">
      <SectionTabs of="Research" current="/history" />
      <PageHead title="History" intro={`${plural(timelines.length, "timeline")} and ${plural(allEvents.length, "event")} that explain how the present came about.`} />
      <Section id="topics" title="Start with a question" intro="Each timeline runs from the origins of a subject to the situation today.">
        <ul className="grid cols-2">
          {timelines.map((t) => {
            const pictured = imageFor(t.wiki) ?? t.events.filter((e) => e.turning).map(eventImage).find(Boolean);
            return (
              <li key={t.slug} className="topic-row">
                <Picture image={pictured} alt="" hub={t.hub} sizes="112px" quiet />
                <div>
                  <h3 className="headline"><Link href={`/history/${t.slug}`}>{questionFor(t)}</Link></h3>
                  <p><span style={{ color: "var(--text)" }}>{t.title}</span>, <span className="span">{t.events[0]!.date.slice(0, 4)} to {t.events.at(-1)!.date.slice(0, 4)}, {plural(t.events.length, "event")}</span></p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="credit" style={{ marginTop: "var(--sp-24)" }}><Link href="/sources/images">Credits for these images</Link></p>
      </Section>

      <Section title="Around this date in history">
        <article className={`lead-story${image ? " has-art" : ""}`}>
          <div>
            <p className="muted small">{formatDate(lead.date)}</p>
            <h3 className="headline" style={{ fontSize: "var(--fs-28)", marginTop: "var(--sp-8)" }}><Link href={href(lead)}>{lead.title}</Link></h3>
            <p className="standfirst">{lead.summary}</p>
            <ul className="agenda" style={{ marginTop: "var(--sp-24)" }}>{near.map((e) => <li key={href(e)}><span className="d">{formatDate(e.date)}</span><Link href={href(e)}>{e.title}</Link></li>)}</ul>
          </div>
          {image && <Picture image={image} alt={image.caption ?? lead.title} hub={lead.timeline.hub} ratio="3 / 2" sizes="(max-width: 760px) 100vw, 500px" />}
        </article>
      </Section>

      <Section id="then" title="The world then and now" more={{ href: "/history/then-and-now", label: "Choose a country and two years" }}>
        <div className="table-wrap folds">
          <table className="big-table">
            <thead><tr><th scope="col">Whole world</th><th scope="col">1990</th><th scope="col">Latest</th></tr></thead>
            <tbody>{then.map(({ i, a, b, year }) => <tr key={i.slug}><th scope="row"><Link href={`/research/data/${i.slug}?country=WLD`}>{i.name}</Link><span className="sub">{i.definition}</span></th><td data-label="1990:"><span className="value muted">{formatValue(a, i.format)}</span></td><td data-label={`${year}:`}><span className="value">{formatValue(b, i.format)}</span> <span className="small muted">{year}</span></td></tr>)}</tbody>
          </table>
        </div>
        <p className="source">Source: World Bank, World Development Indicators. Money is in current US dollars and is not adjusted for inflation.</p>
      </Section>

      <Section id="events" title="Search every event" intro="Filter by topic, period or decade. Coverage starts with the five launch subjects and is not a complete history of the world.">
        <TimelineExplorer today={today} order="desc" topics={timelines.map((t) => ({ slug: t.slug, title: t.title }))}
          items={allEvents.map((e) => ({ id: `${e.timeline.slug}/${e.slug}`, date: e.date, end: e.end, title: e.title, summary: e.summary, href: href(e), turning: e.turning, topic: { slug: e.timeline.slug, title: e.timeline.title } }))} />
      </Section>
    </div>
  );
}
