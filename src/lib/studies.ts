import { cache } from "react";
import type { PaperSource } from "./cite";
import { getJson, type Fetched } from "./http";
import { stripHtml } from "./text";

/**
 * Research papers related to a story or a search, from OpenAlex (https://openalex.org), a free index of scholarly works.
 * Asked once a day for each query, and quiet when it fails: a page simply shows no studies.
 */

export interface Study {
  id: string; title: string; authors: string[]; year?: number; venue?: string;
  /** The paper's page: its DOI link when it has one. */
  url: string; doi?: string;
  /** A free copy, when OpenAlex knows one. */
  openAccess?: string;
  cited: number; volume?: string; issue?: string; pages?: string;
}

interface OpenAlexWork {
  id?: string; doi?: string | null; display_name?: string | null; title?: string | null; publication_year?: number | null; cited_by_count?: number | null;
  authorships?: { author?: { display_name?: string | null } | null }[] | null;
  primary_location?: { landing_page_url?: string | null; source?: { display_name?: string | null } | null } | null;
  open_access?: { is_oa?: boolean | null; oa_url?: string | null } | null;
  biblio?: { volume?: string | null; issue?: string | null; first_page?: string | null; last_page?: string | null } | null;
}

const API = "https://api.openalex.org/works";
const FIELDS = "id,doi,display_name,publication_year,cited_by_count,authorships,primary_location,open_access,biblio";
const https = (url?: string | null) => (url && /^https?:\/\//.test(url) ? url.replace(/^http:/, "https:") : undefined);

/** Words that say what happened in a headline but not what it is about, and so make poor research searches. */
const NEWS_WORDS = new Set(("a an the of in on at to by for from with and or but as is are was were be been has have had it its this that these those " +
  "after before over under into amid against about new says said say tells told warns warned urges calls call claims claim reports report reported " +
  "kill kills killed die dies died dead death deaths injured hit hits strikes strike struck amid will would could may might can than more most least least " +
  "first last latest live update updates week weeks day days year years today yesterday tomorrow monday tuesday wednesday thursday friday saturday sunday " +
  "he she they his her their them we our you your who what why how when where which not no yes up down out off just still also only least").split(" "));

/** The words of a headline worth searching research for, in their order: places, subjects and things, not verbs of news. */
export function researchQuery(title: string, max = 6): string {
  const words = title.replace(/[’']s\b/g, "").replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter(Boolean);
  const kept: string[] = [];
  for (const w of words) {
    const low = w.toLowerCase();
    if (NEWS_WORDS.has(low) || /^\d+$/.test(w) || low.length < 3 || kept.some((k) => k.toLowerCase() === low)) continue;
    kept.push(w);
    if (kept.length === max) break;
  }
  return kept.join(" ");
}

export function parseWorks(data: unknown, limit = 5): Study[] {
  const results = (data as { results?: OpenAlexWork[] } | null)?.results;
  if (!Array.isArray(results)) return [];
  const out: Study[] = [];
  for (const w of results) {
    const title = stripHtml(w.display_name ?? w.title ?? "");
    const doi = https(w.doi)?.replace(/^https:\/\/(dx\.)?doi\.org\//i, "");
    const url = doi ? `https://doi.org/${doi}` : https(w.primary_location?.landing_page_url);
    if (!title || !url || out.some((s) => s.title.toLowerCase() === title.toLowerCase())) continue;
    const b = w.biblio ?? {};
    const pages = b.first_page ? (b.last_page && b.last_page !== b.first_page ? `${b.first_page}-${b.last_page}` : b.first_page) : undefined;
    const oa = w.open_access?.is_oa ? https(w.open_access.oa_url) : undefined;
    out.push({
      id: w.id ?? url, title, url, doi, year: w.publication_year ?? undefined, cited: w.cited_by_count ?? 0,
      authors: (w.authorships ?? []).map((a) => a.author?.display_name?.trim() ?? "").filter(Boolean),
      venue: w.primary_location?.source?.display_name?.trim() || undefined,
      openAccess: oa && oa !== url ? oa : undefined,
      volume: b.volume ?? undefined, issue: b.issue ?? undefined, pages,
    });
    if (out.length === limit) break;
  }
  return out;
}

/** The address asked of OpenAlex: journal articles and reviews with a DOI, never retracted ones, only the fields shown. */
export function studiesUrl(query: string, perPage = 10): string {
  const params = new URLSearchParams({ search: query, filter: "type:article|review,is_retracted:false,has_doi:true", select: FIELDS, per_page: String(perPage) });
  return `${API}?${params}`;
}

/** Up to five studies for a query. An empty query, a failed request or no match all give an empty list. */
export const findStudies = cache(async (query: string, limit = 5): Promise<Fetched<Study[]>> => {
  const q = query.trim().slice(0, 120);
  if (q.length < 3) return { ok: true, data: [], fetchedAt: new Date().toISOString() };
  const res = await getJson<unknown>(studiesUrl(q), { revalidate: 86_400, timeoutMs: 5000 });
  return res.ok ? { ok: true, data: parseWorks(res.data, limit), fetchedAt: res.fetchedAt } : res;
});

/** What a citation needs from a study. */
export const studySource = (s: Study): PaperSource => ({ kind: "paper", title: s.title, authors: s.authors, venue: s.venue, year: s.year, volume: s.volume, issue: s.issue, pages: s.pages, doi: s.doi, url: s.url });
