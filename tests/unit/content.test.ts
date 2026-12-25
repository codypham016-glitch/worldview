import { profileChecks } from "@/content/profile-checks";
import { describe, expect, it } from "vitest";
import { checks } from "@/content/checks";
import { corrections, LOG_OPENED } from "@/content/corrections";
import { elections, STATE_NAMES } from "@/content/elections";
import { explainers } from "@/content/explainers";
import { allSubtopics, hubs } from "@/content/hubs";
import { countryIndicators, usIndicators } from "@/content/indicators";
import { models, papers } from "@/content/library";
import { profiles } from "@/content/profiles";
import { publishers } from "@/content/sources";
import { timelines } from "@/content/timelines";
import { articleFor, countries, imageFor, indicatorData, site } from "@/lib/snapshot";

const profileSlugs = new Set(profiles.map((p) => p.slug));
const subtopicSlugs = new Set(allSubtopics.map((t) => t.slug));
const unique = (xs: string[]) => expect(xs.filter((x, i) => xs.indexOf(x) !== i)).toEqual([]);

describe("content links", () => {
  it("has unique slugs", () => {
    unique(profiles.map((p) => p.slug)); unique(allSubtopics.map((t) => t.slug)); unique(timelines.map((t) => t.slug)); unique(papers.map((p) => p.slug));
    for (const t of timelines) unique(t.events.map((e) => e.slug));
  });
  it("points only at profiles, subtopics and timelines that exist", () => {
    const bad: string[] = [];
    for (const t of timelines) {
      for (const p of [...t.profiles, ...t.events.flatMap((e) => e.people ?? [])]) if (!profileSlugs.has(p)) bad.push(`${t.slug} -> profile ${p}`);
      for (const s of t.subtopics) if (!subtopicSlugs.has(s)) bad.push(`${t.slug} -> subtopic ${s}`);
      for (const r of t.related) if (!timelines.some((x) => x.slug === r)) bad.push(`${t.slug} -> timeline ${r}`);
    }
    for (const x of explainers) for (const p of x.profiles) if (!profileSlugs.has(p)) bad.push(`${x.slug} -> profile ${p}`);
    for (const p of profiles) for (const s of p.tags) if (!subtopicSlugs.has(s)) bad.push(`${p.slug} -> subtopic ${s}`);
    for (const p of papers) for (const s of p.tags) if (!subtopicSlugs.has(s)) bad.push(`${p.slug} -> subtopic ${s}`);
    for (const m of models) if (m.profile && !profileSlugs.has(m.profile)) bad.push(`${m.name} -> profile ${m.profile}`);
    const known = [...countryIndicators, ...usIndicators].map((i) => i.slug);
    for (const x of explainers) for (const i of x.indicators ?? []) if (!known.includes(i)) bad.push(`${x.slug} -> indicator ${i}`);
    expect(bad).toEqual([]);
  });
  it("has background text for every event, profile and subtopic", () => {
    const wanted = [...timelines.flatMap((t) => [t.wiki, ...t.events.map((e) => e.wiki)]), ...profiles.map((p) => p.wiki), ...allSubtopics.map((t) => t.wiki)];
    expect(wanted.filter((w) => (articleFor(w)?.intro.length ?? 0) < 80)).toEqual([]);
  });
  it("uses valid dates and gives every subtopic at least one profile, timeline or paper", () => {
    for (const e of timelines.flatMap((t) => t.events)) {
      expect(e.date).toMatch(/^\d{4}(-\d\d(-\d\d)?)?$/);
      if (e.end) expect(e.end >= e.date.slice(0, e.end.length)).toBe(true);
    }
    const bare = allSubtopics.filter((t) => !profiles.some((p) => p.tags.includes(t.slug)) && !timelines.some((x) => x.subtopics.includes(t.slug)) && !papers.some((p) => p.tags.includes(t.slug)));
    expect(bare.map((b) => b.slug)).toEqual([]);
  });
  it("uses only secure links to outside sources", () => {
    const urls = [...papers.map((p) => p.url), ...publishers.flatMap((p) => [p.home, ...p.feeds.map((f) => f.url)]), ...hubs.flatMap((h) => h.references.map((r) => r.url)), ...models.map((m) => m.link.url)];
    expect(urls.filter((u) => !u.startsWith("https://"))).toEqual([]);
  });
});

