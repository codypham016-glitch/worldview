import siteJson from "#data/site.json";
import countriesJson from "#data/countries.json";
import indicatorsJson from "#data/indicators.json";
import { countryBases, type CountryBase } from "./countries-base";
import { readableCaption } from "./text";

export interface ImageInfo { src: string; width: number; height: number; artist: string; license: string; licenseUrl?: string; page: string; date?: string; caption?: string }
export interface ArticleSnapshot { title: string; revision: number; description?: string; intro: string; image?: string }
interface SiteSnapshot { retrieved: string; articles: Record<string, ArticleSnapshot>; facts: Record<string, [string, string][]>; images: Record<string, ImageInfo> }
interface CountrySnapshot {
  government: string; legislature: string; largestCity: string; leaders: { title: string; name: string }[];
  overview?: ArticleSnapshot; history?: ArticleSnapshot; politics?: ArticleSnapshot; economy?: ArticleSnapshot; foreign?: ArticleSnapshot;
}
export type Series = [year: number, value: number][];
interface IndicatorSnapshot { retrieved: string; via: string; series: Record<string, Record<string, Series>> }

export const site = siteJson as unknown as SiteSnapshot;
const countryData = countriesJson as unknown as { retrieved: string; countries: Record<string, CountrySnapshot>; images: Record<string, ImageInfo> };
export const indicatorData = indicatorsJson as unknown as IndicatorSnapshot;

const described = (i?: ImageInfo) => i && { ...i, caption: readableCaption(i.caption) };

export const articleFor = (wiki: string) => site.articles[wiki];
export const imageFor = (wiki: string): ImageInfo | undefined => { const f = site.articles[wiki]?.image; return f ? described(site.images[f]) : undefined; };
/** The picture an event may lend to other pages. */
export const eventImage = (e: { wiki: string; ownPageOnly?: true }) => (e.ownPageOnly ? undefined : imageFor(e.wiki));
export const factsFor = (slug: string) => site.facts[slug] ?? [];
export const revisionUrl = (a: ArticleSnapshot) => `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(a.title.replace(/ /g, "_"))}&oldid=${a.revision}`;

export type Country = CountryBase & CountrySnapshot;
type Leader = Country["leaders"][number];
const NOT_HEAD = /vice|deputy|assembly|senate|parliament|chamber|council of|court|house|congress|storting/i;
/**
 * Who leads a country, by its form of government: the prime minister in a parliamentary system, the president in a
 * presidential one, the party leader in a communist state. Where power is shared, both are named.
 */
export function mainLeaders(c: Country): Leader[] {
  const leaders = c.leaders.filter((l) => !/^vacant/i.test(l.name));
  const find = (re: RegExp, not: RegExp) => leaders.find((l) => re.test(l.title) && !not.test(l.title));
  const government = find(/prime minister|premier|chancellor|taoiseach|head of (the )?(military )?government|chair\w* of the council of ministers/i, /deputy|vice|chief justice|federal chancellor/i);
  const state = find(/^(president|pope)$/i, NOT_HEAD) ?? find(/president|captains? regent|chair|king|emir|sultan|monarch|\bhead of state/i, NOT_HEAD);
  const above = find(/supreme leader/i, NOT_HEAD) ?? (/communist/i.test(c.government) ? find(/(general|first) secretary/i, NOT_HEAD) : undefined);
  // A governor-general stands in for a monarch who does not govern.
  const ceremonial = leaders.some((l) => /^governor-general/i.test(l.title));
  const chosen = above ? [above]
    : ceremonial ? [government ?? state]
    : /absolute|semi-/i.test(c.government) || !/presidential|parliamentary/i.test(c.government) ? [state, government]
    : /presidential/i.test(c.government) ? [state ?? government]
    : [government ?? state];
  const found = [...new Set(chosen.filter((l) => l !== undefined))];
  return found.length ? found : leaders.slice(0, 1);
}
export const countriesRetrieved = countryData.retrieved;
export const countries: Country[] = countryBases.map((c) => ({ ...c, ...countryData.countries[c.iso3]! }));
const byIso = new Map(countries.map((c) => [c.iso3, c]));
export const getCountry = (iso3: string) => byIso.get(iso3.toUpperCase());
export const countryName = (iso3: string) => byIso.get(iso3)?.name ?? iso3;
export const countryImage = (a?: ArticleSnapshot) => (a?.image ? described(countryData.images[a.image]) : undefined);

export const seriesFor = (code: string, iso3: string): Series => indicatorData.series[code]?.[iso3] ?? [];
export const latestOf = (s: Series) => s.at(-1);
const newestYear = new Map<string, number>();
/** The latest value, unless it is more than five years older than the newest one published for any country. */
export function recentOf(code: string, iso3: string) {
  if (!newestYear.has(code)) newestYear.set(code, Math.max(0, ...Object.values(indicatorData.series[code] ?? {}).map((s) => s.at(-1)?.[0] ?? 0)));
  const p = latestOf(seriesFor(code, iso3));
  return p && p[0] >= newestYear.get(code)! - 5 ? p : undefined;
}
export const hasIndicator = (code: string) => Object.keys(indicatorData.series[code] ?? {}).length > 50;
