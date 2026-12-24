/**
 * Saves the US indicators from FRED, so that the site still has dated figures when FRED does not answer.
 *   npm run data:us   refreshes the saved copy
 * It also runs before a build on a hosting service, which keeps the copy as recent as the last deployment.
 * A series that cannot be read keeps the copy it had, so a slow source never stops a build.
 */
import { readFile, writeFile } from "node:fs/promises";
import { usIndicators } from "@/content/indicators";
import { fredCsvUrl, parseFredCsv, type SavedUsSeries } from "@/lib/public-data";

const FILE = "data/us-series.json";

if (process.argv.includes("--before-build") && !process.env.CI) process.exit(0);

const saved = JSON.parse(await readFile(FILE, "utf8").catch(() => "{}")) as SavedUsSeries;
const queue = [...usIndicators];
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let i = queue.shift(); i; i = queue.shift()) {
    try {
      const res = await fetch(fredCsvUrl(i), { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const observations = parseFredCsv(await res.text());
      if (observations.length < 100) throw new Error(`only ${observations.length} observations`);
      saved[i.slug] = { retrieved: new Date().toISOString(), observations };
      console.log(`${i.series}: ${observations.length} observations, latest ${observations.at(-1)![0]}`);
    } catch (error) {
      console.warn(`${i.series}: ${(error as Error).message}. Keeping the copy saved ${saved[i.slug]?.retrieved ?? "never"}.`);
    }
  }
}));
await writeFile(FILE, JSON.stringify(Object.fromEntries(usIndicators.flatMap((i) => (saved[i.slug] ? [[i.slug, saved[i.slug]]] : [])))));
