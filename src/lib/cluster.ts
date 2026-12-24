import type { Article } from "./feeds";
import { tokens } from "./text";

export interface StoryCluster {
  /** Id of the earliest report, which stays the same while later reports join. */
  id: string;
  lead: Article;
  /** Newest first. */
  articles: Article[];
  publishers: string[];
  first: string;
  latest: string;
}

const WINDOW_MS = 60 * 3_600_000;

/** A headline that names the event, rather than asking about it, collecting live updates or introducing a video. */
export const isSpecific = (title: string) => !/\?|^(why|how|what|who|when|where|watch|video|listen|live|in pictures|analysis|explainer|opinion)\b|\b(live updates?|as it happened|liveblog|what we know|what to know|explained)\b|[–-] live$/i.test(title);

/**
 * Groups reports of the same event. Headlines are compared by the rarity of the
 * words they share, so "says" counts for nothing and "Gopalganj" for a lot.
 * A report joins a group only if it is close to the group as a whole, which
 * stops chains of loosely related stories from merging.
 */
export function clusterArticles(articles: Article[], threshold = 0.34): StoryCluster[] {
  const unique = [...new Map(articles.map((a) => [a.id, a])).values()].sort((a, b) => a.published.localeCompare(b.published));
  const docs = unique.map((a) => {
    const tf = new Map<string, number>();
    for (const t of tokens(a.title)) tf.set(t, (tf.get(t) ?? 0) + 2);
    for (const t of tokens(a.summary)) tf.set(t, (tf.get(t) ?? 0) + 0.7);
    return tf;
  });
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const n = Math.max(docs.length, 50);
  const vectors = docs.map((d) => {
    const v = new Map<string, number>();
    let norm = 0;
    for (const [t, f] of d) { const w = (1 + Math.log(f)) * Math.log(1 + n / df.get(t)!); if (w > 0) { v.set(t, w); norm += w * w; } }
    norm = Math.sqrt(norm) || 1;
    for (const [t, w] of v) v.set(t, w / norm);
    return v;
  });

  interface Group { members: number[]; sum: Map<string, number>; latest: number }
  const groups: Group[] = [];
  vectors.forEach((v, i) => {
    const time = Date.parse(unique[i]!.published);
    let best: Group | undefined;
    let bestScore = threshold;
    for (const g of groups) {
      if (time - g.latest > WINDOW_MS) continue;
      let dot = 0, shared = 0, norm = 0;
      for (const w of g.sum.values()) norm += w * w;
      for (const [t, w] of v) { const s = g.sum.get(t); if (s) { dot += w * s; if (df.get(t)! <= Math.max(12, n * 0.03)) shared++; } }
      const score = dot / Math.sqrt(norm);
      if (shared >= 2 && score > bestScore) { best = g; bestScore = score; }
    }
    if (!best) { groups.push({ members: [i], sum: new Map(v), latest: time }); return; }
    best.members.push(i);
    best.latest = Math.max(best.latest, time);
    for (const [t, w] of v) best.sum.set(t, (best.sum.get(t) ?? 0) + w);
  });

  return groups.map(({ members }) => {
    const items = members.map((m) => unique[m]!);
    const newest = [...items].sort((a, b) => b.published.localeCompare(a.published));
    const reporting = newest.filter((a) => a.category === "Original reporting" && a.summary.length > 40);
    return {
      id: items[0]!.id, lead: reporting.find((a) => isSpecific(a.title)) ?? reporting[0] ?? newest[0]!, articles: newest, publishers: [...new Set(newest.map((a) => a.publisher))],
      first: items[0]!.published, latest: newest[0]!.published,
    };
  }).sort((a, b) => b.latest.localeCompare(a.latest));
}

/** Prominence: more independent publishers and more recent reporting rank higher. Opinion never leads. */
export const prominence = (c: StoryCluster, now = Date.now()) =>
  (c.lead.category === "Opinion" ? 0.2 : 1) * (1 + 1.4 * Math.log2(c.publishers.length)) * Math.exp(-(now - Date.parse(c.latest)) / 3_600_000 / 22);

export const rankClusters = (clusters: StoryCluster[], now = Date.now()): StoryCluster[] =>
  [...clusters].sort((a, b) => prominence(b, now) - prominence(a, now));
