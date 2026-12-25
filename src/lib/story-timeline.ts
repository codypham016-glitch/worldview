import { publishers } from "@/content/sources";
import type { StoryCluster } from "./cluster";
import { countIn, type Measure } from "./compare";
import type { CurrentEvent } from "./current-events";
import type { Article } from "./feeds";
import type { Change } from "./record";
import { isSpecific } from "./cluster";
import { tokens } from "./text";

/** One dated line of a story. `at` is a day when the source gives only a day, and otherwise the moment the publisher gave. */
export interface Moment {
  key: string; at: string;
  kind: "first" | "report" | "figure" | "change" | "correction" | "entry";
  /** The publisher's own headline, or the cited entry's own words. */
  title: string; href: string; by: string;
  /** Said of a figure that no earlier report on this page had given. */
  figure?: string;
  change?: { from: string; to: string };
}

const MEASURES: Measure[] = ["killed", "injured"];

/** How much of the shorter headline the other one repeats. */
function overlap(a: Set<string>, b: Set<string>): number {
  let n = 0;
  for (const w of a) if (b.has(w)) n++;
  return n / Math.max(1, Math.min(a.size, b.size));
}

const sayFigure = (value: number, measure: Measure, was: number | undefined) =>
  was === undefined ? undefined : `${value.toLocaleString("en-US")} ${measure}. Earlier reports here said ${was.toLocaleString("en-US")}.`;

/**
 * The developments of a story, oldest first: the first report, each report whose headline adds something the earlier ones
 * did not say, each new figure, each change a publisher made to its own report, and the dated entries of the longer story.
 */
export function storyTimeline(c: StoryCluster, changes: Change[] = [], entries: CurrentEvent[] = []): Moment[] {
  const out: Moment[] = [], said: Set<string>[] = [], latest = new Map<Measure, number>(), given = new Map<Measure, Set<number>>();
  const reports = c.articles.filter((a) => a.category !== "Opinion").sort((a, b) => a.published.localeCompare(b.published));
  reports.forEach((a: Article, i) => {
    let figure: string | undefined;
    for (const m of MEASURES) {
      const value = countIn(a, m)?.value;
      if (value === undefined) continue;
      const known = given.get(m) ?? new Set<number>();
      if (!known.has(value)) figure ??= sayFigure(value, m, latest.get(m));
      given.set(m, known.add(value));
      latest.set(m, value);
    }
    const words = new Set(tokens(a.title));
    const adds = isSpecific(a.title) && said.every((s) => overlap(words, s) < 0.7);
    if (i > 0 && !figure && !adds) return;
    said.push(words);
    out.push({ key: a.id, at: a.published, kind: i === 0 ? "first" : figure ? "figure" : "report", title: a.title, href: a.url, by: a.publisher, figure });
  });
  const ids = new Set(c.articles.map((a) => a.id));
  for (const x of changes) if (ids.has(x.articleId)) out.push({
    key: `${x.articleId}${x.kind}${x.at}${x.to}`, at: x.at, kind: x.kind === "correction" ? "correction" : "change", title: x.headline, href: x.url,
    by: publishers.find((p) => p.id === x.publisherId)?.name ?? "The publisher", change: { from: x.from, to: x.to },
  });
  for (const e of entries) out.push({ key: e.id, at: e.date, kind: "entry", title: e.text, href: `/event/${e.date}/${e.id}`, by: e.sources.map((s) => s.publisher).slice(0, 2).join(" and ") });
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

/** How long after the first report another one came, in words. Nothing is said about gaps too small to mean anything. */
export function after(first: string, later: string): string | undefined {
  const minutes = Math.round((Date.parse(later) - Date.parse(first)) / 60_000);
  if (minutes < 5) return undefined;
  if (minutes < 60) return `${minutes} min later`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours} hr later` : `${Math.round(hours / 24)} days later`;
}
