import "server-only";
import { cache } from "react";
import { getJson, type Fetched } from "./http";
import { parseCurrentEvents, type CurrentEvent } from "./current-events";
import type { ImageInfo } from "./snapshot";
import { countriesIn } from "./classify";
import { readableCaption } from "./text";
import { segmentsText, toSegments } from "./wikitext";

const API = "https://en.wikipedia.org/w/api.php?";
const query = (params: Record<string, string>) => API + new URLSearchParams({ action: "query", format: "json", formatversion: "2", redirects: "1", ...params });

interface Page {
  title: string; missing?: boolean; extract?: string; pageimage?: string; lastrevid?: number; description?: string;
  revisions?: { slots: { main: { content: string } } }[];
  imageinfo?: { thumburl?: string; url: string; thumbwidth?: number; thumbheight?: number; width: number; height: number; descriptionurl: string; extmetadata?: Record<string, { value: string }> }[];
}
interface QueryResponse { query?: { pages: Page[] } }

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const isoDay = (offset: number) => new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
export const portalTitle = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `Portal:Current events/${y} ${MONTHS[m! - 1]} ${d}`; };
export const portalUrl = (iso: string) => `https://en.wikipedia.org/wiki/${portalTitle(iso).replace(/ /g, "_")}`;

async function fetchDays(days: string[], revalidate: number): Promise<Fetched<CurrentEvent[]>> {
  const titles = new Map(days.map((d) => [portalTitle(d), d]));
  const res = await getJson<QueryResponse>(query({ titles: [...titles.keys()].join("|"), prop: "revisions", rvprop: "content", rvslots: "main" }), { revalidate, retries: 4, timeoutMs: 20_000 });
  if (!res.ok) return res;
  const events = (res.data.query?.pages ?? []).flatMap((p) => {
    const date = titles.get(p.title);
    const content = p.revisions?.[0]?.slots.main.content;
    return date && content ? parseCurrentEvents(content, date) : [];
  });
  return { ok: true, data: events.sort((a, b) => b.date.localeCompare(a.date)), fetchedAt: res.fetchedAt };
}

export const WINDOW_DAYS = 28;

const DAY = 86_400_000;
/** Seven fixed days per block, so the address of each request stays the same from one day to the next and its copy can be reused. */
export function weekBlocks(now: number, windowDays: number): { days: string[]; age: number }[] {
  const today = Math.floor(now / DAY);
  const first = Math.floor((today - windowDays + 1) / 7), last = Math.floor(today / 7);
  return Array.from({ length: last - first + 1 }, (_, i) => {
    const block = last - i;
    return { days: Array.from({ length: 7 }, (_, d) => new Date((block * 7 + d) * DAY).toISOString().slice(0, 10)), age: Math.max(0, today - (block * 7 + 6)) };
  });
}

/** Four weeks of cited entries. Recent days are checked often because volunteers keep editing them. */
export const getRecentEvents = cache(async (): Promise<Fetched<CurrentEvent[]> & { incomplete?: string }> => {
  const from = isoDay(WINDOW_DAYS - 1), today = isoDay(0);
  const blocks = await Promise.all(weekBlocks(Date.now(), WINDOW_DAYS).map(({ days, age }) => fetchDays(days, age <= 2 ? 900 : age <= 7 ? 21_600 : 86_400)));
  const good = blocks.filter((b) => b.ok), bad = blocks.find((b) => !b.ok);
  if (!good.length) return blocks[0]!;
  return { ok: true, data: good.flatMap((b) => b.data).filter((e) => e.date >= from && e.date <= today).sort((a, b) => b.date.localeCompare(a.date)), fetchedAt: good[0]!.fetchedAt, incomplete: bad && !bad.ok ? bad.reason : undefined };
});

export const getEventsOn = cache((date: string) => fetchDays([date], date >= isoDay(3) ? 900 : 604_800));

export interface LiveArticle { title: string; description?: string; intro: string; revision?: number; image?: ImageInfo; url: string }

export const articleUrl = (title: string) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;

