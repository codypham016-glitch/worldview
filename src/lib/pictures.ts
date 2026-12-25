import picturesJson from "#data/pictures.json";
import { pictureSubjects } from "@/content/picture-subjects";
import { placeOf, type CardData } from "./card";
import { countries, mainLeaders, type ImageInfo } from "./snapshot";
import { escapeRe } from "./text";

const saved = picturesJson as unknown as { retrieved: string; pictures: Record<string, ImageInfo> };
export const pictures = saved.pictures;

interface Subject { of: string; image: ImageInfo; re: RegExp; country?: string; person: boolean }
/** Relatives share a surname, and a photograph of the wrong one would mislead. */
const RELATIVE = "(?<!\\b(?:Eric|Ivanka|Barron|Lara|Mary|Tiffany|Fred|Hunter|Jill|Michelle|Usha|Kimbal|Errol|Sam|Sara|Yair|Brigitte|Olena|Jennifer Siebel|Eduardo|Flavio|Flávio|Doug|Neil) )";
const words = (names: string[]) => new RegExp(`${RELATIVE}(?<![\\p{L}\\p{N}-])(?:${names.map(escapeRe).join("|")})(?![\\p{L}\\p{N}]|-\\p{L}| (?:Jr|Tower|Media|Foundation)\\b)`, "u");
/** Bodies whose short name is also used in other countries. */
const HOME: Record<string, string> = {
  "United States Capitol": "USA", "United States Supreme Court Building": "USA", "Robert F. Kennedy Department of Justice Building": "USA", "James V. Forrestal Building": "USA", "Harry S Truman Building": "USA",
  "Palace of Westminster": "GBR",
};
const PLACES = pictureSubjects.findIndex((s) => s.wiki === "White House");
const subjects: Subject[] = [
  ...pictureSubjects.flatMap((s, i) => { const image = pictures[s.wiki]; return image ? [{ of: s.wiki.replace(/ \([^)]*\)$/, ""), image, re: words(s.names ?? [s.wiki]), person: i < PLACES, country: HOME[s.wiki] }] : []; }),
  // The people who lead each country: by full name anywhere, and by surname in a report on their own country.
  ...countries.flatMap((c) => mainLeaders(c).flatMap((l): Subject[] => {
    const name = l.name.replace(/ \([^)]*\)$/, ""), image = pictures[name], last = name.split(" ").at(-1)!;
    if (!image || pictureSubjects.some((s) => s.wiki === name)) return [];
    return [{ of: name, image, re: words([name]), person: true }, ...(last.length >= 5 && last !== name ? [{ of: name, image, re: words([last]), person: true, country: c.iso3 }] : [])];
  })),
];

/** File photographs of whoever or whatever a headline names, people first, in the order the headline names them. */
export function filePhotos(card: Pick<CardData, "title" | "countries">): { of: string; image: ImageInfo }[] {
  return subjects
    .flatMap((s) => { const at = s.re.exec(card.title)?.index; return at === undefined || (s.country && !card.countries.includes(s.country)) ? [] : [{ s, at }]; })
    .sort((a, b) => Number(b.s.person) - Number(a.s.person) || a.at - b.at)
    .map(({ s }) => ({ of: s.of, image: s.image }));
}

/** How many cards must pass before the same picture may be used again. */
const APART = 24;
/**
 * Gives each card in a list one picture: the publisher's own photograph, a file photograph of the person or place in
 * the headline, or the country from orbit. A picture just used above is not used again, and a card with none left is text only.
 */
export function illustrate(cards: CardData[], used: string[] = []): CardData[] {
  const recent = [...used];
  return cards.map((card) => {
    const options: { id: string; art: NonNullable<CardData["art"]> }[] = [
      ...(card.image ? [{ id: card.image.src, art: { kind: "own" as const } }] : []),
      ...filePhotos(card).map((f) => ({ id: f.image.src, art: { kind: "file" as const, ...f } })),
      ...[placeOf(card.title, card.countries)].flatMap((iso) => (iso ? [{ id: iso, art: { kind: "place" as const, iso } }] : [])),
    ];
    const pick = options.find((o) => !recent.includes(o.id));
    recent.push(pick?.id ?? "");
    if (recent.length > APART) recent.shift();
    return { ...card, art: pick?.art ?? { kind: "none" as const } };
  });
}
