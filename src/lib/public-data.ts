import "server-only";
import savedUsJson from "#data/us-series.json";
import { cache } from "react";
import { getUsIndicator, usIndicators, type UsIndicator } from "@/content/indicators";
import { publishers } from "@/content/sources";
import type { HubSlug } from "@/content/types";
import { parseFeed, type Article } from "./feeds";
import { getJson, getText, type Fetched } from "./http";
import { XMLParser } from "fast-xml-parser";
import { excerpt, stripHtml } from "./text";
import { halfReadBy, readRecord, stateOf, type Change, type FeedState, type NewsRecord } from "./record";
import { createLastGood } from "./last-good";
import { shared } from "./shared";

/* ---------- News feeds ---------- */

/**
 * `state` is judged by when the copy in use was read, so an old copy that still loads is reported as old.
 * `copy` marks a feed that failed just now and is shown from its last good reading. `reason` says why it failed.
 */
export interface FeedStatus { publisherId: string; publisher: string; url: string; ok: boolean; state: FeedState; items: number; copy?: boolean; fetchedAt?: string; reason?: string }
export interface News {
  articles: Article[]; status: FeedStatus[];
  /** At least half of the feeds were read at or before this time. */
  checkedAt?: string;
  state: FeedState;
  changes: Change[];
  /** When the scheduled job last saved its record, if one could be read. */
  recordedAt?: string; recordingSince?: string;
}

/** Address of the news record. On Vercel it follows from the repository. Without one the site still works, but cannot show changes. */
export function recordUrl(): string | undefined {
  const { NEWS_RECORD_URL, VERCEL_GIT_PROVIDER, VERCEL_GIT_REPO_OWNER, VERCEL_GIT_REPO_SLUG } = process.env;
  if (NEWS_RECORD_URL) return NEWS_RECORD_URL;
  return VERCEL_GIT_PROVIDER === "github" && VERCEL_GIT_REPO_OWNER && VERCEL_GIT_REPO_SLUG ? `https://raw.githubusercontent.com/${VERCEL_GIT_REPO_OWNER}/${VERCEL_GIT_REPO_SLUG}/news-record/record.json` : undefined;
}

/** Fills the gaps in what the feeds say now with what the record saw in the past week. The live version always wins. */
export function withRecord(live: Article[], record: NewsRecord | undefined): Article[] {
  if (!record) return live;
  const known = new Map(record.articles.map((a) => [a.id, a]));
  const current = live.map((a) => { const k = known.get(a.id); return k ? { ...a, firstSeen: k.firstSeen, published: k.published < a.published ? k.published : a.published, updated: a.updated ?? k.updated } : a; });
  const have = new Set(live.map((a) => a.id));
  const saved = record.articles.flatMap((a): Article[] => {
    const p = publishers.find((x) => x.id === a.publisherId);
    if (!p || have.has(a.id)) return [];
    return [{ id: a.id, title: a.title, summary: "", url: a.url, publisherId: p.id, publisher: p.name, region: p.region, category: a.category, author: a.author, published: a.published, updated: a.updated, firstSeen: a.firstSeen, saved: true, hubs: a.hubs ?? [], subtopics: a.subtopics ?? [], countries: a.countries ?? [] }];
  });
  return [...current, ...saved];
}

interface Reading { items: Article[]; status: FeedStatus }

function readEach(): Promise<Reading[]> {
  return Promise.all(publishers.flatMap((publisher) => publisher.feeds.map(async (feed) => {
    const res = await getText(feed.url, { revalidate: 600, timeoutMs: 8000, retries: 2 });
    let items: Article[] = [];
    let reason = res.ok ? undefined : res.reason;
    if (res.ok) {
      try { items = parseFeed(res.data, publisher, feed.hubs); } catch { reason = "The feed could not be read"; }
      if (!reason && items.length === 0) reason = "The feed was empty";
    }
    const fetchedAt = res.ok && !reason ? res.fetchedAt : undefined;
    if (reason) console.warn(`[feeds] ${publisher.name}: ${reason} (${feed.url})`);
    const status: FeedStatus = { publisherId: publisher.id, publisher: publisher.name, url: feed.url, ok: !reason, state: stateOf(fetchedAt, Date.now()), items: items.length, reason, fetchedAt };
    return { items, status };
  })));
}

