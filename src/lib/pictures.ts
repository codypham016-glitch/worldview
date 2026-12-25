import picturesJson from "#data/pictures.json";
import { doubtfulPictures, leaderSurnames, pictureSubjects } from "@/content/picture-subjects";
import { placeOf, type CardData } from "./card";
import { countries, mainLeaders, type ImageInfo } from "./snapshot";
import { escapeRe } from "./text";

const saved = picturesJson as unknown as { retrieved: string; pictures: Record<string, ImageInfo> };
export const pictures = saved.pictures;

interface Subject { of: string; image: ImageInfo; names: RegExp; person: boolean; /** Every word of the subject's own name. */ own: Set<string>; country?: string; /** The report must be about that country alone. */ only?: boolean }
const words = (names: string[]) => new RegExp(`(?<![\\p{L}\\p{N}-])(?:${[...names].sort((a, b) => b.length - a.length).map(escapeRe).join("|")})(?![\\p{L}\\p{N}]|-\\p{L})`, "gu");
/** Bodies whose short name is also used in other countries. */
const HOME: Record<string, string> = {
  "United States Capitol": "USA", "United States Supreme Court Building": "USA", "Robert F. Kennedy Department of Justice Building": "USA", "James V. Forrestal Building": "USA", "Harry S Truman Building": "USA",
  "Treasury Building (Washington, D.C.)": "USA", "Centers for Disease Control and Prevention": "USA", "Palace of Westminster": "GBR",
};
/** Names nearly every country has a version of, so a second country in the report rules the picture out. */
const COMMON = ["United States Capitol", "United States Supreme Court Building", "Palace of Westminster"];
/** Capitalized words that may stand before a surname without being somebody else's first name. */
const BEFORE = new Set("Why How What When Where Who As After Before Did Does Do Is Are Was Will Would Can Could Should Has Have In On At To For With Without From By And But If While Under Since The Inside Watch Live Former Despite Amid Until Even Now Then Against Of President Minister Premier Chancellor King Pope Secretary Senator Sen Rep Representative Gov Governor Mayor Speaker Leader General Gen Justice Chief Chair Chairman Dr Mr Sir Republican Republicans Democrat Democrats".split(" "));
/** Words that belong before the name of a country's own body. */
const NATIONAL = new Set(["US", "U.S", "American", "UK", "British", ...BEFORE]);

/** Where a headline names the subject, or undefined when the words around the name point to someone or something else. */
function namedAt(s: Subject, title: string): number | undefined {
  for (const m of title.matchAll(s.names)) {
    const before = /([\p{L}.'’-]+) $/u.exec(title.slice(0, m.index))?.[1]?.replace(/\.$/, ""), after = /^ (\p{Lu}[\p{L}'’-]*)/u.exec(title.slice(m.index + m[0].length))?.[1];
    // "Trump Tower", "Prince William County", "Pope Leo XIII": a capitalized word that follows changes who or what is meant.
    if (after && !s.own.has(after)) continue;
    if (s.person) {
      const fullName = s.own.has(m[0].split(" ")[0] ?? "") && m[0].includes(" ");
      if (!fullName && before && !s.own.has(before) && (before === "lady" || (/^\p{Lu}/u.test(before) && !/^\p{Lu}+$/u.test(before) && !/['’]s?$/.test(before) && !BEFORE.has(before)))) continue;
    } else if (s.country && before && (before === "state" || (/^\p{Lu}/u.test(before) && !NATIONAL.has(before)))) continue;
    return m.index;
  }
}
const PLACES = pictureSubjects.findIndex((s) => s.wiki === "White House");
const own = (name: string) => new Set(name.replace(/,/g, "").split(" "));
const subjects: Subject[] = [
  ...pictureSubjects.flatMap((s, i) => { const image = pictures[s.wiki]; return image ? [{ of: s.wiki.replace(/ \([^)]*\)$/, ""), image, names: words(s.names ?? [s.wiki]), person: i < PLACES, own: own([s.wiki, ...(i < PLACES ? s.names ?? [] : [])].join(" ")), country: HOME[s.wiki], only: COMMON.includes(s.wiki) }] : []; }),
  // The people who lead each country: by full name anywhere, and a few by surname in a report on their own country.
  ...countries.flatMap((c) => mainLeaders(c).flatMap((l): Subject[] => {
    const name = l.name.replace(/ \([^)]*\)$/, ""), image = pictures[name], last = name.split(" ").filter((w) => leaderSurnames.includes(w));
    if (!image || doubtfulPictures.includes(name) || pictureSubjects.some((s) => s.wiki === name)) return [];
    const person = { of: name, image, person: true, own: own(name) };
    return [{ ...person, names: words([name]) }, ...(last.length ? [{ ...person, names: words(last), country: c.iso3 }] : [])];
  })),
];

/** File photographs of whoever or whatever a headline names, people first, in the order the headline names them. */
export function filePhotos({ title, countries: about }: Pick<CardData, "title" | "countries">): { of: string; image: ImageInfo }[] {
  return subjects
    .flatMap((s) => {
      if (s.country && !(s.only ? about.length === 1 && about[0] === s.country : about.includes(s.country))) return [];
      const at = namedAt(s, title);
      return at === undefined ? [] : [{ s, at }];
    })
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
