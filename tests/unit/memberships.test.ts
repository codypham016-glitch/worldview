import { describe, expect, it } from "vitest";
import { groups } from "@/content/memberships";
import { getProfile } from "@/content/profiles";
import { countryBases } from "@/lib/countries-base";
import { formatDate, formatValue } from "@/lib/format";

describe("memberships", () => {
  it("lists each group's published number of members", () => {
    expect(Object.fromEntries(groups.map((g) => [g.slug, g.members.length]))).toEqual({
      eu: 27, "euro-area": 21, nato: 32, g7: 7, g20: 19, brics: 10, oecd: 38, opec: 11, asean: 11, "african-union": 54, "arab-league": 22, commonwealth: 56,
    });
  });
  it("uses known country codes once and real profiles", () => {
    const known = new Set(countryBases.map((c) => c.iso3));
    for (const g of groups) {
      expect(g.members.filter((m) => !known.has(m)), g.slug).toEqual([]);
      expect(new Set(g.members).size, g.slug).toBe(g.members.length);
      if (g.profile) expect(getProfile(g.profile), g.profile).toBeDefined();
    }
  });
});

describe("formatting", () => {
  it("never adds precision to a date", () => {
    expect([formatDate("1913"), formatDate("1913-12"), formatDate("1913-12-23")]).toEqual(["1913", "December 1913", "23 December 1913"]);
  });
  it("writes signs and scales correctly", () => {
    expect(formatValue(-0.4, "percent")).toBe("−0.4%");
    expect(formatValue(4_185_000_000_000, "usd")).toBe("$4.19 trillion");
    expect(formatValue(-70_300, "millions-usd")).toBe("−$70.3 billion");
    expect(formatValue(1310, "thousands")).toBe("1.3 million");
    expect(formatValue(123_975_371, "number", true)).toBe("124M");
  });
});
