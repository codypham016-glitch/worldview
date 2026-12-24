import { describe, expect, it } from "vitest";
import type { Article } from "@/lib/feeds";
import { compareCoverage, countIn, emphasisOf, independentGroups } from "@/lib/compare";
import { isSpecific } from "@/lib/cluster";
import { developingStories, leadingStories, type CurrentEvent } from "@/lib/current-events";
import { fitsNews, shortened } from "@/lib/text";
import { questionFor, timelines } from "@/content/timelines";

const report = (publisher: string, title: string, summary = "", author?: string) => ({ id: publisher + title, publisherId: publisher, publisher, title, summary, author, category: "Original reporting", published: "2026-12-24T10:00:00.000Z" }) as Article;
const killed = (title: string) => countIn({ title, summary: "" }, "killed")?.value;

describe("counts in headlines", () => {
  it("reads the toll however the headline puts it", () => {
    expect(killed("At least 19 people killed in suicide bombing at Pakistan funeral")).toBe(19);
    expect(killed("Suicide bomber kills 27 people, wounds about 20 at a funeral")).toBe(27);
    expect(countIn({ title: "Suicide bomber kills 27 people, wounds about 20 at a funeral", summary: "" }, "injured")).toEqual({ value: 20, text: "about 20" });
    expect(killed("Peru: Death toll rises to 61 in mudslide")).toBe(61);
    expect(killed("Three soldiers killed near the border")).toBe(3);
    expect(killed("Earthquake leaves 1,200 dead")).toBe(1200);
  });
  it("does not mistake ages, years, distances or other numbers for a toll", () => {
    for (const t of ["Man kills 3-year-old", "Fire kills 12-year-old boy", "Reporter killed 40 km from the front", "Attack recalls those killed in 2009", "26 miners rescued from flooded mine", "20 injured and one missing after crash", "Two killers sentenced", "Frost kills 40% of crops", "Inflation at 27 percent"]) expect(killed(t), t).toBeUndefined();
  });
});

describe("coverage comparison", () => {
  it("shows a figure only when publishers differ, and says who gave which", () => {
    const { differ } = compareCoverage({ articles: [report("a", "At least 19 killed in blast"), report("b", "Blast kills 27"), report("c", "At least 27 killed in funeral blast")] });
    expect(differ).toHaveLength(1);
    expect(differ[0]!.rows.map((r) => [r.count.value, r.articles.map((x) => x.publisherId)])).toEqual([[19, ["a"]], [27, ["b", "c"]]]);
    expect(compareCoverage({ articles: [report("a", "Blast kills 27"), report("b", "27 killed in blast")] }).differ).toEqual([]);
  });
  it("counts copies of one agency report once", () => {
    const same = "Officials said the river rose overnight and flooded homes across three northern provinces on Tuesday";
    expect(independentGroups([report("a", "Flood hits north", "", "The Associated Press"), report("b", "Homes under water", "", "AP"), report("c", "Rivers burst", "", "Ann Lee and agencies")])).toHaveLength(2);
    expect(independentGroups([report("a", "River floods homes", same), report("b", "River floods homes", `${same}.`)])).toHaveLength(1);
  });
  it("names what a headline leads with", () => {
    expect(emphasisOf("Is there any chance of an extension to the ceasefire?")).toBe("Asks a question");
    expect(emphasisOf("Russia and Ukraine accuse each other of violating ceasefire")).toBe("Leads with accusations");
    expect(emphasisOf("At least 27 killed in suicide bombing")).toBe("Leads with the toll");
    expect(emphasisOf("European leaders call for ceasefire extension")).toBe("Leads with a call to act");
    expect(emphasisOf("Truce largely holding, says Kyiv")).toBe("Leads with what someone said");
    expect(emphasisOf("Astronauts replace failed pump")).toBe("States what happened");
  });
});

it("prefers a headline that names the event", () => {
  expect(isSpecific("Dutch court orders Meta to halt sales of smart glasses")).toBe(true);
  for (const t of ["Why is Kyiv calling for more?", "Live: Storm hits coast", "Storm hits coast – as it happened"]) expect(isSpecific(t), t).toBe(false);
});

it("keeps umbrella topics from standing in for the events inside them", () => {
  const entry = (n: number, date: string, ...topics: string[]) => ({ id: `${n}`, date, category: "Armed conflicts and attacks", text: `Entry ${n}`, topics: topics.map((t) => ({ label: t, article: t })), segments: [], sources: [{ url: `https://a.org/${n}`, publisher: "A" }], articles: topics }) as CurrentEvent;
  const stories = developingStories([entry(1, "2026-12-23", "Regional crisis", "Strait dispute"), entry(2, "2026-12-22", "Regional crisis", "Strait dispute"), entry(3, "2026-12-23", "Regional crisis", "Border war"), entry(4, "2026-12-21", "Regional crisis", "Border war")]);
  expect(stories.find((s) => s.article === "Regional crisis")).toMatchObject({ broad: true, children: ["Strait dispute", "Border war"] });
  expect(leadingStories(stories, "2026-12-24", 5).map((s) => s.article).sort()).toEqual(["Border war", "Strait dispute"]);
});

it("keeps old and unreadable archive pictures away from current news", () => {
  const at = (date?: string, caption = "", src = "https://upload.wikimedia.org/a.jpg") => fitsNews({ page: "https://commons.wikimedia.org/wiki/File:A.jpg", src, date, caption }, "2026-12-24");
  expect(at("2026-12-20")).toBe(true);
  expect(at("2025-03-01")).toBe(true);
  expect(at("2009-05-14")).toBe(false);
  expect(at("2026-12-20", "Contains modified Copernicus Sentinel data")).toBe(false);
  expect(at("2019", "", "https://upload.wikimedia.org/Map.svg.png")).toBe(true);
  expect(fitsNews({ page: "https://www.nasa.gov/x", src: "a.jpg", date: "2009" }, "2026-12-24")).toBe(true);
});

it("gives every timeline a question", () => {
  for (const t of timelines) expect(questionFor(t), t.slug).toMatch(/\?$/);
});

describe("shortened headlines", () => {
  it("leaves a short headline alone", () => expect(shortened("Talks resume", 40)).toBe("Talks resume"));
  it("does not end on a word that needs another", () => expect(shortened("The navy says it destroyed an unmanned vessel in the Gulf of Oman", 54)).toBe("The navy says it destroyed an unmanned vessel…"));
  it("prefers to stop at a clause", () => expect(shortened("Fighters storm the city after a long siege, killing at least 25 people", 60)).toBe("Fighters storm the city after a long siege…"));
});
