import MiniSearch from "minisearch";
import { explainers } from "@/content/explainers";
import { allSubtopics, hubs } from "@/content/hubs";
import { countryIndicators, usIndicators } from "@/content/indicators";
import { models, papers, reports } from "@/content/library";
import { getProfile, profiles, profileTypeLabel } from "@/content/profiles";
import { allEvents, timelines } from "@/content/timelines";
import { articleFor, countries, hasIndicator } from "./snapshot";
import { foldAccents, tokens } from "./text";

export type ResultGroup = "Countries" | "People" | "Organizations" | "Companies" | "Subjects" | "Timelines" | "Historical events" | "Deep dives" | "Data and statistics" | "Research papers" | "Reports" | "AI models";
export interface SearchDoc { id: string; group: ResultGroup; title: string; sub: string; body: string; href: string; keywords: string }

function buildDocs(): SearchDoc[] {
  return [
    ...countries.map((c) => ({ id: `c:${c.iso3}`, group: "Countries" as const, title: c.name, sub: `Country profile, ${c.subregion || c.region}`, body: c.overview?.intro ?? "", href: `/country/${c.iso3.toLowerCase()}`, keywords: [c.official, c.wiki, c.demonym, ...c.capital, c.iso3, c.iso2].join(" ") })),
    ...profiles.map((p) => ({ id: `p:${p.slug}`, group: (p.type === "person" ? "People" : p.type === "company" ? "Companies" : "Organizations") as ResultGroup, title: p.name, sub: articleFor(p.wiki)?.description ?? profileTypeLabel[p.type], body: p.why, href: `/profiles/${p.slug}`, keywords: `${p.wiki} ${p.tags.join(" ").replace(/-/g, " ")}` })),
    ...hubs.map((h) => ({ id: `h:${h.slug}`, group: "Subjects" as const, title: h.name, sub: "Subject hub", body: h.intro, href: `/explore/${h.slug}`, keywords: h.short })),
    ...allSubtopics.map((t) => ({ id: `s:${t.slug}`, group: "Subjects" as const, title: t.name, sub: t.hub.short, body: t.intro, href: `/explore/${t.hub.slug}/${t.slug}`, keywords: t.keywords.join(" ") })),
    ...timelines.map((t) => ({ id: `t:${t.slug}`, group: "Timelines" as const, title: t.title, sub: `Timeline, ${t.events[0]!.date.slice(0, 4)} to ${t.events.at(-1)!.date.slice(0, 4)}`, body: t.summary, href: `/history/${t.slug}`, keywords: `history timeline ${t.slug.replace(/-/g, " ")} ${t.profiles.map((s) => getProfile(s)?.name ?? "").join(" ")}` })),
    ...allEvents.map((e) => ({ id: `e:${e.timeline.slug}/${e.slug}`, group: "Historical events" as const, title: e.title, sub: `${e.date.slice(0, 4)}, ${e.timeline.title}`, body: `${e.summary} ${e.significance}`, href: `/history/${e.timeline.slug}/${e.slug}`, keywords: `${e.wiki} ${e.date.slice(0, 4)} ${e.place ?? ""}` })),
    ...explainers.map((x) => ({ id: `x:${x.slug}`, group: "Deep dives" as const, title: x.title, sub: x.question, body: Object.values(x.parts).join(" "), href: `/research/explainers/${x.slug}`, keywords: `explained explainer guide ${x.terms.map((t) => t.term).join(" ")}` })),
    ...countryIndicators.filter((i) => hasIndicator(i.code)).map((i) => ({ id: `d:${i.slug}`, group: "Data and statistics" as const, title: i.name, sub: "Compare countries over time", body: `${i.definition} ${i.why}`, href: `/research/data/${i.slug}`, keywords: `${i.short} data statistics chart world bank` })),
    ...usIndicators.map((i) => ({ id: `u:${i.slug}`, group: "Data and statistics" as const, title: `US ${i.name.toLowerCase()}`, sub: `US economy, ${i.agency}`, body: `${i.definition} ${i.why}`, href: `/economy#${i.slug}`, keywords: "united states economy data" })),
    ...papers.map((p) => ({ id: `r:${p.slug}`, group: "Research papers" as const, title: p.title, sub: `${p.authors}, ${p.year}`, body: `${p.finding} ${p.limits}`, href: `/research/papers#${p.slug}`, keywords: `${p.venue} ${p.tags.join(" ")}` })),
    ...reports.map((r) => ({ id: `o:${r.title}`, group: "Reports" as const, title: r.title, sub: r.publisher, body: r.about, href: `/research/papers#reports`, keywords: "report" })),
    ...models.map((m) => ({ id: `m:${m.name}`, group: "AI models" as const, title: m.name, sub: `${m.developer}, ${m.released.slice(0, 4)}`, body: m.capabilities, href: `/research/models`, keywords: `ai model ${m.type}` })),
    { id: "u:elections", group: "Data and statistics", title: "US presidential election results by state", sub: "Interactive map, 2000 to 2024", body: "Electoral votes, popular votes and state winners, plus upcoming elections worldwide.", href: "/elections", keywords: "electoral college map calendar vote 2028 2024 midterm" },
  ];
}

