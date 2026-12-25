import Link from "next/link";
import type { ReactNode } from "react";
import type { CountryIndicator, UsIndicator } from "@/content/indicators";
import { models as allModels, type AiModel, type Paper } from "@/content/library";
import { formatDate } from "@/lib/format";
import type { Fetched } from "@/lib/http";
import { getUsSeries, type GovernmentAction, type ResearchItem } from "@/lib/public-data";
import { countryName, indicatorData, seriesFor } from "@/lib/snapshot";
import { getElectionCalendar } from "@/lib/wikipedia";
import { LineChart } from "./line-chart";
import { Unavailable } from "./ui";
import { Moment, ReadingNote } from "./time";

const viaMirror = /mirror/i.test(indicatorData.via);
export const WorldBankSource = ({ indicator }: { indicator: CountryIndicator }) => (
  <>Source: <a href={`https://data.worldbank.org/indicator/${indicator.code}`}>World Bank, World Development Indicators</a>{viaMirror ? ", read through DataHub’s copy" : ""}. Retrieved {formatDate(indicatorData.retrieved)}.</>
);

/** FRED names the federal agencies behind its series this way. */
const AGENCY: Record<string, string> = { "Federal Reserve Board": "Board of Governors of the Federal Reserve System" };
const agencyName = (a: string) => AGENCY[a] ?? (/^(Bureau|Census)/.test(a) ? `U.S. ${a}` : a);

export function CountryChart({ indicator, isos, title, defaultRange, heading }: { indicator: CountryIndicator; isos: string[]; title?: string; defaultRange?: number; heading?: "h2" | "h3" }) {
  const series = isos.map((iso) => ({ name: iso === "WLD" ? "World" : countryName(iso), points: seriesFor(indicator.code, iso) })).filter((s) => s.points.length > 1);
  if (!series.length) return <Unavailable source={`${indicator.name} for this country`} url={`https://data.worldbank.org/indicator/${indicator.code}`}>The World Bank publishes no series for it.</Unavailable>;
  return <LineChart title={title ?? indicator.name} unit={indicator.definition} series={series} format={indicator.format} x="year" zero={indicator.zero} why={indicator.why} headline={series.length === 1} defaultRange={defaultRange} heading={heading} source={<WorldBankSource indicator={indicator} />}
    cite={{ kind: "dataset", author: "World Bank", title: indicator.name, container: "World Development Indicators", url: `https://data.worldbank.org/indicator/${indicator.code}` }} />;
}

export async function UsChart({ indicator, heading, range = 10, height }: { indicator: UsIndicator; heading?: "h2" | "h3"; range?: number | null; height?: number }) {
  const res = await getUsSeries(indicator.slug);
  const url = `https://fred.stlouisfed.org/series/${indicator.series}`;
  if (!res.ok) {
    const H = heading ?? "h3";
    return <div className="chart stack"><div className="chart-head"><H>{indicator.name}</H><p>{indicator.definition}</p></div><Unavailable source="FRED" url={url} reason={res.reason} /><p className="why">{indicator.why}</p></div>;
  }
  return (
    <LineChart title={indicator.name} unit={`${indicator.definition} Shown as ${indicator.unit}.`} series={[{ name: indicator.name, points: res.data.observations.map(([d, v]) => [Date.parse(d), v]) }]} format={indicator.format} x="date" headline defaultRange={range ?? undefined} height={height} why={indicator.why} heading={heading}
      cite={{ kind: "dataset", author: agencyName(indicator.agency), title: `${indicator.name} (${indicator.series})`, container: "FRED", publisher: "Federal Reserve Bank of St. Louis", url }}
      source={<>{indicator.agency}, through <a href={url}>FRED series {indicator.series}</a>. {indicator.frequency}. <ReadingNote iso={res.fetchedAt} saved={res.data.saved} source="FRED" />.</>} />
  );
}

export function GovernmentList({ result, source, url, limit = 7 }: { result: Fetched<GovernmentAction[]>; source: string; url: string; limit?: number }) {
  if (!result.ok || !result.data.length) return <Unavailable source={source} url={url} reason={result.ok ? undefined : result.reason} />;
  return (
    <>
      <ul className="links">{result.data.slice(0, limit).map((a) => <li key={a.url}><a className="go" href={a.url}><strong>{a.title}</strong><span>{[a.number, a.agency, formatDate(a.date), a.summary].filter(Boolean).join(". ")}</span></a></li>)}</ul>
      <p className="source">Source: <a href={url}>{source}</a>, checked <Moment iso={result.fetchedAt} />.</p>
    </>
  );
}

/** Official documents set out like a register: date first, then the title and what it does. */
export function GovernmentRegister({ result, source, url, limit = 9 }: { result: Fetched<GovernmentAction[]>; source: string; url: string; limit?: number }) {
  if (!result.ok || !result.data.length) return <Unavailable source={source} url={url} reason={result.ok ? undefined : result.reason} />;
  return (
    <>
      <ol className="agenda">{result.data.slice(0, limit).map((a) => <li key={a.url}><span className="d">{formatDate(a.date)}</span><span><a href={a.url}><strong>{a.title}</strong></a><span className="t">{[a.number, a.summary].filter(Boolean).join(". ")}</span></span></li>)}</ol>
      <p className="source">Source: <a href={url}>{source}</a>, checked <Moment iso={result.fetchedAt} />.</p>
    </>
  );
}

