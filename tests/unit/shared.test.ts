import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { shared } from "@/lib/shared";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it("does the work once for visitors who arrive together or soon after", async () => {
  const make = vi.fn(async () => "news");
  const get = shared(60, make);
  expect(await Promise.all([get(), get()])).toEqual(["news", "news"]);
  vi.advanceTimersByTime(59_000);
  await get();
  expect(make).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(2_000);
  await get();
  expect(make).toHaveBeenCalledTimes(2);
});
it("does not keep a failure", async () => {
  const make = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce("back");
  const get = shared(60, make);
  await expect(get()).rejects.toThrow("down");
  expect(await get()).toBe("back");
});
