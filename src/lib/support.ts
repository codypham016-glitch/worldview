import type { Comparison } from "./compare";
import type { Article } from "./feeds";
import { plural } from "./format";

/** Says in words how well a story is supported by the reports Worldview can see. It counts and never vouches: nothing here says a report is true. */
export function supportOf(articles: Pick<Article, "category">[], { publishers, independent, shared }: Pick<Comparison, "publishers" | "independent" | "shared">): { title: string; note: string } {
  const official = articles.filter((a) => a.category === "Official statement").length;
  if (articles.length > 0 && official === articles.length) return { title: publishers > 1 ? "Official statements only" : "Official statement only", note: "This is what the body says about its own work. No news publisher read here has reported it separately." };
  if (publishers < 2) return { title: "One publisher so far", note: "Treat it as preliminary until others report it separately. Worldview has not checked it." };
  if (independent < 2) return { title: `${publishers} publishers, one source`, note: `They carry the same text, so this counts as one report. Shared by ${shared.join(", ")}. Worldview has not checked it.` };
  const copies = independent < publishers ? ` ${plural(publishers, "publisher")} cover it, but ${shared.join(", ")} share text and count once.` : "";
  const body = official ? ` ${official === 1 ? "One is an official statement" : `${official} are official statements`}.` : "";
  return { title: `${independent} separate reports`, note: `${independent < publishers ? "Counted so that no two" : "No two of these"} credit the same agency or carry the same text.${body}${copies} Worldview has not checked them.` };
}
