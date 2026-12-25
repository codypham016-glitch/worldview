import { afterEach, describe, expect, it, vi } from "vitest";
import { publishers } from "@/content/sources";
import { countOrder } from "@/components/coverage";
import { clusterArticles, prominence, separateReports } from "@/lib/cluster";
import { discrepancies } from "@/lib/compare";
import { parseFeed, type Article } from "@/lib/feeds";
import { emptyRecord, halfReadBy, readRecord, reworded, stateOf, updateRecord, type FeedReading } from "@/lib/record";

const NOW = "2026-12-24T12:00:00.000Z", LATER = "2026-12-24T12:15:00.000Z";
const article = (over: Partial<Article> = {}): Article => ({
  id: "a1", title: "Bus crash in Peru kills 19 people", summary: "", url: "https://example.org/a1", publisherId: "npr", publisher: "NPR", region: "United States", category: "Original reporting",
  published: "2026-12-24T10:00:00.000Z", hubs: [], subtopics: [], countries: ["PER"], ...over,
});
const feeds: FeedReading[] = [{ url: "https://feed.example/1", ok: true, items: 1 }];
const start = () => updateRecord(emptyRecord(NOW), [article()], feeds, NOW);

describe("news record", () => {
  it("logs nothing when a report is first seen or stays the same", () => {
    expect(start().changes).toEqual([]);
    const next = updateRecord(start(), [article()], feeds, LATER);
    expect(next.changes).toEqual([]);
    expect(next.articles[0]).toMatchObject({ firstSeen: NOW, lastSeen: LATER });
  });
  it("keeps the earlier headline and figure when a publisher changes them", () => {
    const next = updateRecord(start(), [article({ title: "Bus crash in Peru kills 27 people" })], feeds, LATER);
    expect(next.changes.map((c) => [c.kind, c.from, c.to, c.at])).toEqual(expect.arrayContaining([
      ["headline", "Bus crash in Peru kills 19 people", "Bus crash in Peru kills 27 people", LATER], ["count", "19 killed", "27 killed", LATER],
    ]));
  });
  it("records a report that its publisher marks as corrected, once", () => {
    const fixed = article({ title: "Correction: Bus crash in Peru kills 17 people" });
    const once = updateRecord(start(), [fixed], feeds, LATER), twice = updateRecord(once, [fixed], feeds, "2026-12-24T12:30:00.000Z");
    expect(once.changes.filter((c) => c.kind === "correction")).toHaveLength(1);
    expect(twice.changes).toHaveLength(once.changes.length);
  });
  it("ignores punctuation and logs each wording once when a publisher switches back and forth", () => {
    expect(reworded("Live: Talks resume in Geneva", "Talks resume in Geneva.")).toBe(false);
    let r = start();
    for (const [i, title] of ["Peru bus crash: what happened", "Bus crash in Peru kills 19 people", "Peru bus crash: what happened"].entries()) r = updateRecord(r, [article({ title })], feeds, `2026-12-24T13:0${i}:00.000Z`);
    expect(r.changes.filter((c) => c.to === "Peru bus crash: what happened")).toHaveLength(1);
  });
  it("keeps the first publication time and treats a later date as an update", () => {
    const [a] = updateRecord(start(), [article({ published: "2026-12-24T11:50:00.000Z" })], feeds, LATER).articles;
    expect(a).toMatchObject({ published: "2026-12-24T10:00:00.000Z", updated: "2026-12-24T11:50:00.000Z" });
  });
  it("remembers when a failed feed last answered, and keeps its reports", () => {
    const next = updateRecord(start(), [], [{ url: feeds[0]!.url, ok: false, items: 0, reason: "Timed out" }], LATER);
    expect(next.feeds[feeds[0]!.url]).toMatchObject({ okAt: NOW, checkedAt: LATER, failures: 1, reason: "Timed out" });
    expect(next.articles).toHaveLength(1);
  });
  it("drops reports after a week and never stores summaries", () => {
    const text = JSON.stringify(updateRecord(emptyRecord(NOW), [article({ summary: "A private summary" })], feeds, NOW));
    expect(text).not.toContain("private summary");
    expect(updateRecord(start(), [], feeds, "2027-01-02T12:00:00.000Z").articles).toHaveLength(0);
  });
  it("rejects a file that is not a record", () => { for (const bad of ["", "404: Not Found", "{}", '{"version":2}']) expect(readRecord(bad)).toBeUndefined(); });
});

describe("freshness", () => {
  it("calls a copy old after three hours and missing without a time", () => {
    const now = Date.parse(NOW);
    expect([stateOf("2026-12-24T11:00:00Z", now), stateOf("2026-12-24T08:00:00Z", now), stateOf(undefined, now)]).toEqual(["fresh", "stale", "down"]);
  });
  it("is not made current by one quick feed", () => expect(halfReadBy(["2026-12-24T01:00:00Z", "2026-12-24T02:00:00Z", "2026-12-24T12:00:00Z"])).toBe("2026-12-24T02:00:00Z"));
});

