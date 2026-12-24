/**
 * Builds dated snapshots from English Wikipedia: article introductions, selected
 * infobox facts, and image licence details. Text is CC BY-SA 4.0 and every record
 * keeps the revision it came from.
 *
 *   npm run data:wikipedia            refresh everything
 *   npm run data:wikipedia -- site    timelines, profiles and subtopics only
 *   npm run data:wikipedia -- world   countries only
 *   npm run data:wikipedia -- leaders governments and office-holders only, for a quick refresh
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { hubs } from "../src/content/hubs";
import { profiles } from "../src/content/profiles";
import { timelines } from "../src/content/timelines";
import { countryBases } from "../src/lib/countries-base";
import { parseInfobox, plainText } from "../src/lib/wikitext";

const API = "https://en.wikipedia.org/w/api.php";
const UA = "WorldviewSnapshot/0.1 (educational news and reference site)";
const mode = process.argv[2] ?? "all";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function api(params: Record<string, string>): Promise<any> {
  const url = `${API}?${new URLSearchParams({ format: "json", formatversion: "2", maxlag: "5", ...params })}`;
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(30_000) });
      if (res.ok) {
        const json = await res.json() as any;
        if (!json.error) { await sleep(400); return json; }
        if (json.error.code !== "maxlag") throw new Error(json.error.info);
      }
      await sleep((Number(res.headers.get("retry-after")) || 5) * 1000 + 1500);
    } catch (e) {
      if (attempt > 8) throw e;
      await sleep(3000);
    }
  }
  throw new Error(`Gave up on ${url.slice(0, 160)}`);
}

const chunk = <T,>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

/** Follows normalisation and redirects from the requested title to the page returned. */
function resolver(query: any) {
  const map = new Map<string, string>();
  for (const r of [...(query.normalized ?? []), ...(query.redirects ?? [])]) map.set(r.from, r.to);
  return (t: string) => { let x = t; for (let i = 0; i < 4 && map.has(x); i++) x = map.get(x)!; return x; };
}

function trimIntro(text: string, max: number): string {
  const paragraphs = text.split(/\n+/).map((x) => x.replace(/\s+/g, " ").replace(/\s*\(\s*(?:[;,]\s*)*\)/g, "").trim()).filter(Boolean);
  const out: string[] = [];
  let used = 0;
  for (const p of paragraphs) {
    if (used + p.length <= max) { out.push(p); used += p.length; continue; }
    const room = p.slice(0, max - used);
    const cut = Math.max(room.lastIndexOf(". "), room.lastIndexOf('." '));
    if (cut > 120) out.push(room.slice(0, cut + 1));
    break;
  }
  return out.join("\n");
}

interface Article { title: string; revision: number; description?: string; intro: string; image?: string }

async function articles(titles: string[], max: number): Promise<Record<string, Article>> {
  const out: Record<string, Article> = {};
  const groups = chunk([...new Set(titles)], 20);
  for (const [i, group] of groups.entries()) {
    const { query } = await api({
      action: "query", redirects: "1", titles: group.join("|"), prop: "extracts|pageimages|info|description",
      exintro: "1", explaintext: "1", exlimit: "20", piprop: "name", pilimit: "20",
    });
    const resolve = resolver(query);
    const pages = new Map<string, any>(query.pages.map((p: any) => [p.title, p]));
    for (const t of group) {
      const page = pages.get(resolve(t));
      if (!page || page.missing || !page.extract) { console.log("  missing:", t); continue; }
      out[t] = { title: page.title, revision: page.lastrevid, description: page.description, intro: trimIntro(page.extract, max), image: page.pageimage };
    }
    console.log(`articles ${i + 1}/${groups.length}`);
  }
  return out;
}

async function infoboxes(titles: string[]): Promise<Record<string, Record<string, string>>> {
  const out: Record<string, Record<string, string>> = {};
  for (const group of chunk([...new Set(titles)], 25)) {
    const { query } = await api({ action: "query", redirects: "1", titles: group.join("|"), prop: "revisions", rvprop: "content", rvslots: "main", rvsection: "0" });
    const resolve = resolver(query);
    const pages = new Map<string, any>(query.pages.map((p: any) => [p.title, p]));
    for (const t of group) out[t] = parseInfobox(pages.get(resolve(t))?.revisions?.[0]?.slots?.main?.content ?? "");
    console.log(`infoboxes: ${Object.keys(out).length}`);
  }
  return out;
}

