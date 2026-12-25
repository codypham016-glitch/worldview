// Usage: BASE=http://localhost:3000 node tests/e2e/smoke.mjs [links|pages|flows]
// links: every internal link reachable from the homepage answers 200. News pages change daily and each one reads
//        an outside source, so a sample of them is opened instead of all.
// pages: representative pages have no overflow, script errors or accessibility violations.
// flows: menus, search, saving, following, theme and charts work.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const BASE = process.env.BASE ?? "http://localhost:3000";
const parts = process.argv.slice(2).length ? process.argv.slice(2) : ["links", "pages", "flows"];
const failures = [];
const fail = (m) => { failures.push(m); console.log(`FAIL ${m}`); };

async function links() {
  const seen = new Map([["/", "start"]]);
  const anchors = new Map();
  const ids = new Map();
  const queue = ["/"];
  // Filter combinations are endless, so each path is followed with at most a few query strings.
  const perPath = new Map();
  const NEWS = /^\/(event|developing|story)\//;
  const work = async () => {
    while (queue.length) {
      const path = queue.shift();
      const r = await fetch(BASE + path, { redirect: "manual" }).catch((e) => ({ status: String(e), headers: new Headers(), text: async () => "" }));
      if (r.status !== 200) { fail(`${path} returned ${r.status} (linked from ${seen.get(path)})`); continue; }
      if (!(r.headers.get("content-type") ?? "").includes("text/html")) continue;
      const html = await r.text();
      ids.set(path, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
      for (const [, raw] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
        const href = raw.replace(/&amp;/g, "&");
        if (!href.startsWith("/") && !href.startsWith("#")) continue;
        const url = new URL(href, BASE + path);
        const next = url.pathname + url.search;
        if (url.hash) anchors.set(`${next}${url.hash}`, path);
        if (seen.has(next)) continue;
        const kind = url.pathname.match(NEWS)?.[0] ?? url.pathname;
        const n = perPath.get(kind) ?? 0;
        if ((url.search || kind !== url.pathname) && n >= 6) continue;
        perPath.set(kind, n + 1);
        seen.set(next, path);
        queue.push(next);
      }
    }
  };
  // Keep workers alive while others may still add links.
  let active = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (;;) {
      if (queue.length) { active++; await work(); active--; } else if (active) await new Promise((r) => setTimeout(r, 40)); else return;
    }
  }));
  for (const [target, from] of anchors) {
    const [path, id] = target.split("#");
    if (ids.has(path) && !ids.get(path).has(decodeURIComponent(id))) fail(`${target} has no such section (linked from ${from})`);
  }
  console.log(`links: ${seen.size} pages, ${anchors.size} section links`);
}

const PAGES = ["/", "/live", "/live?country=UKR&kind=major", "/explore", "/explore/politics", "/explore/global-affairs", "/explore/business", "/explore/technology", "/explore/science", "/explore/science/neuroscience",
  "/history", "/history/federal-reserve", "/history/united-nations/rwanda-and-srebrenica", "/history/then-and-now", "/map", "/country/jpn", "/country/tuv", "/research", "/research/papers", "/research/models", "/research/data", "/research/data/gdp?country=JPN", "/research/explainers/federal-reserve",
  "/economy", "/elections", "/profiles", "/profiles/nvidia", "/profiles/marie-curie", "/following", "/saved", "/search?q=Japan", "/search?q=zzzzqq", "/how-it-works", "/sources", "/sources/images", "/corrections", "/about", "/no-such-page"];

function playwright() {
  const require = createRequire(import.meta.url);
  try { return require("playwright"); } catch { return createRequire("/opt/node22/lib/node_modules/")("playwright"); }
}

async function withBrowser(run) {
  const browser = await playwright().chromium.launch();
  try { await run(browser); } finally { await browser.close(); }
}

