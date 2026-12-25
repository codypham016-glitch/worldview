import { firstSentences } from "@/lib/text";
import { publisherAlias } from "@/content/sources";
import type { HubSlug } from "@/content/types";
import { describe, expect, it } from "vitest";
import { publishers } from "@/content/sources";
import { confidentHubs, classify } from "@/lib/classify";
import { parseFeed, reusablePhoto } from "@/lib/feeds";
import { formatTicks, formatValue } from "@/lib/format";
import { untex } from "@/lib/public-data";
import { cleanIntro, creditName, readableCaption } from "@/lib/text";

const nasa = publishers.find((p) => p.id === "nasa")!, bbc = publishers.find((p) => p.id === "bbc")!;
const photo = (credit: string, attrs = "", alt = "The rocket on its launch pad") =>
  `<figure><img src="https://www.nasa.gov/wp-content/uploads/a.jpg?w=2048" width="2048" height="1365" alt="${alt}" ${attrs}/><figcaption>Text</figcaption><div>Credit: ${credit}</div></figure>`;

describe("photographs from publisher feeds", () => {
  it("uses a photograph only when the publisher allows reuse and holds all the rights", () => {
    expect(reusablePhoto(photo("NASA/Bill Ingalls"), nasa, "https://www.nasa.gov/x")).toMatchObject({ artist: "NASA/Bill Ingalls", page: "https://www.nasa.gov/x", width: 960, height: 640 });
    expect(reusablePhoto(photo("NASA/Bill Ingalls"), bbc, "https://www.bbc.co.uk/x")).toBeUndefined();
    expect(reusablePhoto(photo("NASA, ESA and J. Doe"), nasa, "https://www.nasa.gov/x")).toBeUndefined();
    expect(reusablePhoto(photo("SpaceX"), nasa, "https://www.nasa.gov/x")).toBeUndefined();
  });
  it("skips drawings and pictures hosted elsewhere", () => {
    expect(reusablePhoto(photo("NASA", "", "Artist's concept of a planet"), nasa, "https://www.nasa.gov/x")).toBeUndefined();
    expect(reusablePhoto(photo("NASA").replace("www.nasa.gov", "example.org"), nasa, "https://www.nasa.gov/x")).toBeUndefined();
  });
});

it("cleans emoji and pasted menus out of feed text", () => {
  const read = (title: string, description: string) => parseFeed(`<rss><channel><item><title>${title}</title><link>https://www.bbc.co.uk/news/1</link><description>${description}</description><pubDate>Thu, 24 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>`, bbc, [], Date.parse("2026-12-24T12:00:00Z"))[0]!;
  expect(read("🚀 Launch day ❤️", "A launch")).toMatchObject({ title: "Launch day", summary: "A launch" });
  expect(read("Sky", "Today's APOD Archive Submissions Index").summary).toBe("");
});

it("keeps symbols and drops markup from abstracts", () => {
  expect(untex("mass $\\leq 20\\,M_{\\odot}$ and \\textit{Kepler} data")).toBe("mass ≤ 20 M ☉ and Kepler data");
});

describe("image captions", () => {
  it("drops captions most readers cannot read and notes about files", () => {
    expect(readableCaption("東京駅の丸の内駅舎。")).toBeUndefined();
    expect(readableCaption("Derived from File:1907 Panic.png")).toBeUndefined();
    expect(readableCaption("Tokyo Station, 東京.")).toBe("Tokyo Station, 東京");
    expect(readableCaption("Depicted person: Marie Curie")).toBe("Marie Curie");
  });
});

it("removes a native name that only repeats the title", () => {
  expect(cleanIntro("The foreign relations of Japan (日本の国際関係, Nihon no kokusai kankei) are handled")).toBe("The foreign relations of Japan are handled");
  expect(cleanIntro("It covers about 603,628 km2 of land")).toBe("It covers about 603,628 km² of land");
  expect(cleanIntro("The treaty (1951, in force 1952) ended")).toBe("The treaty (1951, in force 1952) ended");
});

