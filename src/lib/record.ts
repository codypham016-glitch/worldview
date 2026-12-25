import type { HubSlug, SourceCategory } from "@/content/types";
import { countIn, type Measure } from "./compare";
import type { Article } from "./feeds";
import { tokens } from "./text";

/*
 * What Worldview remembers between visits. A scheduled job reads every feed, compares it with this record and saves the
 * result, so that a feed going quiet does not erase what it said and a reworded headline does not pass unnoticed.
 * The record holds headlines, links, times and counts. Publishers' summaries are never stored.
 */

export interface FeedMemory { checkedAt: string; /** Last time the feed answered with items. */ okAt?: string; items: number; reason?: string; failures: number }
export interface SeenArticle {
  id: string; title: string; url: string; publisherId: string; category: SourceCategory; published: string; updated?: string; author?: string;
  hubs?: HubSlug[]; subtopics?: string[]; countries?: string[]; counts?: Partial<Record<Measure, number>>;
  /** When Worldview first and last found the report in a feed. */
  firstSeen: string; lastSeen: string;
}
export type ChangeKind = "headline" | "count" | "correction";
export interface Change { articleId: string; url: string; publisherId: string; at: string; published: string; kind: ChangeKind; from: string; to: string; headline: string }
export interface NewsRecord { version: 1; startedAt: string; updatedAt: string; feeds: Record<string, FeedMemory>; articles: SeenArticle[]; changes: Change[] }

export const KEEP_DAYS = 7, KEEP_CHANGES_DAYS = 90, MAX_ARTICLES = 3000, MAX_CHANGES = 400;
const DAY = 86_400_000;

export const emptyRecord = (now: string): NewsRecord => ({ version: 1, startedAt: now, updatedAt: now, feeds: {}, articles: [], changes: [] });

/** Reads a stored record, or nothing when the file is not one. */
export function readRecord(text: string): NewsRecord | undefined {
  try {
    const r = JSON.parse(text) as NewsRecord;
    return r?.version === 1 && Array.isArray(r.articles) && Array.isArray(r.changes) && r.feeds && !Number.isNaN(Date.parse(r.updatedAt)) ? r : undefined;
  } catch {
    return undefined;
  }
}

const letters = (s: string) => s.normalize("NFKC").toLowerCase().replace(/^(live|breaking|updated?|watch|video)\s*[:–-]\s*/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Punctuation, capitals and word order are style. A different set of words is a change a reader should know about. */
export function reworded(from: string, to: string): boolean {
  if (letters(from) === letters(to)) return false;
  const a = new Set(tokens(from)), b = new Set(tokens(to));
  return a.size !== b.size || [...a].some((w) => !b.has(w));
}
const CORRECTION = /^\W*(correction|corrected|clarification)\b|[([](corrected|correction)[^)\]]*[)\]]|\bthis (story|article|report|headline) has been corrected\b/i;
export const marksCorrection = (a: Pick<Article, "title" | "summary">) => CORRECTION.test(a.title) || CORRECTION.test(a.summary);

const countsOf = (a: Article): SeenArticle["counts"] => {
  const killed = countIn(a, "killed")?.value, injured = countIn(a, "injured")?.value;
  return killed || injured ? { ...(killed && { killed }), ...(injured && { injured }) } : undefined;
};

export interface FeedReading { url: string; ok: boolean; items: number; reason?: string }

/** The next record: what was known, what the feeds say now, and every difference between the two. */
export function updateRecord(prior: NewsRecord, articles: Article[], feeds: FeedReading[], now: string): NewsRecord {
  const seen = new Map(prior.articles.map((a) => [a.id, a]));
  const changes = [...prior.changes];
  // Publishers test headlines and switch between them. Each wording is logged once.
  const logged = new Set(changes.map((c) => `${c.articleId}|${c.kind}|${letters(c.to)}`));
  const log = (a: Article, kind: ChangeKind, from: string, to: string) => {
    const key = `${a.id}|${kind}|${letters(to)}`;
    if (logged.has(key)) return;
    logged.add(key);
    changes.push({ articleId: a.id, url: a.url, publisherId: a.publisherId, at: now, published: a.published, kind, from, to, headline: a.title });
  };
  for (const a of articles) {
    const old = seen.get(a.id), counts = countsOf(a);
    if (old) {
      if (marksCorrection(a) && !logged.has(`${a.id}|correction|${letters(a.title)}`) && !changes.some((c) => c.articleId === a.id && c.kind === "correction")) log(a, "correction", old.title, a.title);
      else if (reworded(old.title, a.title)) log(a, "headline", old.title, a.title);
      for (const m of ["killed", "injured"] as const) {
        const was = old.counts?.[m], is = counts?.[m];
        if (was && is && was !== is) log(a, "count", `${was} ${m}`, `${is} ${m}`);
      }
    }
    seen.set(a.id, {
      id: a.id, title: a.title, url: a.url, publisherId: a.publisherId, category: a.category, published: old?.published ?? a.published,
      // A feed that moves its date forward is reporting an update, not a new publication.
      updated: a.updated ?? (old && a.published > old.published ? a.published : old?.updated), author: a.author,
      ...(a.hubs.length && { hubs: a.hubs }), ...(a.subtopics.length && { subtopics: a.subtopics }), ...(a.countries.length && { countries: a.countries }), counts: counts ?? old?.counts,
      firstSeen: old?.firstSeen ?? now, lastSeen: now,
    });
  }
  const t = Date.parse(now), oldest = new Date(t - KEEP_DAYS * DAY).toISOString(), oldestChange = new Date(t - KEEP_CHANGES_DAYS * DAY).toISOString();
  return {
    version: 1, startedAt: prior.startedAt, updatedAt: now,
    feeds: Object.fromEntries(feeds.map((f) => {
      const before = prior.feeds[f.url];
      return [f.url, { checkedAt: now, okAt: f.ok ? now : before?.okAt, items: f.ok ? f.items : before?.items ?? 0, reason: f.ok ? undefined : f.reason, failures: f.ok ? 0 : (before?.failures ?? 0) + 1 }];
    })),
    articles: [...seen.values()].filter((a) => a.published >= oldest).sort((a, b) => b.published.localeCompare(a.published)).slice(0, MAX_ARTICLES),
    changes: changes.filter((c) => c.at >= oldestChange).sort((a, b) => b.at.localeCompare(a.at)).slice(0, MAX_CHANGES),
  };
}

/* ---------- Freshness ---------- */

/** A copy older than this is shown with its age and never called current. */
export const STALE_AFTER = 3 * 3_600_000;
export type FeedState = "fresh" | "stale" | "down";
export const stateOf = (readAt: string | undefined, now: number): FeedState => (!readAt ? "down" : now - Date.parse(readAt) > STALE_AFTER ? "stale" : "fresh");

/** The time by which at least half of the answering feeds had been read, so one quick feed cannot make the rest look current. */
export function halfReadBy(times: string[]): string | undefined {
  const sorted = [...times].sort();
  return sorted[Math.floor((sorted.length - 1) / 2)];
}