async function pages() {
  const axe = readFileSync(new URL("../../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
  // One story page of each kind, taken from what is live now.
  const live = await (await fetch(`${BASE}/live`)).text();
  const extra = [/href="(\/developing\/[^"#]+)"/, /href="(\/event\/[^"#]+)"/, /href="(\/story\/[^"#]+)"/].flatMap((re) => live.match(re)?.[1] ?? []);
  const topic = await (await fetch(`${BASE}/history/federal-reserve`)).text();
  const jobs = [...PAGES, ...extra, topic.match(/href="(\/history\/federal-reserve\/[^"#]+)"/)?.[1]].filter(Boolean)
    .flatMap((p, i) => [{ p, width: 1360, theme: i % 2 ? "dark" : "light" }, { p, width: 375, theme: i % 2 ? "light" : "dark" }]);
  const total = jobs.length;
  await withBrowser(async (browser) => {
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let job; (job = jobs.shift()); ) {
        const { p, width, theme } = job;
        const at = `${p} at ${width}px ${theme}`;
        const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
        await page.addInitScript((t) => localStorage.setItem("worldview.theme", t), theme);
        page.on("pageerror", (e) => fail(`${at}: script error ${e.message}`));
        page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) fail(`${at}: console ${m.text().slice(0, 200)}`); });
        await page.goto(BASE + p, { waitUntil: "load" });
        await page.waitForTimeout(500);
        const over = await page.evaluate(() => { const w = document.documentElement.clientWidth; return document.documentElement.scrollWidth > w ? [...document.querySelectorAll("main *")].filter((e) => e.getBoundingClientRect().right > w + 1 && !e.closest(".table-wrap, .onpage, .front-subjects")).slice(0, 3).map((e) => `${e.tagName}.${e.className}`) : null; });
        if (over) fail(`${at}: wider than the screen: ${over.join(", ")}`);
        if ((await page.locator("h1").count()) !== 1) fail(`${at}: ${await page.locator("h1").count()} main headings`);
        await page.evaluate(axe);
        const found = await page.evaluate(() => window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }).then((r) => r.violations.map((v) => `${v.id} x${v.nodes.length}: ${v.nodes[0].target.join(" ")} | ${v.nodes[0].any[0]?.message ?? v.nodes[0].all[0]?.message ?? v.help}`)));
        for (const v of found) fail(`${at}: ${v}`);
        await page.close();
      }
    }));
  });
  console.log(`pages: ${total} page views checked`);
}