async function images(files: string[]): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  for (const group of chunk([...new Set(files)], 40)) {
    const { query } = await api({
      action: "query", titles: group.map((f) => `File:${f}`).join("|"), prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "960",
      iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|Credit|ImageDescription|DateTimeOriginal|NonFree|AttributionRequired",
    });
    const resolve = resolver(query);
    const pages = new Map<string, any>(query.pages.map((p: any) => [p.title, p]));
    for (const f of group) {
      const info = pages.get(resolve(`File:${f}`))?.imageinfo?.[0];
      if (!info) continue;
      const meta = (k: string) => String(info.extmetadata?.[k]?.value ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
      if (meta("NonFree") === "true" || !meta("LicenseShortName")) continue;
      out[f] = {
        src: String(info.thumburl ?? info.url).split("?")[0], width: info.thumbwidth ?? info.width, height: info.thumbheight ?? info.height,
        artist: meta("Artist").slice(0, 120) || "Unknown author", license: meta("LicenseShortName"), licenseUrl: meta("LicenseUrl") || undefined,
        page: info.descriptionurl, date: meta("DateTimeOriginal").slice(0, 40) || undefined, caption: meta("ImageDescription").slice(0, 220) || undefined,
      };
    }
    console.log(`images: ${Object.keys(out).length}`);
  }
  return out;
}

type FieldSpec = [label: string, keys: string[]];
const COMPANY: FieldSpec[] = [["Founded", ["founded", "foundation", "formed"]], ["Founders", ["founders", "founder"]], ["Headquarters", ["hq_location", "headquarters", "location", "hq_location_city", "location_city"]], ["Key people", ["key_people"]], ["Products", ["products", "services"]], ["Industry", ["industry"]], ["Revenue", ["revenue"]], ["Net income", ["net_income"]], ["Employees", ["num_employees"]], ["Parent", ["parent", "owner"]], ["Subsidiaries", ["subsid", "subsidiaries", "divisions"]]];
const INSTITUTION: FieldSpec[] = [["Founded", ["formation", "formed", "established", "founded", "founding_date", "foundation", "formed_date", "established_date1"]], ["Headquarters", ["headquarters", "location", "hq_location", "admin_center"]], ["Members", ["membership", "members", "num_members", "membership_type"]], ["Leadership", ["leader_name", "chief1_name", "director", "president", "chairman", "chairperson", "general_secretary", "leader1", "administrator"]], ["Budget", ["budget", "endowment"]], ["Staff", ["num_staff", "employees", "staff", "num_employees"]], ["Students", ["students"]], ["Motto", ["motto"]]];
const PERSON: FieldSpec[] = [["Born", ["birth_date"]], ["Birthplace", ["birth_place"]], ["Died", ["death_date"]], ["Party", ["party"]], ["Education", ["education", "alma_mater"]], ["Known for", ["known_for", "known"]], ["Occupation", ["occupation", "occupations"]], ["Fields", ["fields", "field"]], ["Awards", ["awards", "prizes"]]];

function pick(box: Record<string, string>, spec: FieldSpec[]): [string, string][] {
  const rows: [string, string][] = [];
  for (const [label, keys] of spec) {
    for (const k of keys) {
      const value = box[k] ? plainText(box[k]) : "";
      if (value && value.length <= 260) { rows.push([label, value]); break; }
    }
  }
  return rows;
}

/** Offices with their own dates, so a past role is never shown as a current one. */
function offices(box: Record<string, string>): [string, string][] {
  const rows: string[] = [];
  for (const n of ["", ...Array.from({ length: 9 }, (_, i) => String(i + 1))]) {
    const office = plainText(box[`office${n}`] ?? box[`title${n}`] ?? "");
    const from = plainText(box[`term_start${n}`] ?? "");
    const to = plainText(box[`term_end${n}`] ?? "");
    if (office && from && office.length < 110) rows.push(`${office} (${from} to ${to || "present"})`);
  }
  return rows.length ? [["Offices held", rows.slice(0, 5).join("; ")]] : [];
}