describe("image credits", () => {
  it("keeps the name and drops the home town and stray punctuation", () => {
    expect(creditName("Alexander Hatley from Spring, Texas, USA")).toBe("Alexander Hatley");
    expect(creditName("Ecrusized , influenced by user Rr016 .")).toBe("Ecrusized, influenced by user Rr016");
    expect(creditName("United Nations.")).toBe("United Nations");
    expect(creditName("w:en:Kleptosquirrel ( talk | contribs )")).toBe("Kleptosquirrel");
    expect(creditName("Borb , modified by User:Di (they-them)")).toBe("Borb, modified by Di (they-them)");
    expect(creditName("EC09-1973_European_Community_map.svg : Kolja21 derivative work: Kolja21 ( talk )")).toBe("EC09-1973_European_Community_map.svg : Kolja21 derivative work: Kolja21");
    expect(creditName("Saudi Press Agency (SPA)")).toBe("Saudi Press Agency (SPA)");
    expect(creditName("John Smith Jr.")).toBe("John Smith Jr.");
  });
});

describe("number labels", () => {
  it("shows percentages at one precision", () => {
    expect([121.5, 4, -0.01].map((v) => formatValue(v, "percent"))).toEqual(["121.5%", "4.0%", "0.0%"]);
  });
  it("uses whole numbers on an axis unless a step falls between them", () => {
    expect(formatTicks([0, 5, 10], "percent")).toEqual(["0%", "5%", "10%"]);
    expect(formatTicks([0, 2.5, 5], "percent")).toEqual(["0.0%", "2.5%", "5.0%"]);
  });
});

describe("subject keywords", () => {
  it("does not file conflict and family news under business or neuroscience", () => {
    expect(classify("Israeli strike kills five in the West Bank").hubs).not.toContain("business");
    expect(classify("Family donates Christmas tree in memory of mum").subtopics).not.toContain("neuroscience");
    expect(classify("US strikes on alleged drug traffickers kill three").hubs).not.toContain("science");
    expect(classify("Rocket fire from Lebanon hits a military compound").hubs).not.toContain("science");
    expect(classify("Bill Gates says the party is a historic moment").hubs).not.toContain("politics");
    expect(classify("Scientists report a clinical trial of a new cancer drug").subtopics).toContain("medical-research");
    expect(classify("Railway workers vote for a pay strike as wages stagnate").hubs).toContain("business");
  });
});

describe("subject labels", () => {
  const label = (title: string, hubs: HubSlug[], countries: string[] = [], summary = "", only?: HubSlug) => confidentHubs([{ title, summary, hubs, countries, only }])[0] ?? "other";
  it("does not trust a publisher's section on its own", () => {
    expect(label("The NHS staff working a Christmas shift", ["science"], ["GBR"])).not.toBe("science");
    expect(label("Floods in Kinshasa leave dozens dead", ["science"], ["COD"], "Heavy rain swept through the capital, which scientists link to climate change.")).toBe("global-affairs");
    expect(label("OpenAI resuming internal use of AI model that planned wedding", ["politics"], [], "", "politics")).toBe("technology");
    expect(label("The family who moved off grid", ["business"])).toBe("other");
  });
  it("keeps a clear subject and the section of a single-subject publisher", () => {
    expect(label("Senate passes spending bill", ["politics"], ["USA"])).toBe("politics");
    expect(label("Spider bites in the spotlight", ["science"], [], "", "science")).toBe("science");
    expect(label("Kishan hits 82 as India beat Sri Lanka to seal T20 series", [], ["IND", "LKA"])).toBe("other");
  });
  it("names each publisher once", () => {
    expect(["DW", "Deutsche Welle", "BBC", "BBC News", "Reuters"].map(publisherAlias)).toEqual(["Deutsche Welle", "Deutsche Welle", "BBC News", "BBC News", "Reuters"]);
  });
});

it("keeps the first sentences whole, past initials and short titles", () => {
  const text = "The U.S. Congress meets in Washington, D.C. It has two chambers. Each state sends two senators.";
  expect(firstSentences("France is a country. Its capital is Paris. It borders Spain.")).toBe("France is a country. Its capital is Paris.");
  expect(firstSentences(text, 1)).toContain("The U.S. Congress meets in Washington, D.C.");
  expect(firstSentences("Only one sentence here.")).toBe("Only one sentence here.");
  expect(firstSentences(Array(200).fill("word").join(" ")).split(" ")).toHaveLength(110);
});
