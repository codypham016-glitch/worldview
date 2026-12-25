import { expect, it } from "vitest";
import { compareCoverage } from "@/lib/compare";
import type { Article } from "@/lib/feeds";
import { supportOf } from "@/lib/support";

const report = (publisher: string, title: string, over: Partial<Article> = {}) => ({ id: publisher + title, publisherId: publisher, publisher, title, summary: "", category: "Original reporting", published: "2026-12-24T10:00:00.000Z", ...over }) as Article;
const support = (...articles: Article[]) => supportOf(articles, compareCoverage({ articles }));

it("says how many separate reports stand behind a story", () => {
  expect(support(report("a", "River floods town")).title).toBe("One publisher so far");
  expect(support(report("a", "River floods town"), report("b", "Homes under water")).title).toBe("2 separate reports");
});
it("never counts one agency's text as separate confirmation", () => {
  const s = support(report("a", "River floods town", { author: "AP" }), report("b", "Homes under water", { author: "The Associated Press" }));
  expect(s.title).toBe("2 publishers, one source");
  expect(s.note).toContain("Shared by a, b");
  const mixed = support(report("a", "River floods town", { author: "AP" }), report("b", "Homes under water", { author: "AP" }), report("c", "Rain expected"));
  expect(mixed.title).toBe("2 separate reports");
  expect(mixed.note).toContain("a, b share text and count once");
});
it("marks what rests on an official body's word", () => {
  const official = { category: "Official statement" } as const;
  expect(support(report("nasa", "Crew lands", official)).title).toBe("Official statement only");
  expect(support(report("nasa", "Crew lands", official), report("b", "Astronauts return")).note).toContain("One is an official statement");
});
it("never says a report is verified or true", () => {
  for (const s of [support(report("a", "x")), support(report("a", "River floods town"), report("b", "Homes under water"))]) expect(s.note).toContain("has not checked");
});
