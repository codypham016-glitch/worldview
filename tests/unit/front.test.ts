import { expect, it } from "vitest";
import type { StoryCluster } from "@/lib/cluster";
import { eachOnce, headlineOf } from "@/lib/front";

const group = (id: string, title: string, published: string, country = "PAK") => {
  const a = { id, title, summary: "", url: `https://${id}.org`, publisherId: id, publisher: id, category: "Original reporting", published, hubs: [], subtopics: [], countries: [country] };
  return { id, lead: a, articles: [a], publishers: [id], latest: published, first: published } as unknown as StoryCluster;
};
const early = group("a", "Suicide bomber kills 19 people at funeral in northwestern Pakistan", "2026-12-24T06:00:00Z");
const late = group("b", "Suicide bomber kills 27 at a funeral in Pakistan", "2026-12-24T12:00:00Z");

it("tells an event once, with the newest figure and the earlier one named", () => {
  const [only, ...rest] = eachOnce([early, late]);
  expect(rest).toEqual([]);
  const { article, note } = headlineOf(only!.story, only!.also);
  expect(article.title).toContain("27");
  expect(note).toBe("Earlier reports said 19");
});

it("keeps different events in one country apart, and adds no note when figures agree", () => {
  const other = group("c", "Pakistan approves new budget for schools", "2026-12-24T07:00:00Z");
  expect(eachOnce([early, other])).toHaveLength(2);
  expect(headlineOf(late).note).toBeUndefined();
});
