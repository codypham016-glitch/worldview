import type { FeedStatus, News } from "./public-data";
import { updateRecord, type NewsRecord } from "./record";
import type { StoredRecord } from "./record-store";

/** Vercel may deliver a run twice, or several at once after an outage. A record younger than this needs no new run. */
export const TOO_SOON = 10 * 60_000;

export interface RunParts {
  load: () => Promise<StoredRecord | undefined>;
  /** The record to continue from when the store is still empty. Must throw if it cannot be read, so history is never restarted by accident. */
  seed: () => Promise<NewsRecord>;
  read: () => Promise<Pick<News, "articles" | "status">>;
  save: (record: NewsRecord, etag: string | undefined) => Promise<void>;
  now: () => number;
}
export type RunResult = { saved: false; reason: string } | { saved: true; reports: number; changes: number; read: number; down: FeedStatus[] };

/** One run of the timer: read the feeds, compare them with the last record and save the next one. */
export async function runRecord({ load, seed, read, save, now }: RunParts): Promise<RunResult> {
  const stored = await load();
  if (stored && now() - Date.parse(stored.record.updatedAt) < TOO_SOON) return { saved: false, reason: "The record was saved a few minutes ago" };
  const prior = stored?.record ?? await seed();
  const { articles, status } = await read();
  const down = status.filter((s) => !s.ok);
  if (down.length === status.length) throw new Error("No feed could be read. The saved record was not changed.");
  const at = new Date(now()).toISOString();
  const next = updateRecord(prior, articles, status, at);
  await save(next, stored?.etag);
  return { saved: true, reports: next.articles.length, changes: next.changes.filter((c) => c.at === at).length, read: status.length - down.length, down };
}
