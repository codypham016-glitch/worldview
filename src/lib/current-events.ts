import { publisherAlias } from "@/content/sources";
import { hashId } from "./text";
import { decodeEntities, expandTemplates, segmentsText, toSegments, type Segment } from "./wikitext";

export interface CitedSource {
  url: string;
  /** Publisher as credited in the entry, for example "AFP via Dawn". */
  publisher: string;
}

export interface Topic {
  /** Wikipedia article title, when the topic has one. */
  article?: string;
  label: string;
}

export interface CurrentEvent {
  id: string;
  /** ISO date of the portal page. */
  date: string;
  category: string;
  /** Broadest first. */
  topics: Topic[];
  segments: Segment[];
  text: string;
  sources: CitedSource[];
  /** Every Wikipedia article linked from the entry or its topics. */
  articles: string[];
}

const CITATION = /\[(https?:\/\/[^\s\]]+)\s*([^\]]*)\]/g;

function publisherName(label: string, url: string): string {
  const clean = decodeEntities(expandTemplates(label.replace(/\{\{\s*small\s*\|[^}]*\}\}/gi, "")))
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/'{2,}/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().replace(/^\(|\)$/g, "").trim();
  return clean ? clean.split(/(?<=\bvia)\s+/i).map(publisherAlias).join(" ") : new URL(url).hostname.replace(/^www\./, "");
}

