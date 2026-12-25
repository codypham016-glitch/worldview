import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usIndicators } from "@/content/indicators";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReadingNote } from "@/components/time";

vi.mock("server-only", () => ({}));
beforeEach(() => { vi.resetModules(); });
afterEach(() => { vi.unstubAllGlobals(); });

it("keeps the last saved figures, marked with their own date, when FRED cannot be reached", async () => {
  vi.stubGlobal("fetch", async () => { throw new TypeError("fetch failed"); });
  const { getAllUsSeries } = await import("@/lib/public-data");
  const all = await getAllUsSeries();
  expect(all).toHaveLength(usIndicators.length);
  for (const { indicator, result } of all) {
    if (!result.ok) throw new Error(`${indicator.slug} was lost: ${result.reason}`);
    expect(result.data.saved).toBe(true);
    expect(result.data.observations.length).toBeGreaterThan(100);
    expect(Date.parse(result.fetchedAt)).toBeLessThan(Date.now());
  }
});
it("prefers what FRED says now over the saved copy", async () => {
  vi.stubGlobal("fetch", async () => new Response("observation_date,X\n2026-10-01,1.5\n2026-11-01,1.6\n", { status: 200, headers: { date: "Thu, 24 Dec 2026 12:00:00 GMT" } }));
  const { getUsSeries } = await import("@/lib/public-data");
  const res = await getUsSeries("us-unemployment");
  if (!res.ok) throw new Error(res.reason);
  expect(res.data.saved).toBeFalsy();
  expect(res.data.observations).toEqual([["2026-10-01", 1.5], ["2026-11-01", 1.6]]);
  expect(res.fetchedAt).toBe("2026-12-24T12:00:00.000Z");
});
it("never describes a saved copy as freshly checked", () => {
  const note = (saved?: boolean) => renderToStaticMarkup(createElement(ReadingNote, { iso: "2026-12-24T12:00:00Z", saved })).replace(/<[^>]+>/g, "");
  expect(note()).toMatch(/^Checked 24 Dec/);
  expect(note(true)).toMatch(/did not answer.*saved 24 Dec/);
});