async function flows() {
  await withBrowser(async (browser) => {
    const check = async (name, run) => {
      const context = await browser.newContext({ viewport: { width: 1360, height: 900 }, reducedMotion: "reduce" });
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      try { await run(page); console.log(`ok ${name}`); } catch (e) { fail(`${name}: ${String(e.message).split("\n").slice(0, 3).join(" ")} (at ${page.url()})`); }
      await context.close();
    };
    const expect = (ok, message) => { if (!ok) throw new Error(message); };
    await check("search suggestions open a country by keyboard", async (page) => {
      await page.goto(BASE); await page.getByRole("button", { name: "Search", exact: true }).first().click(); const box = page.getByRole("combobox").first(); await box.fill("Japan");
      await page.getByRole("option").first().waitFor(); await box.press("ArrowDown"); await box.press("Enter"); await page.waitForURL("**/country/jpn");
    });
    await check("search page answers a question", async (page) => {
      await page.goto(`${BASE}/search?q=${encodeURIComponent("How has AI developed since 2010?")}`);
      expect(await page.getByRole("link", { name: /history of artificial intelligence|artificial intelligence/i }).count(), "no AI timeline in results");
    });
    await check("saving keeps a page and removing clears it", async (page) => {
      await page.goto(`${BASE}/country/jpn`); await page.getByRole("button", { name: "Save", exact: true }).click(); await page.getByRole("button", { name: "Saved", exact: true }).waitFor();
      await page.goto(`${BASE}/saved`); await page.getByRole("link", { name: "Japan" }).waitFor(); await page.getByRole("button", { name: /Remove/ }).click(); await page.getByText("No saved research yet").waitFor();
    });
    await check("following shows reports", async (page) => {
      await page.goto(`${BASE}/following`); await page.getByRole("button", { name: "World", exact: true }).click();
      await page.getByRole("button", { name: /Unfollow/ }).waitFor(); await page.getByText("Checking for reports").waitFor({ state: "detached" });
      await page.getByText("You follow World").first().waitFor();
    });
    await check("a story opens its briefing and can be followed", async (page) => {
      const live = await (await fetch(`${BASE}/live`)).text(), href = live.match(/href="(\/story\/[^"#]+)"/)?.[1]; expect(href, "no story on the live page");
      await page.goto(BASE + href); const part = page.locator(".folds-list details").first();
      if (await part.count()) { await part.locator("summary").click(); expect(await part.evaluate((d) => d.open), "the briefing did not open"); }
      // The page's opening line and its coverage section must name the same first report.
      const top = await page.locator("span", { hasText: /^First report/ }).locator("time").first().getAttribute("datetime"), said = await page.locator(".support time").first().getAttribute("datetime");
      expect(top === said, `the first report is ${top} at the top and ${said} under coverage`);
      await page.getByRole("button", { name: /^Follow / }).click(); await page.goto(`${BASE}/following`); await page.getByRole("heading", { name: "Stories" }).first().waitFor();
    });
    await check("explore menu opens a subject and closes with Escape", async (page) => {
      await page.goto(BASE); const btn = page.getByRole("button", { name: "Explore" }); await btn.click(); await page.keyboard.press("Escape"); expect((await btn.getAttribute("aria-expanded")) === "false", "menu stayed open");
      await btn.click(); await page.locator("#site-topics").getByRole("link", { name: "Science" }).click(); await page.waitForURL("**/explore/science");
    });
    await check("top stories change with the arrows and never by themselves", async (page) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(BASE);
      const slides = page.locator(".slide"), n = await slides.count();
      if (n < 2) return;
      const on = () => slides.evaluateAll((all) => all.findIndex((s) => s.dataset.on === "true"));
      const moving = await page.locator(".rotator").evaluate((r) => r.getAnimations({ subtree: true }).length);
      expect(moving === 0, "something in the top stories moves by itself");
      const next = page.getByRole("button", { name: "Next story" }), back = page.getByRole("button", { name: "Previous story" });
      await next.click(); expect((await on()) === 1, "Next did not show the second story");
      expect((await page.locator(".slide:not([inert])").count()) === 1, "a hidden story can still be reached");
      await back.focus(); await page.keyboard.press("Enter"); expect((await on()) === 0, "Previous did not go back with the keyboard");
      await back.click(); expect((await on()) === n - 1, "Previous on the first story did not show the last");
      await page.waitForTimeout(10_000); expect((await on()) === n - 1, "the story changed by itself");
    });
    await check("saved and following are one step away", async (page) => {
      await page.goto(BASE); await page.locator(".site-header nav").getByRole("link", { name: "Saved" }).first().click(); await page.waitForURL("**/saved"); await page.locator(".tabs").getByRole("link", { name: "Following" }).click(); await page.waitForURL("**/following");
    });
    await check("the current tab stays readable on a phone", async (page) => {
      await page.setViewportSize({ width: 375, height: 800 }); await page.goto(`${BASE}/following`);
      const mark = await page.locator(".tabs a[aria-current]").first().evaluate((a) => parseFloat(getComputedStyle(a, "::after").height)); expect(mark <= 4, `the underline is ${mark}px tall and covers the tab`);
    });
    await check("theme choice lasts", async (page) => {
      await page.goto(BASE); const before = await page.evaluate(() => document.documentElement.dataset.theme); await page.getByRole("button", { name: /Use (dark|light) theme/ }).click(); await page.reload();
      expect((await page.evaluate(() => document.documentElement.dataset.theme)) !== before, "theme reset after reload");
    });
    await check("chart range and table work", async (page) => {
      await page.goto(`${BASE}/research/data/gdp`); const path = page.locator(".chart svg path[stroke]").first(); await path.waitFor(); const before = await path.getAttribute("d");
      await page.getByRole("button", { name: "10Y, 10 years", exact: true }).first().click(); await page.waitForTimeout(200); expect((await path.getAttribute("d")) !== before, "line did not change");
    });
    await check("map ranking follows the region", async (page) => {
      await page.goto(`${BASE}/map`); await page.getByLabel("Show").selectOption({ label: "Child mortality" }); await page.getByLabel("Region").selectOption({ label: "Europe" });
      await page.getByText("has the highest figure in Europe").waitFor();
    });
    await check("atlas finds a country, turns and opens its profile", async (page) => {
      await page.goto(`${BASE}/map`); await page.locator(".map-stage path.land").first().waitFor();
      await page.getByLabel("Find a country").fill("Kenya"); await page.locator(".picked h3", { hasText: "Kenya" }).waitFor();
      const shape = () => page.locator(".map-stage .graticule").getAttribute("d"); const before = await shape(); await page.getByRole("button", { name: "Turn the globe east" }).click(); expect((await shape()) !== before, "the globe did not turn");
      await page.getByRole("button", { name: "Flat map" }).click(); await page.locator(".map-stage .graticule").waitFor({ state: "detached" });
      await page.getByRole("link", { name: "View country profile" }).click(); await page.waitForURL("**/country/ken");
    });
    await check("search remembers what was asked", async (page) => {
      await page.goto(`${BASE}/search`); await page.getByRole("combobox").last().fill("Kenya economy"); await page.getByRole("combobox").last().press("Enter"); await page.waitForURL(/q=Kenya/);
      await page.goto(`${BASE}/search`); await page.locator(".recent").getByRole("link", { name: "Kenya economy" }).waitFor();
    });
    await check("then and now recalculates", async (page) => {
      await page.goto(`${BASE}/history/then-and-now`); const first = page.locator("table.compare").first(); const before = await first.innerText(); await page.getByLabel("Place").selectOption("JPN"); for (let i = 0; i < 100 && (await first.innerText()) === before; i++) await page.waitForTimeout(100); expect((await first.innerText()) !== before, "figures did not change");
    });
    await check("live filters narrow the list", async (page) => {
      await page.goto(`${BASE}/live`); const count = async () => Number((await page.locator("#feed [role=status]").innerText()).match(/^[\d,]+/)?.[0].replace(",", "")); const all = await count(); expect(all > 0, "the list was empty");
      await page.locator(".filter-fold > summary").click(); await page.getByLabel("Subject", { exact: true }).selectOption("science"); await page.getByRole("button", { name: "Apply" }).click(); await page.waitForURL(/subject=science/); const some = await count(); expect(some < all, `${some} of ${all}`);
    });
    await check("mobile menu opens, links and closes with Escape", async (page) => {
      await page.setViewportSize({ width: 375, height: 800 }); await page.goto(BASE); const btn = page.getByRole("button", { name: "Menu" }); await btn.click(); await page.locator("#site-menu").getByRole("link", { name: "Timelines" }).waitFor();
      await page.keyboard.press("Escape"); expect((await btn.getAttribute("aria-expanded")) === "false", "menu stayed open"); await btn.click(); await page.locator("#site-menu").getByRole("link", { name: "Timelines" }).click(); await page.waitForURL("**/history");
    });
  });
}

const run = { links, pages, flows };
for (const p of parts) await run[p]();
console.log(failures.length ? `\n${failures.length} problems` : "\nAll checks passed");
process.exit(failures.length ? 1 : 0);
