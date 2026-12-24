import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { publishers } from "@/content/sources";
import { countriesIn, classify } from "@/lib/classify";
import { clusterArticles, rankClusters } from "@/lib/cluster";
import { developingStories, leadingStories, parseCurrentEvents } from "@/lib/current-events";
import { canonicalUrl, parseFeed } from "@/lib/feeds";
import { parseArxiv, parseFredCsv } from "@/lib/public-data";
import { parseElectionCalendar } from "@/lib/wikipedia";

const day = parseCurrentEvents(readFileSync("tests/fixtures/current-events-2026-12-22.txt", "utf8"), "2026-12-22");

describe("Current Events portal", () => {
  it("keeps every entry's citation, category and topic path", () => {
    const e = day.find((x) => x.text.includes("Sanaa"))!;
    expect(e.category).toBe("Armed conflicts and attacks");
    expect(e.topics.map((t) => t.label)).toEqual(["Middle Eastern crisis", "Yemeni civil war", "Houthi–Saudi conflict"]);
    expect(e.sources[0]).toEqual({ publisher: "Reuters", url: expect.stringContaining("https://www.reuters.com/") });
  });
  it("does not carry topics from one branch into the next", () => {
    const e = day.find((x) => x.text.includes("Senegal"))!;
    expect(e.category).toBe("Business and economy");
    expect(e.topics.map((t) => t.label)).toEqual(["Senegal hidden debt scandal"]);
  });
  it("reads several citations and language notes", () => {
    const e = day.find((x) => x.text.startsWith("Two people are killed"))!;
    expect(e.sources.map((s) => s.publisher)).toEqual(["The Daily Star", "Dhaka Tribune"]);
  });
  it("never shows an uncited claim or raw markup", () => {
    expect(day.length).toBeGreaterThan(10);
    for (const e of day) {
      expect(e.sources.length).toBeGreaterThan(0);
      expect(e.text).not.toMatch(/\[\[|\]\]|\{\{|\}\}|'''|<ref|https?:/);
    }
  });
});

it("builds developing stories and does not repeat nested ones", () => {
  const again = day.map((e) => ({ ...e, id: `${e.id}b`, date: "2026-12-21" }));
  const stories = developingStories([...day, ...again]);
  const bd = stories.find((s) => s.article === "2026 Bangladesh political violence")!;
  expect(bd.events).toHaveLength(6);
  expect([bd.first, bd.latest, bd.days]).toEqual(["2026-12-21", "2026-12-22", 2]);
  const lead = leadingStories(stories, "2026-12-22", 6);
  for (const a of lead) for (const b of lead) if (a !== b) expect(a.parents).not.toContain(b.article);
});

describe("feeds", () => {
  const bbc = publishers.find((p) => p.id === "bbc")!;
  const now = Date.parse("2026-12-24T12:00:00Z");
  it("reads RSS 2.0 with CDATA, entities and tracking parameters", () => {
    const [a, ...rest] = parseFeed(`<?xml version="1.0"?><rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><item><title><![CDATA[Leaders&#8217; talks on Ukraine &amp; Russia]]></title><description><![CDATA[<p>Officials met in <b>Geneva</b>.</p>]]></description><link>https://www.bbc.com/news/articles/abc?at_medium=RSS&amp;at_campaign=rss</link><pubDate>Thu, 24 Dec 2026 08:30:00 GMT</pubDate><dc:creator>A Reporter</dc:creator></item><item><title>No link</title></item></channel></rss>`, bbc, ["global-affairs"], now);
    expect(rest).toHaveLength(0);
    expect(a).toMatchObject({ title: "Leaders’ talks on Ukraine & Russia", summary: "Officials met in Geneva.", url: "https://www.bbc.com/news/articles/abc", published: "2026-12-24T08:30:00.000Z", author: "A Reporter", hubs: ["global-affairs"] });
    expect(a!.countries).toEqual(expect.arrayContaining(["UKR", "RUS"]));
  });
  it("reads RDF and Atom", () => {
    expect(parseFeed(`<rdf:RDF xmlns:rdf="r" xmlns:dc="d"><item rdf:about="x"><title>German budget vote</title><link>https://www.dw.com/en/a</link><dc:date>2026-12-23T10:00:00Z</dc:date></item></rdf:RDF>`, bbc, [], now)).toHaveLength(1);
    expect(parseFeed(`<feed xmlns="a"><entry><title type="html">Chip export rules</title><link rel="alternate" href="https://example.org/a"/><published>2026-12-23T10:00:00Z</published><updated>2026-12-24T10:00:00Z</updated><summary>Text</summary></entry></feed>`, bbc, [], now)[0]).toMatchObject({ url: "https://example.org/a", updated: "2026-12-24T10:00:00.000Z" });
  });
  it("labels opinion, rejects unsafe links and future dates", () => {
    const item = (link: string, date = "Thu, 24 Dec 2026 08:30:00 GMT") => parseFeed(`<rss><channel><item><title>T title</title><link>${link}</link><pubDate>${date}</pubDate></item></channel></rss>`, bbc, [], now);
    expect(item("https://www.theguardian.com/commentisfree/2026/x")[0]!.category).toBe("Opinion");
    expect(item("javascript:alert(1)")).toHaveLength(0);
    expect(item("https://a.org/x", "Thu, 31 Dec 2026 08:30:00 GMT")).toHaveLength(0);
    expect(canonicalUrl("https://a.org/x?id=3&utm_source=z#top")).toBe("https://a.org/x?id=3");
  });
});

describe("story grouping", () => {
  const mk = (title: string, publisher: string, hour: number, summary = "") => ({ ...parseFeed(`<rss><channel><item><title>${title}</title><description>${summary}</description><link>https://${publisher}.org/${encodeURIComponent(title)}</link><pubDate>2026-12-23T${String(hour).padStart(2, "0")}:00:00Z</pubDate></item></channel></rss>`, { ...publishers[0]!, id: publisher, name: publisher }, [], Date.parse("2026-12-25"))[0]! });
  const items = [
    mk("Landslide in Peru kills at least 23 in Puno", "a", 1, "Rescue teams search for the missing after heavy rain in Puno."),
    mk("Peru landslide: death toll rises in Puno region", "b", 4, "Heavy rain triggered the landslide, officials in Puno say."),
    mk("IMF approves $2 billion loan for Senegal", "a", 2, "The programme addresses hidden debt."),
    mk("Senegal secures IMF loan after hidden debt scandal", "c", 5, "The fund approved a three-year programme."),
    mk("Peru names new central bank chief", "c", 6, "The economist takes over in January."),
    mk("Central bank of Norway holds rates", "b", 7, "Policymakers cited inflation."),
  ];
  const clusters = clusterArticles(items);
  const of = (t: string) => clusters.find((c) => c.articles.some((a) => a.title.includes(t)))!;
  it("joins reports of the same event from different publishers", () => {
    expect(of("Landslide in Peru").publishers.sort()).toEqual(["a", "b"]);
    expect(of("IMF approves").publishers.sort()).toEqual(["a", "c"]);
  });
  it("keeps separate events apart even when they share a country or topic", () => {
    expect(of("central bank chief").articles).toHaveLength(1);
    expect(of("Norway").articles).toHaveLength(1);
  });
  it("uses the earliest report as a stable id and ranks shared stories first", () => {
    expect(of("Landslide in Peru").id).toBe(items[0]!.id);
    expect(rankClusters(clusters, Date.parse("2026-12-23T09:00:00Z"))[0]!.publishers.length).toBe(2);
  });
});

describe("country detection", () => {
  it("separates names that contain each other", () => {
    expect(countriesIn("Clashes in South Sudan")).toEqual(["SSD"]);
    expect(countriesIn("Floods hit Papua New Guinea and Equatorial Guinea")).toEqual(["PNG", "GNQ"]);
    expect(countriesIn("Nigeria and Niger reopen the border")).toEqual(["NGA", "NER"]);
  });
  it("avoids ordinary words and people", () => {
    expect(countriesIn("Michael Jordan told us about turkey dinners in New Mexico")).toEqual([]);
    expect(countriesIn("Ships in the South China Sea")).toEqual([]);
    expect(countriesIn("The IMF approves a US$2 billion loan for Senegal")).toEqual(["SEN"]);
  });
});

it("classifies headlines into subtopics", () => {
  expect(classify("Federal Reserve raises interest rates as inflation climbs").subtopics).toContain("inflation-interest-rates");
  expect(classify("Nvidia unveils new AI chips").hubs[0]).toBe("technology");
});

it("reads FRED, arXiv and the election calendar", () => {
  expect(parseFredCsv("observation_date,UNRATE\n2026-10-01,4.6\n2026-11-01,.\n2026-12-01,\n")).toEqual([["2026-10-01", 4.6]]);
  expect(parseArxiv(`<feed><entry><id>http://arxiv.org/abs/2612.00001v1</id><title>A
    study</title><summary>Text</summary><published>2026-12-01T00:00:00Z</published><author><name>A</name></author><author><name>B</name></author></entry></feed>`)[0]).toMatchObject({ title: "A study", url: "https://arxiv.org/abs/2612.00001", authors: "A, B", status: "Preprint" });
  const cal = parseElectionCalendar("==April==\n* 11 April: [[Elections in France|France]], [[2027 French presidential election|President]]\n==October==\n* 24 October:\n** [[Elections in Argentina|Argentina]], [[2027 Argentine general election|President and Senate]]\n==December==\n* December: [[Elections in Tunisia|Tunisia]], [[2027 Tunisian parliamentary election|Parliament]]\n==Unknown date==\n* [[Elections in Andorra|Andorra]], [[X|Parliament]]", 2027);
  expect(cal.map((c) => [c.date, c.country, c.iso3, c.contests])).toEqual([["11 April 2027", "France", "FRA", "President"], ["24 October 2027", "Argentina", "ARG", "President and Senate"], ["December 2027", "Tunisia", "TUN", "Parliament"]]);
});