export function ResearchList({ result, source, url, note, limit = 6, columns, heading: H = "h4" }: { result: Fetched<ResearchItem[]>; source: string; url: string; note: ReactNode; limit?: number; columns?: boolean; heading?: "h3" | "h4" }) {
  if (!result.ok) return <Unavailable source={source} url={url} reason={result.reason} />;
  return (
    <>
      <p className="muted measure" style={{ marginBottom: "var(--sp-24)" }}>{note}</p>
      <ul className={columns ? "grid cols-2" : "list"}>
        {result.data.slice(0, limit).map((r) => (
          <li key={r.id} className="story brief">
            <H className="headline"><a href={r.url}>{r.title}</a></H>
            {r.abstract && <p>{r.abstract}</p>}
            <div className="meta"><strong>{r.venue}</strong><span>{r.authors}</span><span>{formatDate(r.date)}</span><span className={r.status === "Preprint" ? "tag warn" : "tag"}>{r.status === "Preprint" ? "Preprint, not peer reviewed" : r.status}</span></div>
          </li>
        ))}
      </ul>
      <p className="source" style={{ marginTop: "var(--sp-24)" }}>Source: <a href={url}>{source}</a>, checked <Moment iso={result.fetchedAt} />.</p>
    </>
  );
}

export async function ElectionCalendar({ limit = 12, iso3, compact }: { limit?: number; iso3?: string; compact?: boolean }) {
  const res = await getElectionCalendar();
  if (!res.ok) return <Unavailable source="The election calendar" url="https://en.wikipedia.org/wiki/2027_national_electoral_calendar" reason={res.reason} />;
  const rows = res.data.filter((e) => !iso3 || e.iso3 === iso3).slice(0, limit);
  if (!rows.length) return <p>No national vote is listed for {iso3 ? countryName(iso3) : "the coming months"} in the current calendars.</p>;
  if (compact) return <ol className="agenda">{rows.map((e, i) => <li key={`${e.sort}${e.country}${i}`}><span className="d">{e.date}</span><span>{e.iso3 ? <Link href={`/country/${e.iso3.toLowerCase()}`}><strong>{e.country}</strong></Link> : <strong>{e.country}</strong>}<span className="t">{e.contests}</span></span></li>)}</ol>;
  return (
    <>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Upcoming national elections">
        <table>
          <thead><tr><th scope="col">Date</th><th scope="col">Country</th><th scope="col">Vote</th></tr></thead>
          <tbody>{rows.map((e, i) => <tr key={`${e.sort}${e.country}${i}`}><td className="nowrap">{e.date}</td><th scope="row">{e.iso3 ? <Link href={`/country/${e.iso3.toLowerCase()}`}>{e.country}</Link> : e.country}</th><td>{e.url ? <a href={e.url}>{e.contests}</a> : e.contests}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="source">Source: Wikipedia&rsquo;s national electoral calendars, checked <Moment iso={res.fetchedAt} />. Dates can change, and some are known only by month.</p>
    </>
  );
}

export function ModelTable({ models = allModels }: { models?: AiModel[] }) {
  return (
    <div className="table-wrap folds" tabIndex={0} role="region" aria-label="AI models">
      <table>
        <thead><tr><th scope="col">Model</th><th scope="col">Developer</th><th scope="col">Released</th><th scope="col">Type</th><th scope="col">Access</th><th scope="col">What it is known for</th><th scope="col">Source</th></tr></thead>
        <tbody>
          {models.map((m) => (
            <tr key={m.name}>
              <th scope="row">{m.name}</th>
              <td data-label="Developer:">{m.profile ? <Link href={`/profiles/${m.profile}`}>{m.developer}</Link> : m.developer}</td>
              <td className="nowrap" data-label="Released:">{formatDate(m.released)}</td><td data-label="Type:">{m.type}</td><td data-label="Access:">{m.access}</td><td style={{ minWidth: 220 }}>{m.capabilities}</td>
              <td data-label="Source:"><a href={m.link.url}>{m.link.label}</a>{m.paper && m.paper !== m.link.url && <>, <a href={m.paper}>Paper</a></>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PaperCard({ paper, full, heading: H = "h3" }: { paper: Paper; full?: boolean; heading?: "h2" | "h3" }) {
  return (
    <article className="story" id={full ? paper.slug : undefined} style={{ scrollMarginTop: 130 }}>
      <H className="headline">{full ? <a href={paper.url}>{paper.title}</a> : <Link href={`/research/papers#${paper.slug}`}>{paper.title}</Link>}</H>
      <div className="meta"><strong>{paper.authors}</strong><span>{paper.venue}, {paper.year}</span><span className={paper.status === "Preprint" ? "tag warn" : "tag"}>{paper.status}</span></div>
      <p><strong style={{ color: "var(--text)" }}>Found:</strong> {paper.finding}</p>
      {full && <p><strong style={{ color: "var(--text)" }}>How:</strong> {paper.method}</p>}
      <p><strong style={{ color: "var(--text)" }}>Limits:</strong> {paper.limits}</p>
    </article>
  );
}
