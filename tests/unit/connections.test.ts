import { expect, it, vi } from "vitest";
import { getCountry, mainLeaders } from "@/lib/snapshot";
import { historyOf, withoutSources } from "@/lib/stories";

vi.mock("server-only", () => ({}));
vi.mock("react", async (original) => ({ ...(await original<object>()), cache: <T>(f: T) => f }));

const titles = (iso: string) => mainLeaders(getCountry(iso)!).map((l) => l.title);

// Offices are checked, not names, because the snapshot is refreshed.
it("names the office that leads each kind of government", () => {
  expect(titles("USA")).toEqual(["President"]);
  expect(titles("KOR")).toEqual(["President"]);
  expect(titles("DEU")).toEqual(["Chancellor"]);
  expect(titles("IND")).toEqual(["Prime Minister"]);
  expect(titles("GBR")).toEqual(["Prime Minister"]);
  expect(titles("GRD")).toEqual(["Prime Minister"]);
  expect(titles("VAT")).toEqual(["Pope"]);
  expect(titles("CHE")).toEqual(["Federal Councillors"]);
  expect(titles("BIH")[0]).toMatch(/Council of Ministers/);
  expect(titles("IRN")).toEqual(["Supreme Leader"]);
  expect(titles("CHN")[0]).toMatch(/General Secretary/);
  expect(titles("PRK")[0]).toMatch(/General Secretary/);
});
it("names both leaders where power is shared", () => {
  for (const iso of ["FRA", "RUS", "UKR", "EGY"]) expect(titles(iso)).toEqual(["President", "Prime Minister"]);
});
it("never presents a speaker of parliament as the leader", () => {
  for (const iso of ["NOR", "ESP", "YEM"]) for (const t of titles(iso)) expect(t).not.toMatch(/storting|congress|house/i);
});

const all = ["international-organizations", "monetary-policy", "banking", "artificial-intelligence", "large-language-models", "inflation-interest-rates", "us-economy"];
const history = (title: string) => historyOf(title, ["global-affairs", "business", "technology"], all)?.slug;
it("does not take a quoted source for the subject", () => {
  expect(withoutSources("At least 8 civilians are killed, according to the United Nations, by an airstrike").includes("United Nations")).toBe(false);
  expect(withoutSources("UN warns that 340,000 people in Haiti need urgent assistance").startsWith("UN")).toBe(false);
  expect(history("UN warns that 340,000 people in Haiti need 'urgent assistance'")).toBeUndefined();
  expect(history("2026 Afghanistan–Pakistan war")).toBeUndefined();
  expect(history("ECB raises interest rates again amid energy inflation")).toBeUndefined();
});
it("keeps the history of what a headline is about", () => {
  expect(history("Guterres urges continued reform of the United Nations")).toBe("united-nations");
  expect(history("Federal Reserve holds interest rates steady")).toBe("federal-reserve");
});
