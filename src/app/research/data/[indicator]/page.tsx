import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CountryChart, WorldBankSource } from "@/components/data-parts";
import { LinkList, Notice, PageHead, Section } from "@/components/ui";
import { WorldMap } from "@/components/world-map";
import { getHub } from "@/content/hubs";
import { countryIndicators, getIndicator } from "@/content/indicators";
import { formatValue, plural } from "@/lib/format";
import { indicatorLayers, places } from "@/lib/places";
import { countries, countryName, getCountry, hasIndicator, latestOf, seriesFor } from "@/lib/snapshot";

type Props = { params: Promise<{ indicator: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = getIndicator((await params).indicator);
  return i ? { title: i.name, description: i.definition } : {};
}

export default async function IndicatorPage({ params, searchParams }: Props) {
  const i = getIndicator((await params).indicator);
  if (!i) notFound();
  const hub = getHub(i.hub)!;
  const head = <PageHead title={i.name} intro={i.definition} crumbs={[["Data", "/research"], ["Data library", "/research/data"]]} />;
  if (!hasIndicator(i.code)) return <div className="wrap">{head}<div className="section"><Notice title="This measure has no data yet.">It fills in when the World Bank data is next refreshed. <a href={`https://data.worldbank.org/indicator/${i.code}`}>See it at the World Bank</a></Notice></div><Section title="Why it matters"><p className="prose">{i.why}</p></Section></div>;

  const raw = (await searchParams).country;
  const asked = [...new Set([raw ?? []].flat().flatMap((x) => x.split(",")).map((x) => x.toUpperCase()).filter((x) => x === "WLD" || getCountry(x)))].slice(0, 4);
  const isos = asked.length > 1 ? asked : asked.length === 1 ? [...new Set([...asked, asked[0] === "WLD" ? "USA" : "WLD"])] : ["USA", "CHN", "IND", "DEU"];
  const options = countries.map((c) => ({ iso: c.iso3, name: c.name })).sort((a, b) => a.name.localeCompare(b.name));
  const ranked = countries.flatMap((c) => { const p = latestOf(seriesFor(i.code, c.iso3)); return p ? [{ c, year: p[0], v: p[1] }] : []; });
  const newest = Math.max(...ranked.map((r) => r.year));
  const rows = ranked.filter((r) => r.year >= newest - 3).sort((a, b) => b.v - a.v);
  const max = Math.max(...rows.slice(0, 12).map((r) => r.v));
  const missing = isos.filter((iso) => seriesFor(i.code, iso).length < 2);
  return (
    <div className="wrap">
      {head}
      <form className="filters" method="get" action={`/research/data/${i.slug}`} aria-label="Compare countries">
        {[0, 1, 2, 3].map((n) => <div className="field" key={n}><label htmlFor={`c${n}`}>{n === 0 ? "Compare" : `Country ${n + 1}`}</label><select id={`c${n}`} name="country" defaultValue={isos[n] ?? ""}><option value="">None</option><option value="WLD">World</option>{options.map((o) => <option key={o.iso} value={o.iso}>{o.name}</option>)}</select></div>)}
        <button className="btn" type="submit">Show</button>
      </form>
      <Section title="Change over time">
        <CountryChart key={isos.join()} indicator={i} isos={isos} title={`${i.name}, ${isos.map((x) => (x === "WLD" ? "World" : countryName(x))).join(", ")}`} />
        {missing.length > 0 && <p className="small muted" style={{ marginTop: "var(--sp-12)" }}>No series is published for {missing.map((x) => (x === "WLD" ? "the world as a whole" : countryName(x))).join(", ")}.</p>}
      </Section>
      <Section title="Around the world"><WorldMap layers={indicatorLayers().filter((l) => l.id === i.slug)} places={places} heading="h3" /></Section>
      <Section title="Highest values" intro={`Latest figure for each of ${plural(rows.length, "country", "countries")}, from ${newest - 3} to ${newest}.`}>
        <ul className="bars">{rows.slice(0, 12).map((r) => <li key={r.c.iso3}><span><Link href={`/country/${r.c.iso3.toLowerCase()}`}>{r.c.name}</Link></span><span className="b"><i style={{ "--v": Math.max(0, r.v / max) } as CSSProperties} /><span>{formatValue(r.v, i.format)}</span></span></li>)}</ul>
        <details style={{ marginTop: "var(--sp-24)" }}><summary>All {rows.length} countries</summary><div className="table-wrap tall" tabIndex={0} role="region" aria-label={`${i.name}, all countries`}><table><thead><tr><th scope="col" className="num">Rank</th><th scope="col">Country</th><th scope="col" className="num">{i.short}</th><th scope="col">Year</th></tr></thead><tbody>{rows.map((r, n) => <tr key={r.c.iso3}><td className="num">{n + 1}</td><th scope="row"><Link href={`/country/${r.c.iso3.toLowerCase()}`}>{r.c.name}</Link></th><td className="num">{formatValue(r.v, i.format)}</td><td>{r.year}</td></tr>)}</tbody></table></div></details>
        <p className="source"><WorldBankSource indicator={i} /></p>
      </Section>
      <Section reference title="Other measures"><LinkList items={[...countryIndicators.filter((x) => x !== i && hasIndicator(x.code)).slice(0, 4).map((x) => ({ href: `/research/data/${x.slug}`, title: x.name })), { href: `/explore/${hub.slug}`, title: hub.name }]} /></Section>
    </div>
  );
}
