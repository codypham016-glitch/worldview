import { decodeEntities } from "./wikitext";

export function hashId(input: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export const stripHtml = (html: string) =>
  decodeEntities(decodeEntities(html).replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").replace(/ ([.,;:!?])(?=\s|$)/g, "$1").trim();

/** Cuts at a word boundary and marks the cut. */
export function excerpt(text: string, max = 240): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 30)).replace(/[,;:.\s]+$/, "")}…`;
}

/** Shortens a headline at a natural break: a clause if one falls late enough, otherwise a word that can end a phrase. */
export function shortened(title: string, max: number): string {
  if (title.length <= max) return title;
  const cut = title.slice(0, max).replace(/\s+\S*$/, "");
  const clause = cut.match(/^.*(?=[,;:]\s)/)?.[0];
  if (clause && clause.length >= max * 0.55) return `${clause}…`;
  return `${cut.replace(/(?:[\s,;:]+(?:a|an|the|of|in|on|at|to|by|for|from|with|and|or|but|that|which|who|its|his|her|their|under|over|into|as|is|are|was|were|has|have|had|be))+$/i, "")}…`;
}

/** A file's own caption, when English readers can read it. Many archive files are described only in another script. */
export function readableCaption(caption?: string): string | undefined {
  const text = caption?.replace(/^Depicted (?:person|place):\s*/i, "").replace(/[\s.。,;:]+$/u, "");
  // "Derived from File:X.png" is a file note, not a description.
  if (!text || /\bFile:/.test(text)) return undefined;
  const letters = text.match(/\p{L}/gu)?.length ?? 0, latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0;
  return letters && latin / letters > 0.8 ? excerpt(text, 200) : undefined;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/**
 * Pictures beside a story come from an archive and are seldom of the event itself, so each says when it was taken.
 * A publisher's own photograph belongs to its report and needs no such note.
 */
export function photoNote(image: { page: string; src: string; date?: string }): string {
  if (!image.page.includes("commons.wikimedia.org") || /\.svg/i.test(image.src)) return "";
  const [, year, month] = image.date?.match(/\b(1[89]\d\d|20\d\d)(?:-(\d\d))?/) ?? [];
  if (!year) return "File photo.";
  if (/circa|about|before|after/i.test(image.date!)) return `Photo from about ${year}.`;
  return `Photo from ${[MONTHS[Number(month) - 1], year].filter(Boolean).join(" ")}.`;
}

/**
 * Whether an archive picture may stand beside current news. A picture taken long before the event suggests something that
 * is not true, however it is labeled, and a satellite plate or collage says nothing at the size of a card.
 */
export function fitsNews(image: { page: string; src: string; date?: string; caption?: string; width?: number }, today = new Date().toISOString()): boolean {
  if (!image.page.includes("commons.wikimedia.org")) return true;
  if (/\.gif\b|copernicus|sentinel-?\d|landsat|satellite (?:image|view)|collage|montage/i.test(`${decodeURIComponent(image.src)} ${image.caption ?? ""}`)) return false;
  // Maps, seals and other drawings do not claim to show the moment.
  if (/\.svg/i.test(image.src)) return true;
  const year = Number(image.date?.match(/\b(1[89]\d\d|20\d\d)\b/)?.[1]);
  return !year || Number(today.slice(0, 4)) - year <= 1;
}

export const foldAccents = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const STOP = new Set(
  "a an and are as at be been but by for from had has have he her his how i if in into is it its more new no not of on or our out over own said say says she so than that the their them then there these they this to up was we were what when where which who why will with would you your after before about against amid during between under while also could may might can just now one two first last year years day week month monday tuesday wednesday thursday friday saturday sunday news live update updates latest report reports watch video".split(" "),
);

/** Light stemming: enough to match "landslides" with "landslide" and "raised" with "raises". */
const stem = (w: string) =>
  w.length < 4 || /^\d+$/.test(w) ? w : w.replace(/ies$/, "y").replace(/(?<=[^s])s$/, "").replace(/(?<=[a-z]{3})(ing|ed)$/, "").replace(/(?<=[a-z]{2})e$/, "");

/** Lower-case word stems for comparing headlines. */
export function tokens(text: string): string[] {
  return foldAccents(text.toLowerCase())
    .replace(/['’]s\b/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Matches any of the phrases as whole words. */
export const phraseRegex = (phrases: string[], flags = "i") =>
  new RegExp(`(?<![\\p{L}\\p{N}])(?:${[...phrases].sort((a, b) => b.length - a.length).map(escapeRe).join("|")})(?![\\p{L}\\p{N}])`, `u${flags}`);

/** Wikipedia's plain text loses pronunciation markup and leaves pieces such as "(, en-VID-ee-ə)". They are removed, the rest is kept. */
export function cleanIntro(text: string): string {
  const spoken = (part: string) => /\[[^\]]*\]/.test(part) || /pronunciation|pronounced/i.test(part) || /^(also )?(UK|US)( also)?:?$/i.test(part) || /^[\p{L}ə'’]*(-[\p{L}ə'’]+)*$/u.test(part) && /(^|-)[A-Z]{2,}(-|$)/.test(part) && part.includes("-");
  return text
    .replace(/\s*\(\s*([^()]*)\)/g, (whole, inner: string) => {
      // A native name with its transliteration, such as "(日本の国際関係, Nihon no kokusai kankei)".
      if (/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\s・]+,[^,;]*$/u.test(inner)) return "";
      if (!/^[,;:]/.test(inner) && !/\[[^\]]*[ˈˌəɪʃʒŋɛɔʊθð][^\]]*\]/.test(inner)) return whole;
      const kept = inner.split(";").map((seg) => seg.split(",").map((x) => x.trim()).filter((x) => x && !spoken(x)).join(", ")).filter(Boolean).join("; ");
      return kept ? ` (${kept})` : "";
    })
    .replace(/\b(k?m|cm)2\b/g, "$1²").replace(/ {2,}/g, " ").trim();
}

/**
 * Commons adds the home town of photographers from Flickr, as in "Ann Lee from Oslo, Norway", and links to the pages
 * of its own volunteers, as in "w:en:Ann ( talk | contribs )". The name alone is the credit.
 */
export const creditName = (artist: string) => (/^unknown author/i.test(artist) ? "Unknown author" : artist.replace(/\s*\(\s*(talk|contribs)(\s*[|·•]\s*(talk|contribs))*\s*\)/gi, "").replace(/\b(w:)?([a-z]{2,3}:)?User:|\bw:[a-z]{2,3}:/g, "").replace(/\s*\[ ?\d+ ?\]/g, "").replace(/\s+/g, " ").trim().replace(/ from [A-Z][\p{L} .,'-]+$/u, "").replace(/\s+[.,;]+$/, "").replace(/\s+([.,;])/g, "$1").replace(/(\p{L}{4,})[.,;]+$/u, "$1"));

const MONTH = /^(January|February|March|April|May|June|July|August|September|October|November|December)\b/;
/** Lower-cases the first letter for use inside a sentence, except in names of months. */
export const inSentence = (s: string) => (MONTH.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
