import { afterEach, describe, expect, it, vi } from "vitest";
import type { Article } from "@/lib/feeds";
import { getText } from "@/lib/http";
import type { FeedStatus } from "@/lib/public-data";
import { emptyRecord, updateRecord, type NewsRecord } from "@/lib/record";
import { runRecord, type RunParts } from "@/lib/record-run";
import type { StoredRecord } from "@/lib/record-store";

const T0 = Date.parse("2026-12-25T12:00:00.000Z"), MIN = 60_000;
const iso = (ms: number) => new Date(ms).toISOString();
const report = (title: string): Article => ({
  id: "a1", title, summary: "", url: "https://example.org/a1", publisherId: "npr", publisher: "NPR", region: "United States", category: "Original reporting",
  published: "2026-12-25T10:00:00.000Z", hubs: [], subtopics: [], countries: [],
});
const feed = (ok: boolean, n = 1): FeedStatus => ({ publisherId: "npr", publisher: "NPR", url: `https://feed.example/${n}`, ok, state: ok ? "fresh" : "down", items: ok ? 1 : 0, reason: ok ? undefined : "No response" });
const history = updateRecord(emptyRecord(iso(T0 - 60 * MIN)), [report("Bus crash in Peru kills 19 people")], [feed(true)], iso(T0 - 30 * MIN));

/** A store that, like Vercel Blob, refuses a write based on an older copy. */
function store(start?: NewsRecord) {
  let held: StoredRecord | undefined = start && { record: start, etag: "v1" };
  let writes = 0;
  return {
    held: () => held?.record, writes: () => writes,
    load: async () => held,
    save: async (record: NewsRecord, etag: string | undefined) => {
      if (held?.etag !== etag) throw new Error("Precondition failed");
      held = { record, etag: `w${++writes}` };
    },
  };
}
const parts = (s: ReturnType<typeof store>, over: Partial<RunParts> = {}): RunParts => ({
  load: s.load, save: s.save, now: () => T0, seed: async () => { throw new Error("seed was not expected"); },
  read: async () => ({ articles: [report("Bus crash in Peru kills 27 people")], status: [feed(true), feed(false, 2)] }), ...over,
});

describe("the timer's run", () => {
  it("compares with the stored record and saves what changed", async () => {
    const s = store(history);
    expect(await runRecord(parts(s))).toMatchObject({ saved: true, read: 1, changes: 2 });
    expect(s.held()).toMatchObject({ startedAt: history.startedAt, updatedAt: iso(T0) });
  });
  it("continues from GitHub's record the first time, keeping its history", async () => {
    const s = store();
    await runRecord(parts(s, { seed: async () => history }));
    expect(s.held()?.startedAt).toBe(history.startedAt);
    expect(s.held()?.changes).toHaveLength(2);
  });
  it("saves nothing when there is no record to continue from", async () => {
    const s = store();
    await expect(runRecord(parts(s, { seed: async () => { throw new Error("GitHub is down"); } }))).rejects.toThrow("GitHub is down");
    expect(s.writes()).toBe(0);
  });
  it("saves nothing when the store cannot be read, and does not start again from GitHub", async () => {
    const s = store(history), seed = vi.fn(async () => history);
    await expect(runRecord(parts(s, { seed, load: async () => { throw new Error("damaged"); } }))).rejects.toThrow("damaged");
    expect(seed).not.toHaveBeenCalled();
    expect(s.held()).toBe(history);
  });
  it("keeps the last record when every feed fails", async () => {
    const s = store(history);
    await expect(runRecord(parts(s, { read: async () => ({ articles: [], status: [feed(false)] }) }))).rejects.toThrow("No feed could be read");
    expect(s.held()).toBe(history);
  });
  it("skips a run delivered twice, without reading the feeds again", async () => {
    const s = store(history), read = vi.fn(parts(s).read);
    await runRecord(parts(s, { read }));
    expect(await runRecord(parts(s, { read, now: () => T0 + 5 * MIN }))).toMatchObject({ saved: false });
    expect([read.mock.calls.length, s.writes()]).toEqual([1, 1]);
  });
  it("runs again after 15 minutes, the shortest gap the timer can leave", async () => {
    const s = store(history);
    await runRecord(parts(s));
    expect(await runRecord(parts(s, { now: () => T0 + 15 * MIN }))).toMatchObject({ saved: true, changes: 0 });
  });
  it("lets only one of two overlapping runs save", async () => {
    const s = store(history);
    const done = await Promise.allSettled([runRecord(parts(s)), runRecord(parts(s))]);
    expect(done.map((d) => d.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(s.writes()).toBe(1);
  });
});

describe("a fresh reading", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("goes past saved copies, while pages may use them", async () => {
    const fetched = vi.fn(async (_url: string, _init: RequestInit & { next?: unknown }) => new Response("ok"));
    vi.stubGlobal("fetch", fetched);
    await getText("https://fresh.example/feed", { revalidate: 600, fresh: true });
    await getText("https://fresh.example/feed", { revalidate: 600 });
    expect(fetched.mock.calls[0]![1]).toMatchObject({ cache: "no-store" });
    expect(fetched.mock.calls[0]![1].next).toBeUndefined();
    expect(fetched.mock.calls[1]![1]).toMatchObject({ next: { revalidate: 600 } });
  });
});