it("credits every image with an author and licence", () => {
  for (const [file, i] of Object.entries(site.images)) {
    expect(i.license, file).toBeTruthy(); expect(i.artist, file).toBeTruthy(); expect(i.page, file).toMatch(/^https:/);
    expect(i.license, file).not.toMatch(/fair use|non-free|all rights/i);
  }
  expect(imageFor("Apollo 11")).toBeTruthy();
});

describe("elections", () => {
  it.each(elections.map((e) => [e.year, e] as const))("%i: state electors add up to the official totals", (_, e) => {
    expect(Object.keys(e.electors).sort()).toEqual(Object.keys(STATE_NAMES).sort());
    expect(Object.values(e.electors).reduce((a, b) => a + b)).toBe(538);
    let dem = 0;
    for (const [state, n] of Object.entries(e.electors)) {
      const split = e.split?.[state]; const won = e.demStates.includes(state);
      dem += won ? n - (split?.to === "R" ? split.count : 0) : split?.to === "D" ? split.count : 0;
    }
    // Pledged electors. Where some voted otherwise, a note explains the difference.
    const pledged = { 2016: 232, 2004: 252, 2000: 267 }[e.year] ?? e.democrat.electors;
    expect(dem).toBe(pledged);
    if (pledged !== e.democrat.electors) expect(e.note).toBeTruthy();
  });
});

describe("country data", () => {
  it("covers 193 UN members plus Palestine, the Vatican, Taiwan and Kosovo", () => {
    expect(countries.filter((c) => c.unMember)).toHaveLength(193);
    expect(countries.filter((c) => !c.unMember).map((c) => c.iso3).sort()).toEqual(["PSE", "TWN", "VAT", "XKX"]);
  });
  it("has text, government and leaders for nearly all, without leaking markup", () => {
    expect(countries.filter((c) => !c.overview).map((c) => c.name)).toEqual([]);
    expect(countries.filter((c) => c.leaders.length === 0).length).toBeLessThan(8);
    for (const c of countries) for (const v of [c.government, c.legislature, ...c.leaders.flatMap((l) => [l.title, l.name])]) expect(v, c.name).not.toMatch(/\{\{|\}\}|\[\[|\]\]|<|\|/);
  });
  it("has plausible indicator values", () => {
    const pop = indicatorData.series["SP.POP.TOTL"]!;
    expect(pop.IND!.at(-1)![1]).toBeGreaterThan(1.4e9);
    const [y, gdp] = indicatorData.series["NY.GDP.MKTP.CD"]!.USA!.at(-1)!;
    expect(y).toBeGreaterThanOrEqual(2024); expect(gdp).toBeGreaterThan(2.8e13);
  });
});

describe("profile checks", () => {
  it("name a real profile and a source that is not Wikipedia", () => {
    for (const [slug, c] of Object.entries(profileChecks)) {
      expect(profiles.find((p) => p.slug === slug), slug).toBeDefined();
      expect(new URL(c.source.url).hostname, slug).not.toMatch(/wikipedia/);
    }
  });
});

describe("checks against original sources", () => {
  it("belong to events that exist and never rest on Wikipedia", () => {
    const events = new Set(timelines.flatMap((t) => t.events.map((e) => `${t.slug}/${e.slug}`)));
    expect(Object.keys(checks).filter((k) => !events.has(k))).toEqual([]);
    for (const [k, c] of Object.entries(checks)) {
      expect(c.on, k).toMatch(/^\d{4}-\d\d-\d\d$/);
      for (const s of [c.source, ...(c.also ?? [])]) { expect(s.url, k).toMatch(/^https:/); expect(s.url, k).not.toMatch(/wikipedia\.org/); }
      expect(c.open ?? "", k).not.toMatch(/\.$/);
    }
  });
  it("lists every correction with its page and both versions", () => {
    for (const c of corrections) { expect(c.date >= LOG_OPENED).toBe(true); expect(c.page.href).toMatch(/^\//); expect(c.was).not.toBe(c.now); }
  });
});
