import { expect, it } from "vitest";
import { filePhotos } from "@/lib/pictures";

const shown = (title: string, ...countries: string[]) => filePhotos({ title, countries }).map((p) => p.of);

it.each([
  ["Trump says he will approve crackdown on AI chips", ["USA"], "Donald Trump"],
  ["Why Trump wants a deal", ["USA"], "Donald Trump"],
  ["US President Donald Trump’s tariff plan", ["USA"], "Donald Trump"],
  ["Exclusive: Musk to leave", [], "Elon Musk"],
  ["Bangladesh’s Sheikh Hasina says she will return", ["BGD"], "Sheikh Hasina"],
  ["Pope Leo XIV prays for peace", [], "Pope Leo XIV"],
  ["Mitsotakis calls an election", ["GRC"], "Kyriakos Mitsotakis"],
  ["US Supreme Court hears tariff case", ["USA"], "United States Supreme Court Building"],
] as const)("shows whoever the headline names: %s", (title, countries, who) => {
  expect(shown(title, ...countries)[0]).toBe(who);
});

it.each([
  ["Eric Trump opens a hotel", ["USA"]],
  ["Donald Trump Jr visits Greenland", ["USA"]],
  ["Trump Tower evacuated", ["USA"]],
  ["First lady Trump lights the tree", ["USA"]],
  ["Manny Machado hits two home runs", ["USA"]],
  ["Vance Boelter pleads guilty", ["USA"]],
  ["Prince William County votes on data centers", ["USA"]],
  ["Pope Leo XIII and the rights of workers", []],
  ["Storm to hit Saint Vincent on Friday", ["VCT"]],
  ["Mitsotakis named in a report", ["CYP"]],
])("shows nobody when the name is someone or something else's: %s", (title, countries) => {
  expect(shown(title, ...countries)).toEqual([]);
});

it.each([
  ["Brazil’s Supreme Court rules on Bolsonaro’s sentence", ["BRA"], "United States Supreme Court Building"],
  ["Texas Supreme Court blocks the law", ["USA"], "United States Supreme Court Building"],
  ["Congress party wins in Kerala", ["IND"], "United States Capitol"],
  ["Congress leaders meet US envoy", ["IND", "USA"], "United States Capitol"],
  ["Africa CDC warns of mpox spread", ["USA", "COD"], "Centers for Disease Control and Prevention"],
])("never shows a US building for another country's body: %s", (title, countries, building) => {
  expect(shown(title, ...countries)).not.toContain(building);
});