let engine: MiniSearch<SearchDoc> | undefined;
let docs: Map<string, SearchDoc> | undefined;
function getEngine() {
  if (!engine) {
    const all = buildDocs();
    docs = new Map(all.map((d) => [d.id, d]));
    engine = new MiniSearch<SearchDoc>({
      fields: ["title", "keywords", "sub", "body"], storeFields: ["id"],
      processTerm: (term) => tokens(term)[0] ?? null,
      searchOptions: { boost: { title: 6, keywords: 2.5, sub: 1.5 }, prefix: (t) => t.length > 2, fuzzy: (t) => (t.length > 5 ? 0.18 : false), combineWith: "OR" },
    });
    engine.addAll(all);
  }
  return engine;
}

/** Abbreviations readers type, spelled out so they match titles. */
const EXPAND: Record<string, string> = {
  ai: "artificial intelligence", us: "United States", usa: "United States", "u.s.": "United States", uk: "United Kingdom", eu: "European Union", un: "United Nations", fed: "Federal Reserve",
  "the fed": "Federal Reserve", who: "World Health Organization", imf: "International Monetary Fund", wto: "World Trade Organization", uae: "United Arab Emirates", drc: "DR Congo", llm: "large language models", scotus: "Supreme Court of the United States", ecb: "European Central Bank", icc: "International Criminal Court",
};

export type Intent = "news" | "history" | "data" | "general";
export interface ParsedQuery { subject: string; intent: Intent; from?: number }

/** Turns a question into its subject and what the reader seems to want. */
export function parseQuery(raw: string): ParsedQuery {
  let q = raw.replace(/[?!"“”]/g, " ").replace(/\s+/g, " ").trim();
  const from = q.match(/\bsince (\d{4})\b/i)?.[1];
  const intent: Intent = /\b(happening|latest|news|today|now|current|recent)\b/i.test(q) ? "news"
    : /\b(history|origins?|timeline|developed|evolved|evolution|began|started|since \d{4})\b/i.test(q) ? "history"
    : /\b(data|statistics|rate|chart|compare|how many|how much|population of|gdp of)\b/i.test(q) ? "data" : "general";
  q = q
    .replace(/^(what|who|why|how|when|where|which)('s| is| are| was| were| has| have| did| does| do)?\b/i, "")
    .replace(/\b(happening|going on|the latest|latest|news|today|right now|currently|recent|major|developments?|(the )?history of|(the )?origins? of|timeline of|developed|evolved|(the )?evolution of|since \d{4}|tell me about|explain|data on|statistics (on|for))\b/gi, " ")
    .replace(/\s+/g, " ").trim().replace(/^(in|on|of|about|with|the|for|is|are)\s+/i, "").replace(/^(in|the)\s+/i, "").replace(/\s+(in|on|of|about|with)$/i, "").trim();
  return { subject: q || raw.trim(), intent, from: from ? Number(from) : undefined };
}

const BOOST: Record<Intent, Partial<Record<ResultGroup, number>>> = {
  news: { Countries: 1.6 }, history: { Timelines: 3, "Historical events": 1.6, "Deep dives": 1.3 }, data: { "Data and statistics": 2.5, Countries: 1.4 }, general: { Countries: 1.3, Subjects: 1.1, Timelines: 1.1 },
};

export interface SearchResults { query: ParsedQuery; best?: SearchDoc; groups: { group: ResultGroup; docs: SearchDoc[] }[]; total: number }

export function searchLibrary(raw: string, perGroup = 6): SearchResults {
  const query = parseQuery(raw);
  const spelled = query.subject.split(" ").map((w) => (w === w.toUpperCase() || query.subject === w ? EXPAND[w.toLowerCase()] ?? w : w)).join(" ");
  const subject = foldAccents(spelled.toLowerCase()).replace(/[.\s]+$/, "");
  const terms = new Set(tokens(spelled));
  if (!terms.size) return { query, groups: [], total: 0 };
  const hits = getEngine().search(spelled)
    .map((h) => {
      const doc = docs!.get(h.id as string)!;
      const title = foldAccents(doc.title.toLowerCase());
      const matched = new Set(h.queryTerms).size / terms.size;
      let score = h.score * (BOOST[query.intent][doc.group] ?? 1) * matched ** 2;
      if (title === subject || title.replace(/^the /, "") === subject) score *= 6;
      else if (title.startsWith(subject)) score *= 1.6;
      // A subject found only through its news keywords, such as "Bank of Japan", is not about the place.
      const loose = doc.group === "Subjects" && Object.values(h.match).every((fields) => fields.every((f) => f === "keywords"));
      return { doc, score, base: h.score * matched, loose, exact: title === subject };
    })
    .sort((a, b) => b.score - a.score);
  const top = Math.max(0, ...hits.map((h) => h.base));
  const named = hits.some((h) => h.exact);
  const kept = hits.filter((h) => h.base > top * 0.12 && !(named && h.loose)).slice(0, 60);
  const groups = new Map<ResultGroup, SearchDoc[]>();
  for (const { doc } of kept) { const g = groups.get(doc.group) ?? []; if (g.length < perGroup) g.push(doc); groups.set(doc.group, g); }
  return { query, best: kept[0]?.doc, groups: [...groups.entries()].map(([group, d]) => ({ group, docs: d })), total: kept.length };
}

/** Scores free text, such as headlines, against the query. Every significant word must appear. */
export function matchText(text: string, subject: string): number {
  const wanted = tokens(subject);
  if (!wanted.length) return 0;
  const have = new Map<string, number>();
  for (const t of tokens(text)) have.set(t, (have.get(t) ?? 0) + 1);
  let score = 0;
  for (const w of wanted) { const n = have.get(w); if (!n) return 0; score += 1 + Math.log(n); }
  return score / wanted.length;
}