describe("reading feeds with a record", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); });
  it("falls back to dated headlines when every publisher fails, and says how old they are", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const now = Date.now(), at = (h: number) => new Date(now - h * 3_600_000).toISOString();
    const npr = publishers.find((p) => p.id === "npr")!;
    const saved = updateRecord(emptyRecord(at(8)), [article({ published: at(9) })], [{ url: npr.feeds[0]!.url, ok: true, items: 1 }], at(8));
    vi.stubEnv("NEWS_RECORD_URL", "https://record.example/record.json");
    vi.stubGlobal("fetch", vi.fn(async (url: string) => (url.includes("record.example") ? new Response(JSON.stringify(saved)) : new Response("", { status: 403 }))));
    const { getNews } = await import("@/lib/public-data");
    const news = await getNews();
    expect(news.articles).toEqual([expect.objectContaining({ title: "Bus crash in Peru kills 19 people", publisher: "NPR", saved: true, summary: "", published: at(9) })]);
    expect(news.state).toBe("stale");
    expect(news.status.find((s) => s.url === npr.feeds[0]!.url)).toMatchObject({ ok: false, state: "stale", fetchedAt: at(8) });
  });
  it("shows nothing rather than inventing news when there is no record either", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    const { getNews } = await import("@/lib/public-data");
    expect(await getNews()).toMatchObject({ articles: [], state: "down", checkedAt: undefined });
  });
});

describe("busy feeds", () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); });
  it("are tried again by jobs, but never keep a reader waiting", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const calls = async (patient: string) => {
      vi.resetModules(); vi.useFakeTimers(); vi.stubEnv("WORLDVIEW_PATIENT", patient);
      const seen = new Map<string, number>();
      vi.stubGlobal("fetch", vi.fn(async (url: string) => { seen.set(url, (seen.get(url) ?? 0) + 1); return new Response("", { status: 503 }); }));
      const { readFeeds } = await import("@/lib/public-data");
      const reading = readFeeds();
      await vi.advanceTimersByTimeAsync(60_000);
      expect((await reading).status.every((s) => !s.ok)).toBe(true);
      return Math.max(...seen.values());
    };
    expect(await calls("1")).toBe(3);
    expect(await calls("")).toBe(1);
  });
});

describe("grouping and counting", () => {
  const at = (h: number) => `2026-12-24T${String(h).padStart(2, "0")}:00:00.000Z`;
  const make = (id: string, title: string, publisherId: string, countries: string[], over: Partial<Article> = {}) => article({ id, title, publisherId, publisher: publisherId, countries, published: at(5 + Number(id)), url: `https://example.org/${id}`, ...over });
  const groupOf = (list: Article[], id: string) => clusterArticles(list).find((c) => c.articles.some((a) => a.id === id))!.articles.map((a) => a.id).sort();
  it("joins one event and leaves out a digest and a similar event elsewhere", () => {
    const list = [
      make("1", "Magnitude 6.8 earthquake strikes northern Chile near Iquique", "npr", ["CHL"]), make("2", "Chile earthquake: magnitude 6.8 tremor hits Iquique", "france24", ["CHL"]),
      make("3", "Magnitude 6.1 earthquake strikes southern Japan", "npr", ["JPN"]), make("4", "Holiday storms snarl travel. And, earthquake strikes Chile near Iquique", "npr", ["CHL"]),
    ];
    expect(groupOf(list, "1")).toEqual(["1", "2"]);
    expect(groupOf(list, "3")).toEqual(["3"]);
    expect(groupOf(list, "4")).toEqual(["4"]);
  });
  it("keeps separate notices from one office apart", () => {
    const list = [make("1", "Federal Reserve Board announces approval of application by First Harbor Bank", "fed", [], { category: "Official statement" }), make("2", "Federal Reserve Board announces approval of application by Prairie Trust Company", "fed", [], { category: "Official statement" })];
    expect(clusterArticles(list)).toHaveLength(2);
  });
  it("does not rank a story higher because more outlets carry one agency's text", () => {
    const wire = ["npr", "france24", "thehill"].map((p, i) => make(String(i + 1), "Ferry sinks off Sulawesi coast in Indonesia", p, ["IDN"], { author: "Associated Press" }));
    const own = wire.map((a) => ({ ...a, author: undefined, summary: "" })).map((a, i) => ({ ...a, title: `${a.title}${["", ", rescuers search", " after storm"][i]}` }));
    const [copied] = clusterArticles(wire), [separate] = clusterArticles(own);
    expect(separateReports(copied!)).toBe(1);
    expect(prominence(separate!, Date.parse(at(12)))).toBeGreaterThan(prominence(copied!, Date.parse(at(12))));
  });
  it("explains differing figures only as far as the times allow", () => {
    const a = make("1", "Blast kills 19 people", "npr", []), b = make("2", "Blast kills 27 people", "france24", []);
    expect(countOrder(discrepancies([a, b])[0]!)).toBe("Later reports give the higher figure.");
    expect(countOrder(discrepancies([{ ...a, published: at(9) }, b])[0]!)).toBe("Later reports do not always give the higher figure.");
  });
});

it("reads RDF feeds dated with dc:date", () => {
  const p = publishers.find((x) => x.id === "globalvoices")!;
  const [a] = parseFeed(`<rdf:RDF xmlns:rdf="r" xmlns:dc="d"><channel/><item><title>Kenya: Parliament Passes Budget</title><link>https://globalvoices.org/1/</link><description>[Nation] Nairobi</description><dc:date>2026-12-24T08:00:00+00:00</dc:date></item></rdf:RDF>`, p, [], Date.parse(NOW));
  expect(a).toMatchObject({ publisherId: p.id, region: p.region, countries: ["KEN"], published: "2026-12-24T08:00:00.000Z" });
});