function countryFacts(box: Record<string, string>) {
  const leaders: { title: string; name: string }[] = [];
  for (let i = 1; i <= 6; i++) {
    const title = plainText(box[`leader_title${i}`] ?? "");
    const name = plainText(box[`leader_name${i}`] ?? "");
    if (title && name && title.length < 90 && name.length < 90) leaders.push({ title, name });
  }
  const government = plainText(box.government_type ?? "").replace(/;\s*/g, " ");
  return { government: government.length < 200 ? government : "", legislature: plainText(box.legislature ?? "").slice(0, 120), largestCity: plainText(box.largest_city ?? "").slice(0, 80), leaders };
}

/** Some infoboxes name office-holders through a shared template. Wikipedia expands those for us. */
async function resolveLeaders(boxes: Record<string, Record<string, string>>) {
  const pending = Object.values(boxes).flatMap((box) => Object.keys(box).filter((k) => /^leader_name\d$/.test(k) && /\{\{\s*(current leader|incumbent)/i.test(box[k]!)).map((k) => ({ box, k })));
  for (const group of chunk(pending, 40)) {
    const { expandtemplates } = await api({ action: "expandtemplates", prop: "wikitext", text: group.map((g, i) => `@@${i}@@${g.box[g.k]}`).join("\n") });
    const parts = String(expandtemplates.wikitext).split(/@@(\d+)@@/);
    for (let i = 1; i < parts.length; i += 2) { const g = group[Number(parts[i])]!; g.box[g.k] = parts[i + 1]!.trim(); }
  }
  console.log("office-holders resolved:", pending.length);
}

const save = async (f: string, data: unknown) => { await writeFile(f, JSON.stringify(data)); console.log("wrote", f); };
const retrieved = new Date().toISOString().slice(0, 10);
await mkdir("data", { recursive: true });

if (mode === "all" || mode === "site") {
  const short = [...timelines.map((t) => t.wiki), ...hubs.flatMap((h) => h.subtopics.map((x) => x.wiki))];
  const long = [...timelines.flatMap((t) => t.events.map((e) => e.wiki)), ...profiles.map((x) => x.wiki)];
  const text = { ...(await articles(short, 900)), ...(await articles(long, 1500)) };
  const boxes = await infoboxes(profiles.map((x) => x.wiki));
  const facts = Object.fromEntries(profiles.map((x) => [x.slug, [...(x.type === "person" ? offices(boxes[x.wiki] ?? {}) : []), ...pick(boxes[x.wiki] ?? {}, x.type === "person" ? PERSON : x.type === "company" ? COMPANY : INSTITUTION)]]));
  const imgs = await images(Object.values(text).flatMap((a) => (a.image ? [a.image] : [])));
  await save("data/site.json", { retrieved, articles: text, facts, images: imgs });
}

if (mode === "leaders") {
  const current = JSON.parse(await readFile("data/countries.json", "utf8"));
  const boxes = await infoboxes(countryBases.map((c) => c.wiki));
  await resolveLeaders(boxes);
  for (const c of countryBases) Object.assign(current.countries[c.iso3], countryFacts(boxes[c.wiki] ?? {}));
  await save("data/countries.json", { ...current, retrieved });
}

if (mode === "all" || mode === "world") {
  const topics = { overview: (c: (typeof countryBases)[number]) => c.wiki, history: (c: any) => `History of ${c.topicName}`, politics: (c: any) => `Politics of ${c.topicName}`, economy: (c: any) => `Economy of ${c.topicName}`, foreign: (c: any) => `Foreign relations of ${c.topicName}` };
  const boxes = await infoboxes(countryBases.map((c) => c.wiki));
  await resolveLeaders(boxes);
  const text = await articles(countryBases.flatMap((c) => Object.values(topics).map((f) => f(c))), 1300);
  const imgs = await images(Object.entries(text).filter(([t]) => !countryBases.some((c) => c.wiki === t)).flatMap(([, a]) => (a.image ? [a.image] : [])));
  const countries = Object.fromEntries(countryBases.map((c) => [c.iso3, {
    ...countryFacts(boxes[c.wiki] ?? {}),
    ...Object.fromEntries(Object.entries(topics).flatMap(([k, f]) => (text[f(c)] ? [[k, text[f(c)]]] : []))),
  }]));
  await save("data/countries.json", { retrieved, countries, images: imgs });
}
