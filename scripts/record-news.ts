/**
 * Reads every publisher feed, compares it with the saved record and writes the next one.
 *   npm run record:news -- record.json    updates the file, or starts it if it does not exist
 * A GitHub Actions job runs this every 15 minutes and keeps the file on the `news-record` branch.
 */
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { readFeeds } from "@/lib/public-data";
import { emptyRecord, readRecord, updateRecord } from "@/lib/record";

process.env.WORLDVIEW_PATIENT = "1";
const file = process.argv[2] ?? "record.json";
const now = new Date().toISOString();
const text = await readFile(file, "utf8").catch(() => undefined);
const prior = text === undefined ? emptyRecord(now) : readRecord(text);
if (!prior) throw new Error(`${file} is not a news record. It was left as it is.`);

const { articles, status } = await readFeeds();
const down = status.filter((s) => !s.ok);
for (const s of down) console.log(`::warning title=Feed not read::${s.publisher}: ${s.reason} (${s.url})`);
if (down.length === status.length) throw new Error("No feed could be read. The saved record was not changed.");

const next = updateRecord(prior, articles, status, now);
await writeFile(file, JSON.stringify(next));
const fresh = next.changes.filter((c) => c.at === now);
const summary = [`${status.length - down.length} of ${status.length} feeds read, ${next.articles.length} reports on record, ${fresh.length} changes noticed.`, ...fresh.map((c) => `- ${c.publisherId}, ${c.kind}: "${c.from}" became "${c.to}"`), ...down.map((s) => `- Not read: ${s.publisher}, ${s.reason}`)].join("\n");
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
