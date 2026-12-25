import { describe, expect, it } from "vitest";
import { placeOf } from "@/lib/card";

describe("the place a story's picture shows", () => {
  it("is the first country the story names", () => expect(placeOf("Suicide bomber kills 27 in Pakistan", ["PAK", "AFG"])).toBe("PAK"));
  it("is orbit for the space station, whichever countries are named", () => expect(placeOf("Astronauts spacewalk to fix International Space Station", ["USA"])).toBe("orbit"));
  it("is nowhere for news from other worlds", () => expect(placeOf("NASA's Mars rover becomes longest-operating mission", ["USA"])).toBeUndefined());
  it("is nowhere when no country is named", () => expect(placeOf("Chip prices rise", [])).toBeUndefined());
});
