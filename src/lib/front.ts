import type { StoryCluster } from "./cluster";
import { countIn, oneEach } from "./compare";
import type { Article } from "./feeds";
import { tokens } from "./text";

/** Two groups that tell of one event but were filed apart, as when publishers give different counts of the dead. */
export function sameEvent(a: Pick<StoryCluster, "lead">, b: Pick<StoryCluster, "lead">): boolean {
  if (!a.lead.countries[0] || a.lead.countries[0] !== b.lead.countries[0] || Math.abs(Date.parse(a.lead.published) - Date.parse(b.lead.published)) > 2 * 86_400_000) return false;
  const words = new Set(tokens(a.lead.title)), shared = new Set(tokens(b.lead.title).filter((w) => words.has(w)));
  return shared.size >= 3 && shared.size * 2 >= Math.min(words.size, new Set(tokens(b.lead.title)).size);
}

/** Each event once, in the order given. Groups left out are kept beside the one that stays, so their figures can be named. */
export function eachOnce(clusters: StoryCluster[]): { story: StoryCluster; also: StoryCluster[] }[] {
  const out: { story: StoryCluster; also: StoryCluster[] }[] = [];
  for (const c of clusters) { const home = out.find((x) => sameEvent(x.story, c)); if (home) home.also.push(c); else out.push({ story: c, also: [] }); }
  return out;
}

/** The report whose headline stands for a group: the lead, unless a later report gives a newer count of the dead. */
export function headlineOf(c: StoryCluster, also: StoryCluster[] = []): { article: Article; note?: string } {
  const counted = [c, ...also].flatMap((x) => oneEach(x)).flatMap((a) => { const n = countIn(a, "killed"); return n ? [{ a, n: n.value }] : []; }).sort((x, y) => y.a.published.localeCompare(x.a.published));
  const [latest] = counted;
  const others = latest ? [...new Set(counted.filter((x) => x.n !== latest.n).map((x) => x.n))] : [];
  if (!latest || !others.length) return { article: c.lead };
  const article = countIn({ title: c.lead.title, summary: "" }, "killed")?.value === latest.n ? c.lead : latest.a;
  const figures = others.sort((x, y) => x - y).map((n) => n.toLocaleString("en-US")).join(" or ");
  return { article, note: `Earlier reports said ${figures}` };
}
