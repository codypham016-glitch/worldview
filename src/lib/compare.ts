import type { StoryCluster } from "./cluster";
import type { Article } from "./feeds";
import { tokens } from "./text";

/*
 * Compares how publishers report one event. Everything here reads only the headline and summary each publisher put in its
 * own feed, and follows fixed rules on wording. Nothing judges which report is right.
 */

/* ---------- Independent reports ---------- */

const AGENCIES: [RegExp, string][] = [
  [/\bassociated press\b|\bAP\b/i, "Associated Press"], [/\breuters\b/i, "Reuters"], [/\bagence france[- ]presse\b|\bAFP\b/i, "AFP"],
  [/\bdpa\b/i, "dpa"], [/\bPA Media\b|\bpress association\b/i, "PA Media"], [/\bxinhua\b/i, "Xinhua"], [/\bbloomberg\b/i, "Bloomberg"],
];
/** The news agency a report credits as its author. A staff byline "and agencies" is the publisher's own work. */
export const agencyOf = (a: Pick<Article, "author">): string | undefined => AGENCIES.find(([re]) => a.author && re.test(a.author))?.[1];

/** Two reports carry the same text when three quarters of their distinctive words are shared. */
function sameText(a: Set<string>, b: Set<string>) {
  if (Math.min(a.size, b.size) < 8) return false;
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  return shared / (a.size + b.size - shared) >= 0.75;
}

/** One report per publisher, newest first, without opinion. */
export function oneEach(c: Pick<StoryCluster, "articles">): Article[] {
  const seen = new Set<string>();
  return c.articles.filter((a) => a.category !== "Opinion" && !seen.has(a.publisherId) && seen.add(a.publisherId));
}

/** Reports sorted into groups that do not rest on each other: copies of one agency's text count once. */
export function independentGroups(articles: Article[]): Article[][] {
  const groups: { agency?: string; words: Set<string>[]; items: Article[] }[] = [];
  for (const a of articles) {
    const agency = agencyOf(a), words = new Set(tokens(`${a.title} ${a.summary}`));
    const home = groups.find((g) => (agency && g.agency === agency) || g.items.some((x) => x.publisherId === a.publisherId) || g.words.some((w) => sameText(w, words)));
    if (home) { home.items.push(a); home.words.push(words); home.agency ??= agency; } else groups.push({ agency, words: [words], items: [a] });
  }
  return groups.map((g) => g.items);
}

/* ---------- What each headline puts first ---------- */