const plain = (html?: string) => (html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();

function toImage(page: Page | undefined): ImageInfo | undefined {
  const info = page?.imageinfo?.[0];
  const license = plain(info?.extmetadata?.LicenseShortName?.value);
  // Without a stated free license the image is not used at all.
  if (!info || !license || info.extmetadata?.NonFree?.value === "true") return undefined;
  return {
    src: (info.thumburl ?? info.url).split("?")[0]!, width: info.thumbwidth ?? info.width, height: info.thumbheight ?? info.height,
    artist: plain(info.extmetadata?.Artist?.value).slice(0, 120) || "Unknown author", license, licenseUrl: info.extmetadata?.LicenseUrl?.value,
    page: info.descriptionurl, caption: readableCaption(plain(info.extmetadata?.ImageDescription?.value)), date: plain(info.extmetadata?.DateTimeOriginal?.value).slice(0, 40) || undefined,
  };
}

/** Introductions and licensed lead images for up to 20 articles, in two requests. */
export const getArticles = cache(async (key: string): Promise<Map<string, LiveArticle>> => {
  const titles = key.split("|").slice(0, 20);
  const out = new Map<string, LiveArticle>();
  const res = await getJson<QueryResponse & { query?: { redirects?: { from: string; to: string }[] } }>(
    query({ titles: titles.join("|"), prop: "extracts|pageimages|info|description", exintro: "1", explaintext: "1", exlimit: "20", piprop: "name", pilimit: "20" }), { revalidate: 21_600, retries: 4 });
  if (!res.ok) return out;
  const pages = res.data.query?.pages ?? [];
  const files = pages.flatMap((p) => (p.pageimage ? [p.pageimage] : []));
  const images = new Map<string, ImageInfo>();
  if (files.length) {
    const img = await getJson<QueryResponse>(query({ titles: files.map((f) => `File:${f}`).join("|"), prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "960", iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|ImageDescription|DateTimeOriginal|NonFree" }), { revalidate: 86_400, retries: 4 });
    if (img.ok) for (const p of img.data.query?.pages ?? []) { const info = toImage(p); if (info) images.set(p.title.replace(/^File:/, "").replace(/ /g, "_"), info); }
  }
  const redirects = new Map((res.data.query?.redirects ?? []).map((r) => [r.to, r.from]));
  for (const p of pages) {
    if (p.missing || !p.extract) continue;
    const live: LiveArticle = { title: p.title, description: p.description, intro: p.extract.replace(/\s*\(\s*(?:[;,]\s*)*\)/g, ""), revision: p.lastrevid, url: articleUrl(p.title), image: p.pageimage ? images.get(p.pageimage) : undefined };
    out.set(p.title, live);
    const from = redirects.get(p.title);
    if (from) out.set(from, live);
  }
  return out;
});

export interface UpcomingElection { date: string; sort: string; country: string; iso3?: string; contests: string; url?: string }

/** Reads "National electoral calendar" articles. Dates given only as a month stay that way. */
export function parseElectionCalendar(wikitext: string, year: number): UpcomingElection[] {
  const out: UpcomingElection[] = [];
  let month = "";
  let parent = "";
  for (const line of wikitext.split("\n")) {
    const h = line.match(/^==\s*([^=]+?)\s*==/);
    if (h) { month = h[1]!; parent = ""; continue; }
    const m = MONTHS.indexOf(month) + 1;
    const b = line.match(/^(\*+)\s*(.*)$/);
    if (!b || !m) continue;
    const dated = b[2]!.match(/^(\d{1,2}(?:\s*[–-]\s*\d{1,2})?)?\s*([A-Z][a-z]+)\s*:\s*(.*)$/);
    if (dated && MONTHS.includes(dated[2]!)) parent = dated[1] ?? "";
    const rest = dated ? dated[3]! : b[2]!;
    if (!rest.trim()) continue;
    const segments = toSegments(rest);
    const [first, ...others] = segments.filter((s) => s.article);
    if (!first || !others.length) continue;
    const text = segmentsText(segments);
    const country = first.text.trim();
    const day = parent.match(/^\d+/)?.[0];
    out.push({
      date: `${parent ? `${parent} ` : ""}${month} ${year}`, sort: `${year}-${String(m).padStart(2, "0")}-${day ? day.padStart(2, "0") : "32"}`,
      country, iso3: countriesIn(country)[0], contests: text.slice(text.indexOf(country) + country.length).replace(/^[,\s]+/, ""), url: articleUrl(others[0]!.article!),
    });
  }
  return out.sort((a, b) => a.sort.localeCompare(b.sort));
}

export const getElectionCalendar = cache(async (): Promise<Fetched<UpcomingElection[]>> => {
  const today = isoDay(0);
  const year = Number(today.slice(0, 4));
  const years = [year, year + 1];
  const res = await getJson<QueryResponse>(query({ titles: years.map((y) => `${y} national electoral calendar`).join("|"), prop: "revisions", rvprop: "content", rvslots: "main" }), { revalidate: 43_200, retries: 4 });
  if (!res.ok) return res;
  const all = (res.data.query?.pages ?? []).flatMap((p) => parseElectionCalendar(p.revisions?.[0]?.slots.main.content ?? "", Number(p.title.slice(0, 4))));
  return { ok: true, fetchedAt: res.fetchedAt, data: all.filter((e) => e.sort >= today).sort((a, b) => a.sort.localeCompare(b.sort)) };
});
