import { hubs } from "@/content/hubs";
import type { HubSlug } from "@/content/types";
import { countryBases } from "./countries-base";
import { phraseRegex } from "./text";

const subtopicMatchers = hubs.flatMap((hub) => hub.subtopics.map((t) => ({ hub: hub.slug, slug: t.slug, re: phraseRegex(t.keywords) })));

/** How many subtopics of each subject the text mentions. */
export function hubScores(text: string): Map<HubSlug, number> {
  const counts = new Map<HubSlug, number>();
  for (const m of subtopicMatchers) if (m.re.test(text)) counts.set(m.hub, (counts.get(m.hub) ?? 0) + 1);
  return counts;
}

export interface Classification { hubs: HubSlug[]; subtopics: string[] }

/** Subtopics whose keywords appear in the text. Hubs come from the source when it already states them. */
export function classify(text: string, known: HubSlug[] = []): Classification {
  const matches = subtopicMatchers.filter((m) => m.re.test(text));
  const inKnown = known.length ? matches.filter((m) => known.includes(m.hub)) : matches;
  const counts = new Map<HubSlug, number>();
  for (const m of matches) counts.set(m.hub, (counts.get(m.hub) ?? 0) + 1);
  const guessed = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([h]) => h);
  return { hubs: known.length ? known : guessed, subtopics: [...new Set((inKnown.length ? inKnown : matches).map((m) => m.slug))] };
}

export function hubsForCategory(category: string): HubSlug[] {
  return hubs.filter((h) => h.portalCategories.includes(category)).map((h) => h.slug);
}

const ALIASES: Record<string, string[]> = {
  USA: ["United States", "U.S.", "US", "White House", "Washington, D.C."], GBR: ["United Kingdom", "UK", "Britain", "British", "England", "Scotland", "Wales", "Northern Ireland"],
  PSE: ["Palestine", "Palestinian", "Palestinians", "Gaza", "West Bank", "Hamas"], TUR: ["Turkey", "Türkiye", "Turkish"], CZE: ["Czech Republic", "Czechia", "Czech"],
  COD: ["Democratic Republic of the Congo", "DR Congo", "DRC", "Congolese"], COG: ["Republic of the Congo"], KOR: ["South Korea", "South Korean"], PRK: ["North Korea", "North Korean"],
  ARE: ["United Arab Emirates", "UAE", "Emirati", "Dubai"], CIV: ["Ivory Coast", "Côte d'Ivoire", "Ivorian"], MMR: ["Myanmar", "Burma"], RUS: ["Russia", "Russian", "Russians", "Kremlin", "Moscow"],
  CHN: ["China", "Chinese", "Beijing", "Hong Kong", "Macau"], PHL: ["Philippines", "Philippine", "Filipino", "Filipinos"], ISR: ["Israel", "Israeli", "Israelis"], IRN: ["Iran", "Iranian", "Tehran"], UKR: ["Ukraine", "Ukrainian", "Ukrainians", "Kyiv"],
  YEM: ["Yemen", "Yemeni", "Houthi", "Houthis"], LBN: ["Lebanon", "Lebanese", "Hezbollah"], DOM: ["Dominican Republic"], DMA: ["Dominica"], GEO: ["Georgia (country)", "Tbilisi"],
  SSD: ["South Sudan", "South Sudanese"], SDN: ["Sudan", "Sudanese"], GIN: ["Guinea"], GNB: ["Guinea-Bissau"], GNQ: ["Equatorial Guinea"], PNG: ["Papua New Guinea"], IRL: ["Republic of Ireland", "Ireland", "Irish"],
  IND: ["India", "Indian Army", "Indian government", "New Delhi"], NER: ["Niger"], NGA: ["Nigeria", "Nigerian"], TWN: ["Taiwan", "Taiwanese"], VAT: ["Vatican City", "Vatican", "Holy See", "Pope Leo XIV"], FSM: ["Micronesia"],
  AUS: ["Australia", "Australian"], AUT: ["Austria", "Austrian"], JOR: ["Jordan", "Jordanian"], TCD: ["Chad", "Chadian"],
};
/** Demonyms too ambiguous to use on their own. */
const SKIP_DEMONYM = new Set(["American", "Indian", "Georgian", "Dominican", "Guinean", "Congolese", "Korean", "Irish", "Saint Lucian"]);

const aliasToIso = new Map<string, string>();
for (const c of countryBases) {
  const names = ALIASES[c.iso3] ?? [c.name, c.wiki, ...(c.demonym && !SKIP_DEMONYM.has(c.demonym) && c.demonym.length > 3 ? [c.demonym] : [])];
  for (const n of names) if (!aliasToIso.has(n)) aliasToIso.set(n, c.iso3);
}
// Names that contain a country's name but mean something else. They are consumed without a match.
for (const decoy of ["Georgia (U.S. state)", "New Mexico", "South China Sea", "Gulf of Mexico", "Michael Jordan", "Jordan Bardella", "Jersey", "New Jersey", "Guinea pig", "Lebanon, Pennsylvania", "Indian Ocean", "Panama City, Florida", "China Lake"]) aliasToIso.set(decoy, "");

// Case-sensitive, because "Turkey" and "turkey", or "US" and "us", differ. Longest names win.
const countryRe = phraseRegex([...aliasToIso.keys()], "g");

/** ISO3 codes of countries named in the text, most frequently named first. */
export function countriesIn(text: string): string[] {
  const counts = new Map<string, number>();
  // "US$2 billion" states a currency, not a place.
  for (const m of text.replace(/\bUS\$/g, "$").matchAll(countryRe)) {
    const iso = aliasToIso.get(m[0]);
    if (iso) counts.set(iso, (counts.get(iso) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([iso]) => iso);
}
