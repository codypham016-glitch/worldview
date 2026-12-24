import { expect, it } from "vitest";
import { photoNote } from "@/lib/text";

const commons = "https://commons.wikimedia.org/wiki/File:A.jpg";

it("says when an archive picture beside a story was taken", () => {
  expect(photoNote({ page: commons, src: "a.jpg", date: "2009-05-14 10:12:03" })).toBe("Photo from May 2009.");
  expect(photoNote({ page: commons, src: "a.jpg", date: "2023-10" })).toBe("Photo from October 2023.");
  expect(photoNote({ page: commons, src: "a.jpg", date: "circa 1910 date QS:P,+1910" })).toBe("Photo from about 1910.");
});
it("calls it a file photo when the date is missing or unusable", () => {
  for (const date of [undefined, "Unknown date", "2009-13-40", "26 June"]) expect(photoNote({ page: commons, src: "a.jpg", date })).toBe(date === "2009-13-40" ? "Photo from 2009." : "File photo.");
});
it("adds nothing to a publisher's own photograph or to a drawing", () => {
  expect(photoNote({ page: "https://www.nasa.gov/x", src: "a.jpg" })).toBe("");
  expect(photoNote({ page: commons, src: "map.svg.png", date: "2020-01-01" })).toBe("");
});