export type Emphasis = "Asks a question" | "Leads with accusations" | "Leads with the toll" | "Leads with a call to act" | "Leads with what someone said" | "States what happened";
const N = "(?:\\d[\\d,]*|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozens|hundreds|thousands)";
const RULES: [RegExp, Emphasis][] = [
  [/\?["'’”]?\s*$|\?\s|^(why|how|what|who|when|where|is|are|can|could|will|did|does|should)\b/i, "Asks a question"],
  [/\b(accus\w+|blam\w+|alleg\w+|violat\w+|condemn\w*|den(?:y|ies|ied))\b/i, "Leads with accusations"],
  [new RegExp(`\\b(kill(?:s|ed|ing)?|dead|deaths?|die[sd]?|injur\\w+|wound(?:s|ed|ing))\\b.*\\b${N}\\b|\\b${N}\\b.*\\b(killed|dead|die[sd]?|injured|wounded|deaths?)\\b|\\bdeath toll\\b`, "i"), "Leads with the toll"],
  [/\b(calls?|urges?|demands?|appeals?|pleads?|vows?|pledges?)\b(?!\s+(it|him|her|them)\b)/i, "Leads with a call to act"],
  [/\b(says?|said|warns?|warned|insists?|according to|tells?|told|claims?)\b/i, "Leads with what someone said"],
];
export const emphasisOf = (headline: string): Emphasis => RULES.find(([re]) => re.test(headline))?.[1] ?? "States what happened";

/* ---------- Figures that differ ---------- */

export type Measure = "killed" | "injured";
export interface Count { value: number; text: string }
const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const NUM = `(\\d{1,3}(?:,\\d{3})+|\\d+|${Object.keys(WORDS).join("|")})(?![\\d.,]*\\d|-?\\s?(?:years?|yr|month|day|week|hour|minute|km|miles?|percent|%|million|billion|st\\b|nd\\b|rd\\b|th\\b))`;
const HEDGE = "(at least|more than|over|nearly|almost|about|around|up to|some)?\\s*";
/** Words allowed between a number and its verb, as in "19 people were killed". A second verb or "and" would change the subject. */
const GAP = "(?:\\s+(?!and\\b|injur|wound|hurt|kill|dead|died|missing|after|as\\b)[\\p{L}'’-]+){0,3}\\s+";
const PATTERNS: Record<Measure, RegExp[]> = {
  killed: [new RegExp(`\\b${HEDGE}\\b${NUM}${GAP}(?:killed|dead|die|died|deaths)\\b`, "iu"), new RegExp(`\\b(?:kills?|killed|killing|leaves)\\s+${HEDGE}\\b${NUM}(?!${GAP}(?:injured|wounded|hurt|missing)\\b)`, "iu"), new RegExp(`\\b(?:death )?toll\\b[^.;]{0,30}?\\bto\\s+${HEDGE}\\b${NUM}`, "iu")],
  injured: [new RegExp(`\\b${HEDGE}\\b${NUM}${GAP}(?:injured|wounded|hurt)\\b`, "iu"), new RegExp(`\\b(?:injur(?:es|ed|ing)|wound(?:s|ed|ing))\\s+${HEDGE}\\b${NUM}`, "iu")],
};

/** The number a report gives, from its headline first and its summary second. */
export function countIn(a: Pick<Article, "title" | "summary">, measure: Measure): Count | undefined {
  for (const text of [a.title, a.summary]) for (const re of PATTERNS[measure]) {
    const m = text.match(re);
    if (!m) continue;
    const raw = m[2]!, value = WORDS[raw.toLowerCase()] ?? Number(raw.replace(/,/g, ""));
    // A bare number between 1900 and 2100 is almost always a year.
    if (!Number.isFinite(value) || value === 0 || (/^\d{4}$/.test(raw) && value >= 1900 && value <= 2100)) continue;
    return { value, text: [m[1]?.toLowerCase(), raw.toLowerCase()].filter(Boolean).join(" ") };
  }
  return undefined;
}

export interface Discrepancy { measure: Measure; rows: { count: Count; articles: Article[] }[] }
/** Counts on which publishers differ, lowest first. A count that everyone shares is not a discrepancy. */
export function discrepancies(articles: Article[]): Discrepancy[] {
  return (["killed", "injured"] as const).flatMap((measure) => {
    const rows = new Map<number, Discrepancy["rows"][number]>();
    for (const a of articles) {
      const count = countIn(a, measure);
      if (count) { const row = rows.get(count.value) ?? { count, articles: [] }; row.articles.push(a); rows.set(count.value, row); }
    }
    return rows.size > 1 ? [{ measure, rows: [...rows.values()].sort((a, b) => a.count.value - b.count.value) }] : [];
  });
}

export interface Comparison { reports: { article: Article; emphasis: Emphasis; agency?: string }[]; /** True when headlines do not all lead the same way. */ varied: boolean; differ: Discrepancy[]; publishers: number; independent: number; shared: string[] }
export function compareCoverage(c: Pick<StoryCluster, "articles">): Comparison {
  const articles = oneEach(c);
  const reports = articles.map((article) => ({ article, emphasis: emphasisOf(article.title), agency: agencyOf(article) }));
  const groups = independentGroups(articles);
  return {
    reports, varied: new Set(reports.map((r) => r.emphasis)).size > 1, differ: discrepancies(articles), publishers: articles.length, independent: groups.length,
    shared: groups.filter((g) => g.length > 1).flatMap((g) => g.map((a) => a.publisher)),
  };
}
