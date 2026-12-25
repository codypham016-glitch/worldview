/**
 * Saves a photograph, with its credit, for each person and place in src/content/picture-subjects.ts and for the people
 * who lead each country. Only photographs with a stated free license are kept, and drawings, logos and maps are skipped.
 *   npm run data:pictures
 */
import { writeFile } from "node:fs/promises";
import { doubtfulPictures, pictureSubjects } from "../src/content/picture-subjects";
import { countries, mainLeaders, type ImageInfo } from "../src/lib/snapshot";
import { toImage, type Page } from "../src/lib/wiki-image";

const UA = "WorldviewSnapshot/0.1 (educational news and reference site)";
const api = async (params: Record<string, string>) => {
  const url = `https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", redirects: "1", ...params })}`;
  for (let i = 0; ; i++) {
    const res = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(30_000) }).catch(() => undefined);
    if (res?.ok) return (await res.json() as { query: { pages: (Page & { pageimage?: string; description?: string })[]; redirects?: { from: string; to: string }[]; normalized?: { from: string; to: string }[] } }).query;
    if (i === 6) throw new Error(`Wikipedia did not answer: ${res?.status}`);
    await new Promise((r) => setTimeout(r, 4000 * (i + 1)));
  }
};
const chunks = <T,>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

const curated = new Set(pictureSubjects.map((s) => s.wiki));
const leaders = [...new Set(countries.flatMap((c) => mainLeaders(c).map((l) => l.name.replace(/ \([^)]*\)$/, ""))))].filter((n) => !curated.has(n) && !doubtfulPictures.includes(n));
const files = new Map<string, string>();
for (const group of chunks([...curated, ...leaders], 50)) {
  const q = await api({ titles: group.join("|"), prop: "pageimages|description", piprop: "name", pilimit: "50", pilicense: "free" });
  const from = new Map([...(q.normalized ?? []), ...(q.redirects ?? [])].map((r) => [r.from, r.to]));
  const pages = new Map(q.pages.map((p) => [p.title, p]));
  for (const wiki of group) {
    let title = wiki;
    for (let i = 0; from.has(title) && i < 3; i++) title = from.get(title)!;
    const page = pages.get(title), file = page?.pageimage;
    // A leader's name can belong to someone else, so the page must describe an office-holder.
    const fits = curated.has(wiki) || /president|prime minister|politician|king|queen|emir|sultan|monarch|leader|general|taoiseach|prince|chairwoman|chairman|chancellor|premier|officer|head of|statesman|captain/i.test(page?.description ?? "");
    if (file && fits && /\.(jpe?g|png)$/i.test(file) && !/logo|map|model|chart|diagram/i.test(file)) files.set(wiki, file); else console.log(`none: ${wiki} (${file ?? "no free picture"}; ${page?.description ?? "no page"})`);
  }
}
const info = new Map<string, ImageInfo>();
for (const group of chunks([...new Set(files.values())], 50)) {
  const q = await api({ titles: group.map((f) => `File:${f}`).join("|"), prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "960", iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|ImageDescription|DateTimeOriginal|NonFree" });
  for (const p of q.pages) { const i = toImage(p); if (i && i.width >= 330) info.set(p.title.replace(/^File:/, "").replace(/ /g, "_"), i); }
}
const pictures = Object.fromEntries([...files].flatMap(([wiki, f]) => { const i = info.get(f); return i ? [[wiki, i]] : []; }));
await writeFile("data/pictures.json", JSON.stringify({ retrieved: new Date().toISOString().slice(0, 10), pictures }, null, 1));
console.log(`${Object.keys(pictures).length} photographs saved`);
