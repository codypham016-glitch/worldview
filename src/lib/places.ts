import type { MapLayer } from "@/components/world-map";
import { countryIndicators } from "@/content/indicators";
import { formatDate } from "./format";
import { countries, hasIndicator, indicatorData, recentOf } from "./snapshot";

export const places = countries.map((c) => ({ iso3: c.iso3, numeric: c.numeric, name: c.name, at: c.latlng }));

/** Class boundaries chosen per indicator so each class holds a useful number of countries. */
const CUTS: Record<string, number[]> = {
  population: [1e6, 1e7, 3e7, 1e8, 3e8], gdp: [1e10, 1e11, 5e11, 1e12, 5e12], "gdp-per-capita": [2000, 5000, 15000, 30000, 60000], inflation: [2, 4, 6, 10, 25],
  "gdp-growth": [0, 2, 4, 6, 8], unemployment: [3, 5, 8, 12, 20], trade: [40, 60, 80, 110, 150], "life-expectancy": [60, 65, 70, 75, 80], "child-mortality": [5, 10, 25, 50, 80],
  "internet-users": [20, 40, 60, 80, 90], "military-spending": [1, 1.5, 2, 3, 5], "co2-per-person": [1, 2, 5, 8, 15],
};

/** Latest value per country. Values more than five years older than the newest are left out. */
export function indicatorLayers(): MapLayer[] {
  return countryIndicators.filter((i) => hasIndicator(i.code)).map((i) => {
    const latest = countries.flatMap((c) => { const p = recentOf(i.code, c.iso3); return p ? [[c.iso3, p] as const] : []; });
    const newest = Math.max(...latest.map(([, p]) => p[0]));
    return {
      id: i.slug, label: i.name, about: `${i.definition}`, date: `Latest value for each country, up to ${newest}`, cuts: CUTS[i.slug]!, format: i.format,
      source: { name: `World Bank, retrieved ${formatDate(indicatorData.retrieved)}`, url: `https://data.worldbank.org/indicator/${i.code}` },
      values: Object.fromEntries(latest.map(([iso, p]) => [iso, p[1]])),
    };
  });
}

export function newsLayer(counts: { iso3: string; count: number }[], latestDay: string): MapLayer {
  const max = Math.max(1, ...counts.map((c) => c.count));
  return {
    id: "news", label: "Countries in the news", about: "How many cited news entries named each country.", date: `Seven days to ${formatDate(latestDay)}`,
    cuts: [2, 4, 8, 15].filter((c) => c <= max), format: "number", noun: ["entry", "entries"],
    source: { name: "Wikipedia Current Events", url: "https://en.wikipedia.org/wiki/Portal:Current_events" }, values: Object.fromEntries(counts.map((c) => [c.iso3, c.count])),
  };
}