const lastGood = createLastGood();
/** Shows a feed that just failed from its last good copy, with the time that copy was really read. */
async function withCopies(results: Reading[]): Promise<Reading[]> {
  const answered = Object.fromEntries(results.flatMap(({ items, status: s }) => (s.ok && s.fetchedAt ? [[s.url, { readAt: s.fetchedAt, items }]] : [])));
  const copies = await lastGood(answered, results.flatMap(({ status: s }) => (s.ok ? [] : [s.url])));
  return results.map((r) => {
    const copy = r.status.ok ? undefined : copies[r.status.url];
    return copy ? { items: copy.items, status: { ...r.status, copy: true, items: copy.items.length, fetchedAt: copy.readAt, state: stateOf(copy.readAt, Date.now()) } } : r;
  });
}

function combine(results: Reading[]): Pick<News, "articles" | "status"> {
  const cutoff = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const seen = new Map<string, Article>();
  for (const a of results.flatMap((r) => r.items)) {
    if (a.published < cutoff) continue;
    const prior = seen.get(a.id);
    // The same report in two feeds of one publisher belongs to both subjects.
    seen.set(a.id, prior ? { ...prior, hubs: [...new Set([...prior.hubs, ...a.hubs])], subtopics: [...new Set([...prior.subtopics, ...a.subtopics])] } : a);
  }
  return { articles: [...seen.values()].sort((a, b) => b.published.localeCompare(a.published)), status: results.map((r) => r.status) };
}

/** Reads every connected feed. The scheduled job uses this alone. Pages add the last good copies and the record to it. */
export const readFeeds = async () => combine(await readEach());

async function getRecord(): Promise<NewsRecord | undefined> {
  const url = recordUrl();
  const res = url ? await getText(url, { revalidate: 600, timeoutMs: 8000, retries: 2 }) : undefined;
  return res?.ok ? readRecord(res.data) : undefined;
}

export const getNews = shared(60, async (): Promise<News> => {
  const [live, record] = await Promise.all([readEach().then(withCopies).then(combine), getRecord()]);
  const now = Date.now(), cutoff = new Date(now - 7 * 86_400_000).toISOString();
  // When the site's own copy of a feed is older than the scheduled job's reading, the job's time is the true one.
  const status = live.status.map((s): FeedStatus => {
    const okAt = record?.feeds[s.url]?.okAt;
    // A feed shown from its last good copy keeps that copy's time, because its headlines are no newer.
    const readAt = s.copy ? s.fetchedAt : [s.fetchedAt, okAt].filter((t) => t !== undefined).sort().at(-1);
    return { ...s, fetchedAt: readAt, state: stateOf(readAt, now) };
  });
  const checkedAt = halfReadBy(status.flatMap((s) => (s.fetchedAt ? [s.fetchedAt] : [])));
  return {
    articles: withRecord(live.articles, record).filter((a) => a.published >= cutoff).sort((a, b) => b.published.localeCompare(a.published)),
    status, checkedAt, state: stateOf(checkedAt, now), changes: record?.changes ?? [], recordedAt: record?.updatedAt, recordingSince: record?.startedAt,
  };
});

/* ---------- US indicators from FRED ---------- */

export type Observation = [date: string, value: number];
/** `saved` marks figures from the stored copy, used when FRED does not answer. Their date is the day they were read. */
export interface UsSeries { indicator: UsIndicator; observations: Observation[]; fetchedAt: string; saved?: boolean }
export type SavedUsSeries = Record<string, { retrieved: string; observations: Observation[] }>;
const savedUs = savedUsJson as unknown as SavedUsSeries;

