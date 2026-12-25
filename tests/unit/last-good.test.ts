import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { publishers } from "@/content/sources";
import type { Article } from "@/lib/feeds";
import { createLastGood, type CopyStore } from "@/lib/last-good";

vi.mock("server-only", () => ({}));
const NOW = Date.parse("2026-12-24T12:00:00Z"), HOUR = 3_600_000;
const items = (title: string) => [{ id: title, title }] as Article[];
const copy = (title: string, hoursAgo: number, now = NOW) => ({ readAt: new Date(now - hoursAgo * HOUR).toISOString(), items: items(title) });
function memory(first: Record<string, unknown> = {}) {
  const data = new Map(Object.entries(first));
  return { data, get: vi.fn(async (k: string) => data.get(k) ?? null), set: vi.fn(async (k: string, v: unknown) => { data.set(k, v); }) } satisfies CopyStore & { data: Map<string, unknown> };
}
beforeEach(() => { vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); vi.restoreAllMocks(); });

describe("last good copies", () => {
  it("bridges an outage with the copy's own time, and stops after a day", async () => {
    const lastGood = createLastGood(() => undefined);
    await lastGood({ a: copy("one", 0) }, [], NOW);
    expect(await lastGood({}, ["a", "b"], NOW + 23 * HOUR)).toEqual({ a: copy("one", 0) });
    expect(await lastGood({}, ["a"], NOW + 24 * HOUR)).toEqual({});
  });
  it("lets a new server use what another one read", async () => {
    const store = memory();
    await createLastGood(() => store)({ a: copy("one", 0) }, [], NOW);
    expect(await createLastGood(() => store)({}, ["a"], NOW + HOUR / 2)).toEqual({ a: copy("one", 0) });
  });
  it("never replaces a newer reading with an older shared one", async () => {
    const lastGood = createLastGood(() => memory({ copies: { a: copy("old", 5) } }));
    await lastGood({ a: copy("new", 1) }, [], NOW);
    expect(await lastGood({}, ["a"], NOW)).toEqual({ a: copy("new", 1) });
  });
  it("saves at most hourly, and keeps the feeds this server could not read", async () => {
    const store = memory({ copies: { b: copy("other", 2), gone: copy("expired", 30) } });
    const lastGood = createLastGood(() => store);
    for (const m of [0, 10, 59]) await lastGood({ a: copy("one", 0) }, ["b"], NOW + m * 60_000);
    expect(store.set.mock.calls.filter(([k]) => k === "copies")).toHaveLength(1);
    expect(store.data.get("copies")).toEqual({ a: copy("one", 0), b: copy("other", 2) });
    await lastGood({ a: copy("one", 0) }, [], NOW + HOUR);
    expect(store.set.mock.calls.filter(([k]) => k === "copies")).toHaveLength(2);
  });
  it("does not overwrite shared copies it could not read", async () => {
    const store = memory();
    store.get.mockImplementation(async (k) => { if (k === "copies") throw new Error("offline"); return null; });
    expect(await createLastGood(() => store)({ a: copy("one", 0) }, ["b"], NOW)).toEqual({});
    expect(store.set).not.toHaveBeenCalled();
  });
  it("does not hold up a page when the store hangs", async () => {
    vi.useFakeTimers();
    const store = memory();
    store.get.mockImplementation(() => new Promise(() => {}));
    const result = createLastGood(() => store)({}, ["a"], NOW);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await result).toEqual({});
  });
  it("ignores damaged copies", async () => {
    expect(await createLastGood(() => memory({ copies: { a: { readAt: "never", items: [] }, b: null, c: "x" } }))({}, ["a", "b", "c"], NOW)).toEqual({});
  });
});

it("shows a failing feed's last headlines and summaries as an old reading, until it answers again", async () => {
  vi.useFakeTimers({ now: NOW });
  const url = publishers.find((p) => p.id === "npr")!.feeds[0]!.url;
  const feed = (title: string) => new Response(`<rss><channel><item><title>${title}</title><link>https://www.npr.org/${title.length}</link><description>Rescue teams reached the valley on Thursday.</description><pubDate>Thu, 24 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>`, { headers: { date: new Date(Date.now()).toUTCString() } });
  let answer = () => feed("Bus crash in Peru kills 19 people");
  vi.stubGlobal("fetch", vi.fn(async (u: string) => (u === url ? answer() : new Response("", { status: 403 }))));
  const { getNews, readFeeds } = await import("@/lib/public-data");
  const status = async () => { const news = await getNews(); return { news, npr: news.status.find((s) => s.url === url)! }; };
  expect((await status()).npr).toMatchObject({ ok: true, state: "fresh" });

  answer = () => new Response("", { status: 503 });
  vi.advanceTimersByTime(4 * HOUR);
  const later = await status();
  expect(later.news.articles).toEqual([expect.objectContaining({ title: "Bus crash in Peru kills 19 people", summary: "Rescue teams reached the valley on Thursday." })]);
  expect(later.npr).toMatchObject({ ok: false, copy: true, state: "stale", items: 1, fetchedAt: new Date(NOW).toISOString(), reason: "The source answered with status 503" });
  // The scheduled job must see the outage, or it would record it as a reading.
  expect(await readFeeds()).toMatchObject({ articles: [] });

  answer = () => feed("Bus crash in Peru kills 21");
  vi.advanceTimersByTime(HOUR);
  const back = await status();
  expect(back.news.articles.map((a) => a.title)).toEqual(["Bus crash in Peru kills 21"]);
  expect(back.npr.copy).toBeUndefined();
});
