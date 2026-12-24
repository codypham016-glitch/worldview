/**
 * Saves World Bank indicators for every country as a dated snapshot.
 * Uses the World Bank API. If it cannot be reached, falls back to the DataHub
 * mirrors of three World Bank series and records that it did.
 */
import { writeFile } from "node:fs/promises";
import { countryIndicators } from "../src/content/indicators";
import { countryBases } from "../src/lib/countries-base";

type Series = [number, number][];
const wanted = new Set([...countryBases.map((c) => c.iso3), "WLD"]);
const round = (v: number) => (Math.abs(v) >= 1000 ? Math.round(v) : Number(v.toPrecision(5)));
const table: Record<string, Record<string, Series>> = {};
let via = "World Bank API";

async function fromApi(code: string): Promise<Record<string, Series>> {
  const out: Record<string, Series> = {};
  for (let page = 1, pages = 1; page <= pages; page++) {
    const res = await fetch(`https://api.worldbank.org/v2/country/all/indicator/${code}?format=json&per_page=20000&page=${page}&date=1960:2030`, { signal: AbortSignal.timeout(90_000) });
    if (!res.ok) throw new Error(`${code}: status ${res.status}`);
    const [meta, rows] = await res.json() as [{ pages: number }, { countryiso3code: string; date: string; value: number | null }[]];
    pages = meta.pages;
    for (const r of rows ?? []) if (r.value !== null && wanted.has(r.countryiso3code)) (out[r.countryiso3code] ??= []).push([Number(r.date), round(r.value)]);
  }
  return out;
}

async function fromMirror(path: string): Promise<Record<string, Series>> {
  const res = await fetch(`https://raw.githubusercontent.com/datasets/${path}`);
  if (!res.ok) throw new Error(`${path}: status ${res.status}`);
  const out: Record<string, Series> = {};
  for (const line of (await res.text()).split("\n").slice(1)) {
    const m = line.trim().match(/,([A-Z]{3}),(\d{4}),(-?[\d.eE+]+)$/);
    if (m && wanted.has(m[1]!)) (out[m[1]!] ??= []).push([Number(m[2]), round(Number(m[3]))]);
  }
  return out;
}

try {
  // Three at a time: the API slows down sharply when it is asked for everything at once.
  const queue = [...countryIndicators];
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let i = queue.shift(); i; i = queue.shift()) table[i.code] = await fromApi(i.code).catch(() => fromApi(i!.code));
  }));
} catch (error) {
  console.warn("World Bank API not reachable, using DataHub mirrors:", (error as Error).message);
  via = "DataHub mirror of World Bank data";
  for (const k of Object.keys(table)) delete table[k];
  const [pop, gdp, cpi] = await Promise.all([fromMirror("population/main/data/population.csv"), fromMirror("gdp/main/data/gdp.csv"), fromMirror("inflation/main/data/inflation-consumer.csv")]);
  Object.assign(table, { "SP.POP.TOTL": pop, "NY.GDP.MKTP.CD": gdp, "FP.CPI.TOTL.ZG": cpi });
  table["NY.GDP.PCAP.CD"] = Object.fromEntries(Object.entries(gdp!).map(([iso, s]) => {
    const people = new Map(pop![iso]);
    return [iso, s.flatMap(([y, v]) => (people.get(y) ? [[y, round(v / people.get(y)!)] as [number, number]] : []))];
  }));
}
for (const s of Object.values(table)) for (const row of Object.values(s)) row.sort((a, b) => a[0] - b[0]);
await writeFile("data/indicators.json", JSON.stringify({ retrieved: new Date().toISOString().slice(0, 10), via, series: table }));
for (const [code, s] of Object.entries(table)) console.log(code, Object.keys(s).length, "countries, latest", Math.max(...Object.values(s).map((x) => x.at(-1)?.[0] ?? 0)));