export function parseCurrentEvents(wikitext: string, date: string): CurrentEvent[] {
  const events: CurrentEvent[] = [];
  let category = "Other";
  const stack: (Topic | undefined)[] = [];
  const lines = wikitext.replace(/<!--[\s\S]*?-->/g, "").split("\n");

  for (const raw of lines) {
    const heading = raw.match(/^\s*(?:;\s*|'{3})\s*([^'*]+?)\s*(?:'{3})?\s*$/);
    if (heading && !raw.includes("[[")) { category = heading[1]!.trim(); stack.length = 0; continue; }
    const bullet = raw.match(/^(\*+)\s*(.*)$/);
    if (!bullet) continue;
    const depth = bullet[1]!.length;
    const line = bullet[2]!;
    stack.length = depth - 1;

    const sources: CitedSource[] = [];
    const prose = line.replace(CITATION, (_, url: string, label: string) => {
      try { sources.push({ url, publisher: publisherName(label, url) }); } catch { /* malformed address: leave it out */ }
      return "";
    });

    if (sources.length === 0) {
      // A line without a citation introduces the entries beneath it. Uncited claims are never shown.
      const segments = toSegments(prose);
      const linked = segments.find((s) => s.article);
      const label = linked ? linked.text : segmentsText(segments);
      if (label) stack[depth - 1] = { label, article: linked?.article };
      continue;
    }

    const segments = toSegments(prose.trim());
    const text = segmentsText(segments);
    if (text.length < 20) continue;
    const topics = stack.filter((t): t is Topic => Boolean(t));
    const articles = [...new Set([...topics.flatMap((t) => (t.article ? [t.article] : [])), ...segments.flatMap((s) => (s.article ? [s.article] : []))])];
    events.push({ id: hashId(`${date}|${text}`), date, category, topics: [...topics], segments, text, sources, articles });
  }
  return events;
}

export interface DevelopingStory {
  slug: string;
  article: string;
  label: string;
  events: CurrentEvent[];
  category: string;
  /** Earliest and latest entries inside the window that was read. */
  first: string;
  latest: string;
  days: number;
  reports: number;
  publishers: { name: string; count: number; urls: string[] }[];
  parents: string[];
  /** Narrower stories filed under this one. */
  children: string[];
  /** An umbrella such as a regional crisis, which gathers separate events. It is offered as context and never as one story. */
  broad: boolean;
}

export const storySlug = (article: string) => article.replace(/ /g, "_");
export const slugToArticle = (slug: string) => slug.replace(/_/g, " ");

/** Lists and generic pages that organize the portal but are not stories. */
const NOT_A_STORY = /^(List of|Timeline of|Lists of|\d{4} in |Deaths in|Politics of|Economy of|Terrorism in|Crime in|Capital punishment|Elections in|COVID-19 pandemic$)/i;

export function groupPublishers(events: CurrentEvent[]) {
  const map = new Map<string, { name: string; count: number; urls: string[] }>();
  for (const s of events.flatMap((e) => e.sources)) {
    const name = s.publisher.replace(/^.*\bvia\s+/i, "").trim();
    const key = name.toLowerCase();
    const row = map.get(key) ?? { name, count: 0, urls: [] };
    row.count++;
    row.urls.push(s.url);
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Topics that keep returning become stories. Each keeps every entry filed under it. */
export function developingStories(events: CurrentEvent[], { minEvents = 2 } = {}): DevelopingStory[] {
  const byArticle = new Map<string, { label: string; events: CurrentEvent[]; parents: Set<string>; children: Map<string, number> }>();
  for (const event of events) {
    event.topics.forEach((topic, i) => {
      if (!topic.article || NOT_A_STORY.test(topic.article)) return;
      const row = byArticle.get(topic.article) ?? { label: topic.label, events: [], parents: new Set<string>(), children: new Map<string, number>() };
      row.events.push(event);
      for (const parent of event.topics.slice(0, i)) if (parent.article) row.parents.add(parent.article);
      const child = event.topics.slice(i + 1).find((t) => t.article && !NOT_A_STORY.test(t.article))?.article;
      if (child) row.children.set(child, (row.children.get(child) ?? 0) + 1);
      byArticle.set(topic.article, row);
    });
  }
  return [...byArticle.entries()]
    .filter(([, row]) => row.events.length >= minEvents)
    .map(([article, row]) => {
      const sorted = [...row.events].sort((a, b) => b.date.localeCompare(a.date));
      const counts = new Map<string, number>();
      for (const e of sorted) counts.set(e.category, (counts.get(e.category) ?? 0) + 1);
      return {
        slug: storySlug(article), article, label: article.replace(/ \([^)]*\)$/, ""), events: sorted,
        category: [...counts.entries()].sort((a, b) => b[1] - a[1])[0]![0],
        first: sorted.at(-1)!.date, latest: sorted[0]!.date, days: new Set(sorted.map((e) => e.date)).size,
        reports: new Set(sorted.flatMap((e) => e.sources.map((s) => s.url))).size,
        publishers: groupPublishers(sorted), parents: [...row.parents],
        children: [...row.children.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name), broad: row.children.size > 1,
      };
    })
    .sort((a, b) => b.latest.localeCompare(a.latest) || b.events.length - a.events.length);
}

/** A story without a new entry for this long is no longer presented as current. */
export const FRESH_DAYS = 5;

/**
 * Picks prominent stories without repeating the same news at two levels: once a story
 * is chosen, stories that contain it or sit inside it are skipped. Umbrellas give way to the stories inside them.
 */
export function leadingStories(stories: DevelopingStory[], today: string, limit: number): DevelopingStory[] {
  const age = (d: string) => (Date.parse(today) - Date.parse(d)) / 86_400_000;
  const score = (s: DevelopingStory) => {
    const recent = s.events.reduce((sum, e) => sum + Math.exp(-age(e.date) / 3) * (1 + 0.25 * (e.sources.length - 1)), 0);
    // Very broad umbrellas gather many loosely related entries, so damp their size.
    return Math.sqrt(recent) * (age(s.latest) <= 2 ? 1 : 0.5) * (s.parents.length ? 1.15 : 1);
  };
  const perCategory = new Map<string, number>();
  const chosen: DevelopingStory[] = [];
  for (const s of [...stories].filter((x) => !x.broad && x.days > 1 && age(x.latest) <= FRESH_DAYS).sort((a, b) => score(b) - score(a))) {
    if (chosen.length >= limit) break;
    if (chosen.some((c) => c.parents.includes(s.article) || s.parents.includes(c.article))) continue;
    const used = perCategory.get(s.category) ?? 0;
    if (used >= Math.ceil(limit / 2)) continue;
    perCategory.set(s.category, used + 1);
    chosen.push(s);
  }
  return chosen;
}
