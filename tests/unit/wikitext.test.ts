import { describe, expect, it } from "vitest";
import { cleanIntro, inSentence } from "@/lib/text";
import { expandTemplates, parseInfobox, plainText, segmentsText, toSegments } from "@/lib/wikitext";

describe("plainText", () => {
  it("keeps link labels and drops references", () => {
    expect(plainText("[[Jensen Huang|Huang]] ([[President (corporate title)|president]] and CEO)<ref name=x>cite</ref>")).toBe("Huang (president and CEO)");
  });
  it("formats date templates without inventing precision", () => {
    expect(plainText("{{Start date and age|1993|4|5}}")).toBe("5 April 1993");
    expect(plainText("{{start date|2015|12}}")).toBe("December 2015");
    expect(plainText("{{Start date and age|df=y|1949}}")).toBe("1949");
  });
  it("joins list templates and line breaks", () => {
    expect(plainText("{{ubl|[[A]]|B|C}}")).toBe("A; B; C");
    expect(plainText("{{plainlist|\n* One\n* [[Two (x)|Two]]\n}}")).toBe("One; Two");
    expect(plainText("Alpha<br />Beta")).toBe("Alpha; Beta");
  });
  it("drops unknown templates instead of leaking markup", () => {
    expect(plainText("{{increase}} {{US$|130.5 billion}} {{mystery|x=1}}")).toBe("US$130.5 billion");
  });
});

it("reads infobox fields that contain pipes inside links and templates", () => {
  const box = parseInfobox("{{Short description|x}}\n{{Infobox country\n| common_name = Japan\n| leader_title1 = [[Emperor of Japan|Emperor]]\n| leader_name1 = {{nowrap|[[Naruhito]]}}\n| empty =\n}}\nText");
  expect(plainText(box.leader_title1!)).toBe("Emperor");
  expect(plainText(box.leader_name1!)).toBe("Naruhito");
  expect(box.empty).toBeUndefined();
});

it("splits prose into linked and plain runs", () => {
  const s = toSegments("The [[International Monetary Fund]] lends to [[Senegal]]ese banks in [[Dakar#History|the capital]].");
  expect(s.filter((x) => x.article).map((x) => x.article)).toEqual(["International Monetary Fund", "Senegal", "Dakar"]);
  expect(segmentsText(s)).toBe("The International Monetary Fund lends to Senegalese banks in the capital.");
});

it("writes measurements the way people read them", () => {
  expect(expandTemplates("{{convert|14500|sqkm|sqmi}} of forest")).toBe("14,500 square km of forest");
  expect(expandTemplates("{{convert|5|to|10|km|mi|abbr=on}}")).toBe("5 to 10 km");
  expect(expandTemplates("{{cvt|3.5|m}}")).toBe("3.5 metres");
});

it("removes what is left of pronunciation guides and nothing else", () => {
  expect(cleanIntro("Nvidia Corporation (, en-VID-ee-ə) is a company (founded 1993).")).toBe("Nvidia Corporation is a company (founded 1993).");
  expect(cleanIntro("Gregor Mendel (; German: [ˈmɛndl̩]; Czech: Řehoř Jan Mendel; 20 July 1822 – 6 January 1884) was")).toBe("Gregor Mendel (Czech: Řehoř Jan Mendel; 20 July 1822 – 6 January 1884) was");
  expect(cleanIntro("Alan Turing (; 23 June 1912 – 7 June 1954) was")).toBe("Alan Turing (23 June 1912 – 7 June 1954) was");
  expect(cleanIntro("Seychelles ( , ; French: [sɛʃɛl] or [seʃɛl]) is")).toBe("Seychelles is");
  expect(cleanIntro("Sputnik 1 (, Russian: Спутник-1, Satellite 1) was")).toBe("Sputnik 1 (Russian: Спутник-1, Satellite 1) was");
  expect(cleanIntro("GDP (US$ 4 trillion) and WTO-led talks (see 2020)")).toBe("GDP (US$ 4 trillion) and WTO-led talks (see 2020)");
  expect(inSentence("April and October")).toBe("April and October");
  expect(inSentence("Eight times a year")).toBe("eight times a year");
});
