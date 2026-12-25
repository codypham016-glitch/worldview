import { expect, it } from "vitest";
import type { StoryCluster } from "@/lib/cluster";
import { eachOnce, headlineOf } from "@/lib/front";

const group = (id: string, title: string, published: string, ...countries: string[]) => {
  if (!countries.length) countries = ["PAK"];
  const a = { id, title, summary: "", url: `https://${id}.org`, publisherId: id, publisher: id, category: "Original reporting", published, hubs: [], subtopics: [], countries: countries[0] === "none" ? [] : countries };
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

it("joins a report that names only a city, when the headlines agree closely", () => {
  const city = group("d", "Suicide bomber kills 21 people at funeral in Quetta", "2026-12-24T09:00:00Z", "none");
  expect(eachOnce([early, city])).toHaveLength(1);
  const loose = group("e", "Funeral held in Quetta for victims", "2026-12-24T09:00:00Z", "none");
  expect(eachOnce([early, loose])).toHaveLength(2);
});

it("joins reports whose first-named countries differ but overlap, and keeps unrelated places apart", () => {
  const both = group("f", "Suicide bomber kills 27 at a funeral near the Afghan border", "2026-12-24T12:00:00Z", "AFG", "PAK");
  expect(eachOnce([early, both])).toHaveLength(1);
  const elsewhere = group("g", "Suicide bomber kills 19 people at funeral in Somalia", "2026-12-24T07:00:00Z", "SOM");
  expect(eachOnce([early, elsewhere])).toHaveLength(2);
});
