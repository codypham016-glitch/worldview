import type { NewsPlace } from "@/components/globe";
import type { MapLayer } from "@/components/world-map";
import { countryIndicators } from "@/content/indicators";
import { isSpecific, prominence } from "./cluster";
import { formatDate } from "./format";
import { countries, hasIndicator, indicatorData, recentOf } from "./snapshot";
import { shortened } from "./text";
import { countriesInNews, eventCountries, eventHref, splitHeadline, type Desk } from "./stories";

export const places = countries.map((c) => ({ iso3: c.iso3, numeric: c.numeric, name: c.name, at: c.latlng, region: c.region }));

/** Class boundaries chosen per indicator so each class holds a useful number of countries. */
const CUTS: Record<string, number[]> = {
  population: [1e6, 1e7, 3e7, 1e8, 3e8], gdp: [1e10, 1e11, 5e11, 1e12, 5e12], "gdp-per-capita": [2000, 5000, 15000, 30000, 60000], inflation: [2, 4, 6, 10, 25],
  "gdp-growth": [0, 2, 4, 6, 8], unemployment: [3, 5, 8, 12, 20], trade: [40, 60, 80, 110, 150], "life-expectancy": [60, 65, 70, 75, 80], "child-mortality": [5, 10, 25, 50, 80],
  "internet-users": [20, 40, 60, 80, 90], "military-spending": [1, 1.5, 2, 3, 5], "co2-per-person": [1, 2, 5, 8, 15],
};

/** The question each layer answers, used as its title. */
const QUESTIONS: Record<string, string> = {
  "population": "Where do most people live?", "gdp": "Which economies are the largest?", "gdp-per-capita": "Where is output per person highest?", "inflation": "Where are prices rising fastest?", "gdp-growth": "Which economies are growing fastest?", "unemployment": "Where is unemployment highest?", "trade": "Which economies depend most on trade?", "life-expectancy": "Where do people live longest?", "child-mortality": "Where are young children most at risk?", "internet-users": "Where is internet use most common?", "military-spending": "Which countries devote the most of their economy to defense?", "co2-per-person": "Where are emissions per person highest?",
};

/** Latest value per country. Values more than five years older than the newest are left out. */
export function indicatorLayers(): MapLayer[] {
  return countryIndicators.filter((i) => hasIndicator(i.code)).map((i) => {
    const latest = countries.flatMap((c) => { const p = recentOf(i.code, c.iso3); return p ? [[c.iso3, p] as const] : []; });
    const newest = Math.max(...latest.map(([, p]) => p[0]));
    return {
      id: i.slug, label: i.name, title: QUESTIONS[i.slug] ?? i.name, about: `${i.definition}`, date: `Latest value for each country, up to ${newest}`, cuts: CUTS[i.slug]!, format: i.format,
      source: { name: `World Bank, retrieved ${formatDate(indicatorData.retrieved)}`, url: `https://data.worldbank.org/indicator/${i.code}` },
      values: Object.fromEntries(latest.map(([iso, p]) => [iso, p[1]])),
    };
  });
}

export function newsLayer(counts: { iso3: string; count: number }[], latestDay: string): MapLayer {
  const max = Math.max(1, ...counts.map((c) => c.count));
  return {
    id: "news", label: "Countries in the news", title: "Which countries are in the news?", about: "How many stories named each country, from connected publishers and entries in Wikipedia’s Current Events portal. English-language publishers cover some places far more than others.", date: `Seven days to ${formatDate(latestDay)}`,
    cuts: [2, 4, 8, 15].filter((c) => c <= max), format: "number", noun: ["story", "stories"],
    source: { name: "Worldview’s connected sources", url: "/sources" }, values: Object.fromEntries(counts.map((c) => [c.iso3, c.count])),
  };
}

/** Countries named most in the last seven days, each with the latest entry that is mainly about it. A headline in `shown` or used for another country is not repeated. */
export function newsPlaces(desk: Desk, shown: Set<string> = new Set()): { list: NewsPlace[]; rest: typeof places } {
  const news = countriesInNews(desk);
  const named = new Set(news.map((n) => n.iso3));
  const list = news.map((n) => {
    const keep = (id: string) => { shown.add(id); return id; };
    // A publisher's own headline first. Wikipedia's entry stands in where no connected publisher covers the place.
    const report = desk.clusters.filter((c) => !shown.has(c.id) && c.lead.category === "Original reporting" && c.lead.countries[0] === n.iso3 && isSpecific(c.lead.title) && c.lead.hubs.length > 0).sort((a, b) => prominence(b) - prominence(a))[0];
    const place = places.find((p) => p.iso3 === n.iso3)!;
    if (report) return { ...place, count: n.count, headline: { title: shortened(report.lead.title, 120), href: `/story/${keep(report.id)}`, source: report.lead.publisher } };
    const about = desk.events.filter((x) => !shown.has(x.id) && !desk.reported.has(x.id) && eventCountries(x).includes(n.iso3));
    const mainly = about.filter((x) => eventCountries(x)[0] === n.iso3);
    const e = mainly.find((x) => !/^sport/i.test(x.category)) ?? mainly[0] ?? about[0];
    const title = e && splitHeadline(e.text).title;
    if (e && title) keep(e.id);
    return { ...place, count: n.count, headline: e && title ? { title: shortened(title, 120), href: eventHref(e), source: `Wikipedia, citing ${e.sources[0]!.publisher}` } : undefined };
  });
  return { list, rest: places.filter((p) => !named.has(p.iso3)) };
}