export const fredCsvUrl = (i: UsIndicator) => `https://fred.stlouisfed.org/graph/fredgraph.csv?${new URLSearchParams({ id: i.series, ...(i.transform ? { transformation: i.transform } : {}) })}`;

export function parseFredCsv(csv: string): Observation[] {
  return csv.trim().split(/\r?\n/).slice(1).flatMap((line) => {
    const [date, value] = line.split(",");
    const v = Number(value);
    return date && /^\d{4}-\d\d-\d\d$/.test(date) && value !== "" && value !== "." && Number.isFinite(v) ? [[date, v] as Observation] : [];
  });
}

export const getUsSeries = cache(async (slug: string): Promise<Fetched<UsSeries>> => {
  const indicator = getUsIndicator(slug);
  if (!indicator) return { ok: false, reason: "Unknown indicator" };
  const res = await getText(fredCsvUrl(indicator), { revalidate: 21_600, timeoutMs: 15_000, retries: 1 });
  const observations = res.ok ? parseFredCsv(res.data) : [];
  if (res.ok && observations.length) return { ok: true, fetchedAt: res.fetchedAt, data: { indicator, observations, fetchedAt: res.fetchedAt } };
  const copy = savedUs[slug];
  if (copy) return { ok: true, fetchedAt: copy.retrieved, data: { indicator, observations: copy.observations, fetchedAt: copy.retrieved, saved: true } };
  return { ok: false, reason: res.ok ? "The source sent no observations" : res.reason };
});
export const getAllUsSeries = cache(() => Promise.all(usIndicators.map(async (i) => ({ indicator: i, result: await getUsSeries(i.slug) }))));

/* ---------- US government records ---------- */

export interface GovernmentAction { title: string; number?: string; date: string; url: string; summary?: string; agency?: string }

interface FederalRegisterResponse { results?: { title: string; html_url: string; publication_date: string; signing_date?: string; executive_order_number?: string; abstract?: string; agencies?: { name?: string }[] }[] }
const FR = "https://www.federalregister.gov/api/v1/documents.json?";

export const getExecutiveOrders = cache(async (): Promise<Fetched<GovernmentAction[]>> => {
  const params = new URLSearchParams([["conditions[type][]", "PRESDOCU"], ["conditions[presidential_document_type][]", "executive_order"], ["order", "newest"], ["per_page", "12"], ...["title", "html_url", "publication_date", "signing_date", "executive_order_number"].map((f) => ["fields[]", f] as [string, string])]);
  const res = await getJson<FederalRegisterResponse>(FR + params, { revalidate: 3600 });
  if (!res.ok) return res;
  return { ok: true, fetchedAt: res.fetchedAt, data: (res.data.results ?? []).map((d) => ({ title: d.title, number: d.executive_order_number ? `EO ${d.executive_order_number}` : undefined, date: d.signing_date ?? d.publication_date, url: d.html_url })) };
});

export const getSignificantRules = cache(async (): Promise<Fetched<GovernmentAction[]>> => {
  const params = new URLSearchParams([["conditions[type][]", "RULE"], ["conditions[significant]", "1"], ["order", "newest"], ["per_page", "8"], ...["title", "html_url", "publication_date", "abstract", "agencies"].map((f) => ["fields[]", f] as [string, string])]);
  const res = await getJson<FederalRegisterResponse>(FR + params, { revalidate: 3600 });
  if (!res.ok) return res;
  return { ok: true, fetchedAt: res.fetchedAt, data: (res.data.results ?? []).map((d) => ({ title: d.title, date: d.publication_date, url: d.html_url, summary: d.abstract ? excerpt(d.abstract, 200) : undefined, agency: d.agencies?.at(-1)?.name })) };
});

