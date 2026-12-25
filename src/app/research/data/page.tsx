import type { Metadata } from "next";
import Link from "next/link";
import { WorldBankSource } from "@/components/data-parts";
import { Columns } from "@/components/front";
import { LinkList, Notice, PageHead, Section, SectionTabs } from "@/components/ui";
import { countryIndicators, usIndicators } from "@/content/indicators";
import { inSentence } from "@/lib/text";
import { formatDate, formatValue } from "@/lib/format";
import { countries, countryName, getCountry, hasIndicator, indicatorData, latestOf, recentOf, seriesFor } from "@/lib/snapshot";

export const metadata: Metadata = { title: "Data library", description: "Country statistics and US economic indicators with definitions, sources and dates." };

export default async function Data({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = (await searchParams).country;
  const picked = getCountry(String(Array.isArray(q) ? q[0] : q ?? ""));
  const ready = countryIndicators.filter((i) => hasIndicator(i.code));
  const waiting = countryIndicators.filter((i) => !hasIndicator(i.code));
  const isos = [...new Set(["WLD", ...(picked ? [picked.iso3] : []), "USA", "CHN", "IND", "DEU", "BRA", "NGA"])];
  return (
    <div className="wrap">
      <SectionTabs of="Research" current="/research/data" />
      <PageHead title="Data library" intro="Official statistics you can compare across countries and years. Each measure has a definition, a source and a date." crumbs={[["Research", "/research"]]} updated={`World Bank data retrieved ${formatDate(indicatorData.retrieved)}`} />
      <form className="filters inline" action="/research/data" method="get"><div className="field"><label htmlFor="d-country">Add a country to the table</label><select id="d-country" name="country" defaultValue={picked?.iso3 ?? ""}><option value="">Choose a country</option>{countries.map((c) => ({ iso: c.iso3, name: c.name })).sort((a, b) => a.name.localeCompare(b.name)).map((c) => <option key={c.iso} value={c.iso}>{c.name}</option>)}</select></div><button className="btn" type="submit">Show</button></form>
      <Section title="Latest by country" intro="Choose a measure for its chart, map and full ranking.">
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Latest values by country">
          <table className="big-table wide">
            <thead><tr><th scope="col">Measure</th>{isos.map((iso) => <th key={iso} scope="col" className="num">{iso === "WLD" ? "World" : <Link href={`/country/${iso.toLowerCase()}`}>{countryName(iso)}</Link>}</th>)}</tr></thead>
            <tbody>{ready.map((i) => <tr key={i.slug}><th scope="row"><Link href={`/research/data/${i.slug}${picked ? `?country=${picked.iso3}` : ""}`}>{i.name}</Link><span className="sub">{i.definition}</span></th>{isos.map((iso) => { const p = recentOf(i.code, iso), old = p ? undefined : latestOf(seriesFor(i.code, iso)); return <td key={iso} className="num">{p ? <>{formatValue(p[1], i.format, true)}<span className="sub">{p[0]}</span></> : <span className="muted">No data{old && <span className="sub">since {old[0]}</span>}</span>}</td>; })}</tr>)}</tbody>
          </table>
        </div>
        {ready[0] && <p className="source"><WorldBankSource indicator={ready[0]} /> Money is in current US dollars.</p>}
        {waiting.length > 0 && <div style={{ marginTop: "var(--sp-16)" }}><Notice title={`${waiting.length} more measures are defined but have no data yet.`}>{waiting.map((i) => i.name).join(", ")}. They fill in when the World Bank data is next refreshed.</Notice></div>}
      </Section>
      <Section title="More data">
        <Columns at="minmax(0, 7fr) minmax(0, 5fr)">
          <div><h3 className="column-title"><Link href="/economy">US economy</Link></h3><dl className="terms">{usIndicators.map((i) => <div key={i.slug}><dt><Link href={`/economy#${i.slug}`}>{i.name}</Link></dt><dd>{i.agency}, {inSentence(i.frequency)}</dd></div>)}</dl></div>
          <div><h3 className="column-title">Also in Worldview</h3><LinkList items={[{ href: "/elections", title: "US presidential results by state", note: "2000 to 2024, from the Federal Election Commission" }, { href: "/history/then-and-now", title: "Then and now", note: "Compare any two years for one place" }, { href: "/map", title: "World map", note: "The same measures, country by country" }]} /></div>
        </Columns>
      </Section>
    </div>
  );
}
