import { handleSchedule } from "@vercel/schedules";
import { githubRecord, readFeeds } from "@/lib/public-data";
import { runRecord } from "@/lib/record-run";
import { loadStored, saveStored, storeConnected } from "@/lib/record-store";

export const maxDuration = 120;

/** Run by the timer in vercel.json. Vercel gives it no public address. See docs/operations.md. */
export const POST = handleSchedule(async () => {
  // Previews show the record but never write to it.
  if (process.env.VERCEL_ENV !== "production") return console.log("[record] Skipped: only the live site saves the record");
  if (!storeConnected()) return console.warn("[record] Skipped: no Blob store is connected to this project");
  const result = await runRecord({
    load: loadStored,
    save: saveStored,
    seed: async () => {
      const record = await githubRecord({ fresh: true });
      if (!record) throw new Error("The record on GitHub could not be read, so there is nothing to start from. Nothing was saved.");
      return record;
    },
    read: () => readFeeds({ fresh: true }),
    now: Date.now,
  });
  if (!result.saved) return console.log(`[record] Skipped: ${result.reason}`);
  console.log(`[record] ${result.read} of ${result.read + result.down.length} feeds read, ${result.reports} reports on record, ${result.changes} changes noticed`);
});