interface CongressResponse { bills?: { congress: number; type: string; number: string; title: string; originChamber: string; latestAction?: { actionDate: string; text: string } }[] }
const BILL_PATH: Record<string, string> = { HR: "house-bill", S: "senate-bill", HJRES: "house-joint-resolution", SJRES: "senate-joint-resolution", HCONRES: "house-concurrent-resolution", SCONRES: "senate-concurrent-resolution", HRES: "house-resolution", SRES: "senate-resolution" };

/** Bills with the most recent recorded action. DEMO_KEY is a shared public key with a low limit. */
export const getRecentBills = cache(async (): Promise<Fetched<GovernmentAction[]>> => {
  const key = process.env.CONGRESS_API_KEY ?? "DEMO_KEY";
  const res = await getJson<CongressResponse>(`https://api.congress.gov/v3/bill?${new URLSearchParams({ format: "json", limit: "250", sort: "updateDate desc", api_key: key })}`, { revalidate: 21_600 });
  if (!res.ok) return res;
  return {
    ok: true, fetchedAt: res.fetchedAt,
    // The API sorts by when a record was edited, which can be years after the last action. Sort by the action itself.
    data: (res.data.bills ?? []).filter((b) => b.latestAction).sort((a, b) => b.latestAction!.actionDate.localeCompare(a.latestAction!.actionDate)).slice(0, 12).map((b) => ({
      title: b.title, number: `${b.type.replace("HR", "H.R.").replace(/^S$/, "S.")} ${b.number}`, date: b.latestAction!.actionDate, summary: b.latestAction!.text,
      url: `https://www.congress.gov/bill/${b.congress}th-congress/${BILL_PATH[b.type] ?? "house-bill"}/${b.number}`,
    })),
  };
});

/* ---------- New research ---------- */

export interface ResearchItem { id: string; title: string; authors: string; date: string; url: string; abstract: string; venue: string; status: "Preprint" | "Journal article" }

const atom = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", parseTagValue: false });
const arr = <T,>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
const nameList = (names: string[]) => (names.length > 3 ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} others` : names.join(", "));

const TEX: Record<string, string> = { leq: "≤", le: "≤", geq: "≥", ge: "≥", sim: "about ", approx: "≈", times: "×", pm: "±", mu: "μ", alpha: "α", beta: "β", gamma: "γ", delta: "δ", Delta: "Δ", sigma: "σ", lambda: "λ", pi: "π", epsilon: "ε", theta: "θ", omega: "ω", Omega: "Ω", odot: "☉", oplus: "⊕", cdot: "·", to: "→", rightarrow: "→", ell: "ℓ", circ: "°", infty: "∞", ll: "≪", gg: "≫", neq: "≠" };
/** Abstracts arrive with LaTeX in them. This keeps the symbols readers know and drops the markup. */
export const untex = (text: string) => text
  .replace(/\\(?:mathrm|mathbf|mathit|mathcal|mathbb|text|textit|textbf|emph|rm|bf|it|operatorname|url|href)\s*\{([^{}]*)\}/g, "$1")
  .replace(/\$([^$]{1,160})\$/g, (_, m: string) => m.replace(/[_^]\{([^{}]*)\}/g, " $1").replace(/[_^]\\?(\w+)/g, "$1"))
  .replace(/\\([A-Za-z]+)/g, (_, w: string) => TEX[w] ?? "").replace(/\\[,;:! ]/g, " ").replace(/\\([%&#_])/g, "$1").replace(/[{}]/g, "").replace(/``|''/g, '"').replace(/ -- /g, ", ").replace(/~/g, " ").replace(/\s+/g, " ").trim();

export function parseArxiv(xml: string): ResearchItem[] {
  const feed = (atom.parse(xml) as { feed?: { entry?: any } }).feed;
  return arr(feed?.entry).flatMap((e: any) => e?.id && e.title ? [{
    id: String(e.id), title: untex(stripHtml(String(e.title))), authors: nameList(arr(e.author).map((a: any) => String(a.name))), date: String(e.published).slice(0, 10),
    url: String(e.id).replace("http://", "https://").replace(/v\d+$/, ""), abstract: excerpt(untex(stripHtml(String(e.summary ?? ""))), 320), venue: `arXiv, ${e["arxiv:primary_category"]?.["@term"] ?? "preprint"}`, status: "Preprint" as const,
  }] : []);
}

const ARXIV_QUERY: Partial<Record<HubSlug, string>> = { technology: "cat:cs.AI OR cat:cs.LG OR cat:cs.RO OR cat:cs.CR", science: "cat:q-bio.NC OR cat:astro-ph.EP OR cat:q-bio.GN OR cat:physics.chem-ph", business: "cat:econ.GN OR cat:q-fin.EC" };

export const getPreprints = cache(async (hub: HubSlug, limit = 8): Promise<Fetched<ResearchItem[]>> => {
  const q = ARXIV_QUERY[hub];
  if (!q) return { ok: false, reason: "No preprint server covers this subject" };
  const res = await getText(`https://export.arxiv.org/api/query?${new URLSearchParams({ search_query: q, sortBy: "submittedDate", sortOrder: "descending", max_results: String(limit) })}`, { revalidate: 21_600, timeoutMs: 15_000, retries: 1 });
  return res.ok ? { ok: true, data: parseArxiv(res.data), fetchedAt: res.fetchedAt } : res;
});

