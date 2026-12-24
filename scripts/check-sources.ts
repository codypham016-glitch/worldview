/**
 * Reads every connected source once, through the same code the site uses, and reports what came back.
 *   npm run check:sources             live feeds, statistics, government records and research
 *   npm run check:sources -- --papers also compares each listed paper with its Crossref record
 */
import { papers } from "@/content/library";
import { getAllUsSeries, getExecutiveOrders, getMedicalResearch, getNews, getPreprints, getRecentBills, getSignificantRules } from "@/lib/public-data";
import { getElectionCalendar, getRecentEvents } from "@/lib/wikipedia";
import type { Fetched } from "@/lib/http";

process.env.WORLDVIEW_PATIENT = "1";
let bad = 0;
const row = (ok: boolean, name: string, detail: string) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${name.padEnd(44)} ${detail}`); };
const list = <T,>(name: string, r: Fetched<T[]>, show: (x: T) => string) => row(r.ok && r.data.length > 0, name, r.ok ? `${r.data.length} items${r.data[0] ? `. First: ${show(r.data[0])}` : ""}` : r.reason);

const [news, events, elections, us, orders, rules, bills, medical, tech, science] = await Promise.all([
  getNews(), getRecentEvents(), getElectionCalendar(), getAllUsSeries(), getExecutiveOrders(), getSignificantRules(), getRecentBills(), getMedicalResearch(), getPreprints("technology"), getPreprints("science"),
]);
for (const s of news.status) row(s.ok, `${s.publisher} ${new URL(s.url).pathname}`.slice(0, 44), s.ok ? `${s.items} items` : s.reason ?? "");
list("Wikipedia Current Events", events, (e) => `${e.date} ${e.text.slice(0, 60)}`);
list("Election calendar", elections, (e) => `${e.date} ${e.country}`);
for (const { indicator, result } of us) row(result.ok && !result.data.saved, `FRED ${indicator.series}`, result.ok ? `${result.data.saved ? "did not answer, saved copy used: " : ""}${result.data.observations.length} points, latest ${result.data.observations.at(-1)!.join(" = ")}` : result.reason);
list("Executive orders", orders, (x) => `${x.date} ${x.number} ${x.title.slice(0, 50)}`);
list("Significant rules", rules, (x) => `${x.date} ${x.title.slice(0, 50)}`);
list("Congress bills", bills, (x) => `${x.date} ${x.number} ${x.title.slice(0, 50)}`);
list("PubMed", medical, (x) => `${x.date} ${x.venue}: ${x.title.slice(0, 50)}`);
list("arXiv technology", tech, (x) => `${x.date} ${x.title.slice(0, 50)}`);
list("arXiv science", science, (x) => `${x.date} ${x.title.slice(0, 50)}`);

if (process.argv.includes("--papers")) {
  const plain = (s: string) => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  for (const p of papers) {
    const doi = p.url.match(/doi\.org\/(.+)$/)?.[1];
    if (!doi) { console.log(`     ${p.slug.padEnd(44)} no DOI, ${p.url}`); continue; }
    try {
      const ask = () => fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, { signal: AbortSignal.timeout(15_000) });
      let res = await ask();
      if (res.status === 429) { await new Promise((r) => setTimeout(r, 1000 * Math.min(20, Number(res.headers.get("retry-after")) || 8))); res = await ask(); }
      if (!res.ok) { row(false, p.slug, `Crossref answered ${res.status} for ${doi}`); continue; }
      const m = ((await res.json()) as { message: { title?: string[]; author?: { family?: string }[]; issued?: { "date-parts": number[][] }; "container-title"?: string[] } }).message;
      const title = plain(m.title?.[0] ?? ""), wanted = plain(p.title);
      const author = m.author?.[0]?.family ?? "", year = m.issued?.["date-parts"][0]?.[0] ?? 0;
      // Large collaborations are credited by name, and a DOI may belong to a later reprint of the same paper.
      const sameTitle = title.length > 5 && (title.includes(wanted) || wanted.includes(title));
      const sameAuthor = !author || /collaboration|consortium/i.test(p.authors) || plain(p.authors).includes(plain(author));
      row(sameTitle && sameAuthor && year >= p.year - 1, p.slug, `${year > p.year + 1 ? "reprint, " : ""}${author} ${year}, ${m["container-title"]?.[0] ?? ""}: ${m.title?.[0] ?? "no title"}`);
    } catch { row(false, p.slug, "Crossref could not be reached"); }
  }
}
console.log(bad ? `\n${bad} sources need attention` : "\nEvery source answered");
process.exit(bad ? 1 : 0);
