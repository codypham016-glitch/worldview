import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getJson, getText } from "@/lib/http";
import { weekBlocks } from "@/lib/wikipedia";

vi.mock("server-only", () => ({}));
const reply = (status: number, body = "", headers = {}) => new Response(body, { status, headers });
beforeEach(() => { vi.useFakeTimers({ now: Date.parse("2026-12-24T06:00:00Z") }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("fails at once when a source limits requests, and leaves it alone for the time it asked", async () => {
  const fetch = vi.fn(async () => reply(429, "", { "retry-after": "120" }));
  vi.stubGlobal("fetch", fetch);
  expect((await getText("https://a.test/", { revalidate: 60, retries: 4 })).ok).toBe(false);
  vi.advanceTimersByTime(119_000);
  await getText("https://a.test/", { revalidate: 60 });
  expect(fetch).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(2_000);
  await getText("https://a.test/", { revalidate: 60 });
  expect(fetch).toHaveBeenCalledTimes(2);
});
it("sends one request when several pages want the same address", async () => {
  const fetch = vi.fn(async () => reply(200, '{"a":1}'));
  vi.stubGlobal("fetch", fetch);
  const both = await Promise.all([getJson("https://b.test/", { revalidate: 60 }), getJson("https://b.test/", { revalidate: 60 })]);
  expect(both.map((r) => r.ok && r.data)).toEqual([{ a: 1 }, { a: 1 }]);
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("reports unreadable data without throwing", async () => {
  vi.stubGlobal("fetch", async () => reply(200, "<html>"));
  expect(await getJson("https://c.test/", { revalidate: 60 })).toMatchObject({ ok: false });
});
it("asks for the same weeks on consecutive days and always covers the window", () => {
  for (let d = 0; d < 9; d++) {
    const now = Date.parse("2026-12-20T00:00:00Z") + d * 86_400_000;
    const days = weekBlocks(now, 28).flatMap((b) => b.days);
    for (let i = 0; i < 28; i++) expect(days).toContain(new Date(now - i * 86_400_000).toISOString().slice(0, 10));
    expect(weekBlocks(now, 28).length).toBeLessThanOrEqual(5);
  }
  expect(weekBlocks(Date.parse("2026-12-24T00:00:00Z"), 28)[1]).toMatchObject({ days: weekBlocks(Date.parse("2026-12-25T00:00:00Z"), 28)[1]!.days });
});
it("gives up on a source that limits a build well before Next.js abandons the page", async () => {
  vi.stubEnv("WORLDVIEW_PATIENT", "1");
  const fetch = vi.fn(async (_url: string) => reply(429, "", { "retry-after": "20" }));
  vi.stubGlobal("fetch", fetch);
  const seconds = async (url: string) => {
    const start = Date.now();
    let done = false;
    const result = getText(url, { revalidate: 60, retries: 4 }).finally(() => { done = true; });
    while (!done) await vi.advanceTimersByTimeAsync(250);
    expect((await result).ok).toBe(false);
    return (Date.now() - start) / 1000;
  };
  // A page reads the list of events, then their articles, then the pictures.
  const total = (await seconds("https://limited.test/events")) + (await seconds("https://limited.test/articles")) + (await seconds("https://limited.test/pictures"));
  expect(total).toBeLessThan(30);
  expect(fetch.mock.calls.filter(([url]) => url.endsWith("/pictures"))).toHaveLength(1);
});
it("still retries a source that recovers during a build", async () => {
  vi.stubEnv("WORLDVIEW_PATIENT", "1");
  const fetch = vi.fn().mockResolvedValueOnce(reply(503)).mockResolvedValueOnce(reply(200, "back"));
  vi.stubGlobal("fetch", fetch);
  const result = getText("https://recovers.test/", { revalidate: 60, retries: 4 });
  await vi.advanceTimersByTimeAsync(10_000);
  expect(await result).toMatchObject({ ok: true, data: "back" });
});