interface PubMedSummary { result?: { uids: string[] } & Record<string, { uid: string; title: string; fulljournalname: string; sortpubdate: string; epubdate?: string; authors?: { name: string }[]; pubtype?: string[] }> }

/** Recent reviews and trials in leading general journals, so the list leans toward stronger evidence. */
export const getMedicalResearch = cache(async (limit = 8): Promise<Fetched<ResearchItem[]>> => {
  const E = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/";
  const term = '("N Engl J Med"[jour] OR "Lancet"[jour] OR "JAMA"[jour] OR "BMJ"[jour] OR "Nat Med"[jour] OR "Cochrane Database Syst Rev"[jour]) AND (randomized controlled trial[pt] OR systematic review[pt] OR meta-analysis[pt])';
  const found = await getJson<{ esearchresult?: { idlist?: string[] } }>(`${E}esearch.fcgi?${new URLSearchParams({ db: "pubmed", term, retmax: String(limit), sort: "pub_date", retmode: "json" })}`, { revalidate: 21_600, retries: 1 });
  if (!found.ok) return found;
  const ids = found.data.esearchresult?.idlist ?? [];
  if (!ids.length) return { ok: false, reason: "The search returned nothing" };
  const res = await getJson<PubMedSummary>(`${E}esummary.fcgi?${new URLSearchParams({ db: "pubmed", id: ids.join(","), retmode: "json" })}`, { revalidate: 21_600, retries: 1 });
  if (!res.ok) return res;
  return { ok: true, fetchedAt: res.fetchedAt, data: ids.flatMap((id) => {
    const p = res.data.result?.[id];
    if (!p?.title) return [];
    // Journals date an issue ahead of time, so an article already online can carry a future date.
    const issue = p.sortpubdate.slice(0, 10).replace(/\//g, "-"), online = Date.parse(`${p.epubdate ?? ""} UTC`);
    const date = issue <= new Date().toISOString().slice(0, 10) || Number.isNaN(online) ? issue : new Date(online).toISOString().slice(0, 10);
    const kind = (p.pubtype ?? []).find((t) => /Review|Meta|Trial/.test(t));
    return [{ id, title: stripHtml(p.title).replace(/\.$/, ""), authors: nameList((p.authors ?? []).map((a) => a.name)), date, url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`, abstract: kind ? `Study type: ${kind.toLowerCase()}.` : "", venue: p.fulljournalname, status: "Journal article" as const }];
  }) };
});
