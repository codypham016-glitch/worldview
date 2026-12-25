import { describe, expect, it } from "vitest";
import { briefingOf, isOpen, showsWeight, wholeSentences } from "@/lib/briefing";
import type { CardData } from "@/lib/card";
import type { StoryCluster } from "@/lib/cluster";
import type { CurrentEvent } from "@/lib/current-events";
import { papers } from "@/content/library";
import { chartFor, conditionIn, papersFor, STUDIED } from "@/lib/evidence";
import type { Article } from "@/lib/feeds";
import { mergeBriefing, sinceLast } from "@/lib/my-briefing";
import type { Change } from "@/lib/record";
import { after, storyTimeline } from "@/lib/story-timeline";

const report = (publisher: string, title: string, summary = "", more: Partial<Article> = {}) => ({ id: publisher + title, url: `https://${publisher}.org/${title.length}`, publisherId: publisher, publisher, title, summary, category: "Original reporting", published: "2026-12-24T10:00:00.000Z", countries: [], hubs: [], subtopics: [], ...more }) as unknown as Article;
/** Articles are given newest first, as groups are. */
const cluster = (...articles: Article[]) => ({ id: "c", lead: articles[0]!, articles }) as StoryCluster;

describe("briefing", () => {
  it("keeps whole sentences and drops a piece the feed cut off", () => {
    expect(wholeSentences("U.S. officials met on Thursday. Rep. Lee spoke. Talks will…")).toEqual(["U.S. officials met on Thursday.", "Rep. Lee spoke."]);
    expect(wholeSentences("Only a cut piece of…")).toEqual(["Only a cut piece of…"]);
    expect(wholeSentences("")).toEqual([]);
  });
  it("shows only text that a publisher wrote", () => {
    const articles = [
      report("a", "Blast hits funeral", "A bomb went off at a funeral on Thursday."),
      report("b", "Funeral bombed", "Police sealed the road. It was the deadliest attack in the province since 2014. It is unclear who was behind it."),
      report("c", "Mourners killed at burial", "Hospitals called for blood donors."),
    ];
    const b = briefingOf(cluster(...articles));
    expect(b.overview).toEqual({ text: "A bomb went off at a funeral on Thursday.", article: articles[0] });
    expect(b.happened.map((p) => p.text)).toEqual(["Police sealed the road.", "Hospitals called for blood donors."]);
    expect(b.matters.map((p) => p.text)).toEqual(["It was the deadliest attack in the province since 2014."]);
    expect(b.open.map((p) => p.text)).toEqual(["It is unclear who was behind it."]);
    for (const p of [...b.happened, ...b.matters, ...b.open]) expect(p.article.summary).toContain(p.text);
  });
  it("reads one agency's text once and leaves empty parts empty", () => {
    const text = "Officials said the river rose overnight and flooded homes across three northern provinces on Tuesday.";
    expect(briefingOf(cluster(report("a", "River floods homes", text), report("b", "River floods homes", text)))).toMatchObject({ happened: [], matters: [], open: [] });
    expect(briefingOf(cluster(report("a", "River floods homes")))).toEqual({ happened: [], matters: [], open: [] });
  });
  it("does not take opinion for the overview", () => {
    expect(briefingOf(cluster(report("a", "Why I disagree", "I think so.", { category: "Opinion" }), report("b", "Vote held", "A vote was held."))).overview?.article.publisherId).toBe("b");
  });
  it("knows open questions from ordinary wording", () => {
    for (const t of ["It is unclear who fired first.", "He would decide in the coming weeks whether to act.", "Moscow denied involvement.", "Trump says US will 'figure out' in next few weeks whether to take military action", "Each accused the other of violations."]) expect(isOpen(t), t).toBe(true);
    for (const t of ["A judge denied the motion.", "Mistletoe claims world record for largest genome", "He was denied entry.", "The new study was published in Nature."]) expect(isOpen(t), t).toBe(false);
  });
  it("knows a statement of scale", () => {
    for (const t of ["It acknowledged the limits for the first time.", "One of the deadliest attacks in the country in recent years.", "The first strike in 30 years."]) expect(showsWeight(t), t).toBe(true);
    for (const t of ["The first bus left at noon.", "She came first in the race."]) expect(showsWeight(t), t).toBe(false);
  });
});

