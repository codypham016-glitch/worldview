import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("react", async (original) => ({ ...(await original<object>()), cache: <T>(f: T) => f }));

const { explains } = await import("@/lib/stories");

describe("the background note under a story", () => {
  it("never explains the holiday a story happened on", () => {
    expect(explains({ title: "Christmas Eve", description: "Evening or entire day before Christmas Day", intro: "Christmas Eve is the evening or entire day before Christmas, the festival commemorating the birth of Jesus Christ." })).toBe(false);
    expect(explains({ title: "Boxing Day", description: "Commonwealth nations holiday on 26 December", intro: "Boxing Day is a holiday celebrated after Christmas Day." })).toBe(false);
  });
  it("leaves out whole countries and the newsroom itself", () => {
    expect(explains({ title: "United States", description: "Country primarily in North America", intro: "The United States is a country." })).toBe(false);
    expect(explains({ title: "MIT Technology Review", description: "American magazine", intro: "MIT Technology Review is a magazine." })).toBe(false);
  });
  it("keeps people, places and programs that a story is about", () => {
    expect(explains({ title: "West Bank", description: "Palestinian territory", intro: "The West Bank is a territory. Easter is a holiday there." })).toBe(true);
    expect(explains({ title: "Mike Thompson", description: "American politician", intro: "Mike Thompson is an American politician." })).toBe(true);
    expect(explains({ title: "NORAD Tracks Santa", description: "Annual Christmas program", intro: "NORAD Tracks Santa is an annual program." })).toBe(true);
  });
});
