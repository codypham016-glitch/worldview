import { describe, expect, it } from "vitest";
import { matchText, parseQuery, searchLibrary } from "@/lib/search";

describe("the example questions from the product plan", () => {
  it.each([
    ["What is happening in Taiwan?", "Taiwan", "/country/twn"],
    ["History of the Federal Reserve.", "Federal Reserve", "/history/federal-reserve"],
    ["How has AI developed since 2010?", "AI", "/history/artificial-intelligence"],
    ["2028 US presidential election", undefined, "/elections"],
    ["History of the European Union", "European Union", "/history/european-union"],
    ["Major developments in neuroscience", "neuroscience", "/explore/science/neuroscience"],
    ["Japan", "Japan", "/country/jpn"],
  ])("%s", (q, subject, href) => {
    const r = searchLibrary(q);
    if (subject) expect(r.query.subject.replace(/\.$/, "").toLowerCase()).toBe(subject.toLowerCase());
    expect(r.best?.href).toBe(href);
  });
});
it("recognises intent and start year", () => {
  expect(parseQuery("How has AI developed since 2010?")).toMatchObject({ intent: "history", from: 2010 });
  expect(parseQuery("What is happening in Taiwan?").intent).toBe("news");
});
it("returns several kinds of result for a country", () => {
  expect(searchLibrary("Japan").groups.length).toBeGreaterThan(1);
});
it("handles nonsense and empty input", () => {
  expect(searchLibrary("").total).toBe(0);
  expect(searchLibrary("zzzzqqqq").total).toBe(0);
  expect(matchText("Peru landslide kills 23", "peru landslides")).toBeGreaterThan(0);
  expect(matchText("Peru election", "peru landslide")).toBe(0);
});