describe("story timeline", () => {
  const at = (h: number) => ({ published: `2026-12-24T${String(h).padStart(2, "0")}:00:00.000Z` });
  it("starts with the first report and keeps only what adds something", () => {
    const points = storyTimeline(cluster(
      report("d", "Rescuers reach trapped miners in Bolivia", "", at(12)), report("c", "Why was the mine open?", "", at(11)),
      report("b", "Flood traps 34 Bolivian miners underground", "", at(9)), report("a", "Flood traps Bolivian miners underground", "", at(8))));
    expect(points.map((p) => [p.by, p.kind])).toEqual([["a", "first"], ["d", "report"]]);
  });
  it("says when a figure is new and what was given before", () => {
    const points = storyTimeline(cluster(report("c", "Bombing kills 27", "", at(12)), report("b", "Funeral bombing kills 27", "", at(11)), report("a", "Bombing at funeral kills 19", "", at(8))));
    expect(points.map((p) => [p.by, p.kind, p.figure])).toEqual([["a", "first", undefined], ["b", "figure", "27 killed. Earlier reports here said 19."]]);
  });
  it("adds corrections and dated entries in order, and only for this story", () => {
    const a = report("a", "Vote held", "", at(8));
    const change = (articleId: string): Change => ({ articleId, url: "https://a.org", publisherId: "zzz", at: "2026-12-24T09:00:00.000Z", published: a.published, kind: "correction", from: "Vote lost", to: "Vote held", headline: "Vote held" });
    const entry = { id: "e", date: "2026-12-20", text: "A vote is called.", sources: [{ url: "https://x.org", publisher: "X" }] } as CurrentEvent;
    expect(storyTimeline(cluster(a), [change(a.id), change("other")], [entry]).map((p) => p.kind)).toEqual(["entry", "first", "correction"]);
  });
  it("puts gaps in words", () => {
    const t = "2026-12-24T10:00:00Z";
    expect([after(t, "2026-12-24T10:03:00Z"), after(t, "2026-12-24T10:40:00Z"), after(t, "2026-12-24T13:10:00Z"), after(t, "2026-12-27T10:00:00Z")]).toEqual([undefined, "40 min later", "3 hr later", "3 days later"]);
  });
});

describe("related evidence", () => {
  it("draws a chart only when the headline names both a measure and a country", () => {
    expect(chartFor("Japan inflation rises to 3 percent", ["JPN"])).toMatchObject({ indicator: { slug: "inflation" }, isos: ["JPN", "WLD"] });
    expect(chartFor("US and China agree to extend trade truce", ["USA", "CHN"])).toMatchObject({ indicator: { slug: "trade" }, isos: ["USA", "CHN"] });
    expect(chartFor("Inflation rises", [])).toBeUndefined();
    expect(chartFor("Japan elects a new leader", ["JPN"])).toBeUndefined();
  });
  it("offers a study only for a headline on its own question", () => {
    const slugs = (t: string) => papersFor(t).map((p) => p.slug);
    expect(slugs("Russia and Ukraine accuse each other of violating ceasefire")).toEqual(["rationalist-war-1995"]);
    expect(slugs("US and China agree to extend trade truce")).toEqual(["china-syndrome-2013"]);
    for (const t of ["Trump says he will approve crackdown on Chinese access to advanced AI chips", "Fire at a hotel in Rome", "Holiday travel faces major chaos. And, temporary ceasefire begins"]) expect(slugs(t), t).toEqual([]);
  });
  it("points only to studies the library holds", () => {
    for (const s of STUDIED.flatMap(([, x]) => x)) expect(papers.some((p) => p.slug === s), s).toBe(true);
  });
  it("names a condition the way medical reviews do", () => {
    expect(conditionIn("Bird flu found in Dutch cattle")).toBe("avian influenza");
    expect(conditionIn("Measles cases rise in Texas")).toBe("measles");
    expect(conditionIn("Economy catches a cold")).toBeUndefined();
  });
});

describe("personal briefing", () => {
  const card = (key: string, date: string, sources = 1) => ({ key, date, sources: Array.from({ length: sources }, (_, i) => `s${i}`) }) as CardData;
  const a = { key: "a", title: "Ukraine" }, b = { key: "b", title: "Politics" };
  it("lists a shared story once, first, with every reason", () => {
    const items = mergeBriefing([{ item: a, cards: [card("1", "2026-12-24T10:00:00Z"), card("2", "2026-12-24T09:00:00Z", 3)] }, { item: b, cards: [card("1", "2026-12-24T10:00:00Z")] }]);
    expect(items.map((x) => [x.card.key, x.because])).toEqual([["1", ["Ukraine", "Politics"]], ["2", ["Ukraine"]]]);
  });
  it("calls nothing new on a first visit, and does not guess about a bare date", () => {
    const items = mergeBriefing([{ item: a, cards: [card("1", "2026-12-24T10:00:00Z"), card("2", "2026-12-24"), card("3", "2026-12-23T10:00:00Z")] }]);
    expect(sinceLast(items, undefined).fresh).toEqual([]);
    expect(sinceLast(items, "2026-12-24T08:00:00Z").fresh.map((x) => x.card.key)).toEqual(["1"]);
  });
});
