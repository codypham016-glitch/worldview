import "server-only";
import { getCache } from "@vercel/functions";
import type { Article } from "./feeds";

/** What one feed said the last time it could be read. */
export interface GoodCopy { readAt: string; items: Article[] }
type Copies = Record<string, GoodCopy>;
export interface CopyStore { get(key: string): Promise<unknown>; set(key: string, value: unknown, options: { ttl: number }): Promise<void> }

/** A copy is only a bridge over an outage. After a day the feed counts as missing. */
export const KEEP_COPY_FOR = 86_400_000;
/** All feeds are saved together and at most hourly, which stays far below Vercel's free monthly allowance. */
const SAVE_EVERY = 3_600_000;
const LOAD_EVERY = 600_000;
/** Reading or saving copies must never hold up a page. */
const PATIENCE = 1500;

/** Vercel's Runtime Cache outlives a deployment and is shared by the site's servers in a region. Elsewhere memory has to do. */
const vercelStore = (): CopyStore | undefined => (process.env.VERCEL ? (getCache({ namespace: "worldview-feeds" }) as CopyStore) : undefined);

const inTime = <T>(work: Promise<T>): Promise<T> => {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([work, new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error("too slow")), PATIENCE); })]).finally(() => clearTimeout(timer));
};
const isCopy = (c: unknown): c is GoodCopy => {
  const { readAt, items } = (c ?? {}) as Partial<GoodCopy>;
  return typeof readAt === "string" && !Number.isNaN(Date.parse(readAt)) && Array.isArray(items);
};

export function createLastGood(store: () => CopyStore | undefined = vercelStore) {
  const copies = new Map<string, GoodCopy>();
  let loadedAt = -Infinity, savedAt = -Infinity;

  /** Takes over the shared copies that are newer than our own. Answers false when they could not be read. */
  async function load(now: number): Promise<boolean> {
    if (now - loadedAt < LOAD_EVERY) return true;
    try {
      const found = await inTime(Promise.resolve(store()?.get("copies")));
      loadedAt = now;
      for (const [url, copy] of Object.entries((found ?? {}) as Copies)) {
        const own = copies.get(url);
        if (isCopy(copy) && (!own || own.readAt < copy.readAt)) copies.set(url, copy);
      }
      return true;
    } catch (error) {
      console.warn(`[feeds] Saved copies could not be read: ${error instanceof Error ? error.message : error}`);
      return false;
    }
  }

  async function save(now: number): Promise<void> {
    const shared = store();
    if (!shared || now - savedAt < SAVE_EVERY) return;
    try {
      const last = await inTime(shared.get("savedAt"));
      if (typeof last === "number" && now - last < SAVE_EVERY) { savedAt = last; return; }
      // Without the others' copies, saving would erase the ones this server has not read itself.
      if (!(await load(now))) return;
      const keep = Object.fromEntries([...copies].filter(([, c]) => now - Date.parse(c.readAt) < KEEP_COPY_FOR));
      await inTime(shared.set("copies", keep, { ttl: KEEP_COPY_FOR / 1000 }));
      await inTime(shared.set("savedAt", now, { ttl: SAVE_EVERY / 1000 }));
      savedAt = now;
    } catch (error) {
      console.warn(`[feeds] Copies could not be saved: ${error instanceof Error ? error.message : error}`);
    }
  }

  /** Remembers the feeds that answered, and returns a copy for each one in `failed` that has a recent one. */
  return async function lastGood(answered: Copies, failed: string[], now = Date.now()): Promise<Copies> {
    for (const [url, copy] of Object.entries(answered)) copies.set(url, copy);
    if (failed.length) await load(now);
    await save(now);
    return Object.fromEntries(failed.flatMap((url) => { const c = copies.get(url); return c && now - Date.parse(c.readAt) < KEEP_COPY_FOR ? [[url, c]] : []; }));
  };
}
