/**
 * Citations in MLA 9 and APA 7. Pure functions, safe to run in the browser.
 * Output comes as parts so the page can set titles in italics and copy both rich and plain text.
 * Nothing missing is ever made up: an absent author is left out, and an absent date is left out (MLA) or "n.d." (APA).
 */

export interface Part { text: string; italic?: boolean }
export type Style = "mla" | "apa";

/** A report from a newsroom, read on its website. */
export interface ArticleSource { kind: "article"; title: string;
  /** The publication, such as "BBC News". */
  container: string;
  /** People's names as written, "Jane Q. Doe". Organizations go in the container, not here. */
  authors?: string[];
  /** ISO date or timestamp. */
  date?: string; url: string }

/** Figures published by an agency, read through a database. */
export interface DatasetSource { kind: "dataset";
  /** The agency that made the figures, such as "World Bank". Never inverted like a person's name. */
  author: string; title: string;
  /** The database, such as "World Development Indicators" or "FRED". */
  container?: string;
  /** Who runs the database, when it is not the author. */
  publisher?: string; date?: string; url: string }

/** A research paper. */
export interface PaperSource { kind: "paper"; title: string; authors: string[]; venue?: string; year?: number; volume?: string; issue?: string; pages?: string;
  /** "10.1000/xyz" or a full https://doi.org/ address. */
  doi?: string; url?: string }

export type CiteSource = ArticleSource | DatasetSource | PaperSource;

const MLA_MONTHS = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Year, month and day of an ISO date. A bare date is read as written; a timestamp is read in UTC. */
function ymd(iso: string | undefined): { y: number; m: number; d: number } | undefined {
  if (!iso) return undefined;
  const plain = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (plain) return { y: Number(plain[1]), m: Number(plain[2]) - 1, d: Number(plain[3]) };
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return undefined;
  const at = new Date(t);
  return { y: at.getUTCFullYear(), m: at.getUTCMonth(), d: at.getUTCDate() };
}
const localDay = (when: Date) => ({ y: when.getFullYear(), m: when.getMonth(), d: when.getDate() });
const mlaDate = ({ y, m, d }: { y: number; m: number; d: number }) => `${d} ${MLA_MONTHS[m]} ${y}`;
const longDate = ({ y, m, d }: { y: number; m: number; d: number }) => `${MONTHS[m]} ${d}, ${y}`;

/** Adds a full stop unless the text already ends in one, or in a question or exclamation mark. */
const close = (text: string) => (/[.?!]["”’]?$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);
const bareUrl = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");
export const doiUrl = (doi: string) => (/^https?:\/\//.test(doi) ? doi.replace(/^http:/, "https:") : `https://doi.org/${doi.replace(/^doi:\s*/i, "")}`);

interface Name { given: string; family: string }
const SUFFIX = /^(jr\.?|sr\.?|ii|iii|iv)$/i;
/** "Jane Q. Doe" as given and family names. A single word is kept whole as the family name. */
export function splitName(full: string): Name {
  const words = full.trim().replace(/\s+/g, " ").split(" ");
  if (words.length > 2 && SUFFIX.test(words.at(-1)!)) {
    const suffix = words.pop()!;
    const family = words.pop()!;
    return { given: `${words.join(" ")}`, family: `${family} ${suffix}` };
  }
  const family = words.pop() ?? "";
  return { given: words.join(" "), family };
}
/** "Jane Quinn" as "J. Q.", "Jean-Paul" as "J.-P.". Lowercase particles such as "van" are left out. */
export function initials(given: string): string {
  return given.split(" ").filter((w) => w && w[0] === w[0]!.toUpperCase()).map((w) => w.split("-").map((p) => `${p[0]!.toUpperCase()}.`).join("-")).join(" ");
}
const mlaFirst = (n: Name) => (n.given ? `${n.family}, ${n.given}` : n.family);
const mlaOther = (n: Name) => (n.given ? `${n.given} ${n.family}` : n.family);
const apaName = (n: Name) => (n.given ? `${n.family}, ${initials(n.given)}` : n.family);

function mlaAuthors(authors: string[]): string {
  const names = authors.map(splitName);
  if (!names.length) return "";
  if (names.length === 1) return close(mlaFirst(names[0]!));
  if (names.length === 2) return close(`${mlaFirst(names[0]!)}, and ${mlaOther(names[1]!)}`);
  return `${mlaFirst(names[0]!)}, et al.`;
}

function apaAuthors(authors: string[]): string {
  const names = authors.map((a) => apaName(splitName(a)));
  if (!names.length) return "";
  if (names.length === 1) return close(names[0]!);
  if (names.length === 2) return close(`${names[0]}, & ${names[1]}`);
  if (names.length <= 20) return close(`${names.slice(0, -1).join(", ")}, & ${names.at(-1)}`);
  return close(`${names.slice(0, 19).join(", ")}, . . . ${names.at(-1)}`);
}

/** Joins plain and italic pieces, merging plain neighbours. */
function parts(...pieces: (string | Part | false | undefined)[]): Part[] {
  const out: Part[] = [];
  for (const p of pieces) {
    if (!p) continue;
    const part = typeof p === "string" ? { text: p } : p;
    if (!part.text) continue;
    const last = out.at(-1);
    if (last && !last.italic && !part.italic) last.text += part.text;
    else out.push({ ...part });
  }
  return out;
}
const i = (text: string): Part => ({ text, italic: true });

function mla(src: CiteSource, accessed: Date): Part[] {
  const seen = `Accessed ${mlaDate(localDay(accessed))}.`;
  if (src.kind === "article") {
    const by = mlaAuthors(src.authors ?? []);
    const when = ymd(src.date);
    return parts(by && `${by} `, `“${close(src.title)}” `, i(src.container), `, ${when ? `${mlaDate(when)}, ` : ""}${bareUrl(src.url)}. ${seen}`);
  }
  if (src.kind === "dataset") {
    const when = ymd(src.date);
    const after = [src.publisher, when && mlaDate(when), bareUrl(src.url)].filter(Boolean).join(", ");
    return parts(`${close(src.author)} “${close(src.title)}” `, src.container ? i(src.container) : "", src.container ? `, ${after}. ${seen}` : `${after}. ${seen}`);
  }
  const by = mlaAuthors(src.authors);
  const link = src.doi ? doiUrl(src.doi) : src.url ? bareUrl(src.url) : "";
  const tail = [src.volume && `vol. ${src.volume}`, src.issue && `no. ${src.issue}`, src.year && String(src.year), src.pages && `pp. ${src.pages}`, link].filter(Boolean).join(", ");
  return parts(by && `${by} `, `“${close(src.title)}” `, src.venue ? i(src.venue) : "", src.venue ? (tail ? `, ${tail}.` : ".") : tail ? `${tail}.` : "");
}

function apa(src: CiteSource, accessed: Date): Part[] {
  if (src.kind === "article") {
    const by = apaAuthors(src.authors ?? []);
    const when = ymd(src.date);
    const date = when ? `(${when.y}, ${MONTHS[when.m]} ${when.d}).` : "(n.d.).";
    return by
      ? parts(`${by} ${date} ${close(src.title)} `, i(src.container), `. ${src.url}`)
      : parts(`${close(src.title)} ${date} `, i(src.container), `. ${src.url}`);
  }
  if (src.kind === "dataset") {
    const when = ymd(src.date);
    const source = [src.container, src.publisher].filter(Boolean).join(", ");
    return parts(`${close(src.author)} (${when ? when.y : "n.d."}). `, i(src.title), ` [Data set]. ${source ? `${close(source)} ` : ""}Retrieved ${longDate(localDay(accessed))}, from ${src.url}`);
  }
  const by = apaAuthors(src.authors);
  const link = src.doi ? doiUrl(src.doi) : src.url ?? "";
  const date = `(${src.year ?? "n.d."}).`;
  return parts(
    by ? `${by} ${date} ${close(src.title)}` : `${close(src.title)} ${date}`,
    src.venue && " ", src.venue && i(src.venue), src.venue && src.volume && i(`, ${src.volume}`), src.venue && src.issue && `(${src.issue})`, src.venue && src.pages && `, ${src.pages}`,
    src.venue && ".", link && ` ${link}`,
  );
}

/** The citation for a source in one style. The access date is the reader's today unless given. */
export function cite(src: CiteSource, style: Style, accessed: Date = new Date()): Part[] {
  return style === "mla" ? mla(src, accessed) : apa(src, accessed);
}
export const toPlain = (p: Part[]) => p.map((x) => x.text).join("");
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const toHtml = (p: Part[]) => p.map((x) => (x.italic ? `<i>${escape(x.text)}</i>` : escape(x.text))).join("");

/** A newsroom's report as a citation. When the text is credited to a news agency, no person is named. */
export const articleSource = (a: { title: string; publisher: string; url: string; published?: string; author?: string }, agencyText = false): ArticleSource =>
  ({ kind: "article", title: a.title, container: a.publisher, authors: agencyText ? [] : newsAuthors(a.author), date: a.published, url: a.url });

const NOT_A_PERSON = /\b(news|staff|reporters?|desk|editors?|editorial|agency|agencies|press|correspondents?|team|online|service|bureau|wire|media|associated|reuters|afp)\b/i;
const PERSON = /^\p{Lu}[\p{L}.'’-]*( [\p{L}][\p{L}.'’-]*){1,3}$/u;
/**
 * People named in a feed's author field, such as "By Jane Doe and John Smith". Anything that is not clearly a list of
 * people's names, such as "BBC News" or "Staff", gives none, so a citation never names a person who did not write it.
 */
export function newsAuthors(raw: string | undefined): string[] {
  if (!raw) return [];
  const names = raw.replace(/^\s*by\s+/i, "").split(/\s*(?:,|;|\band\b|&)\s*/i).map((s) => s.trim()).filter(Boolean);
  if (!names.length || names.some((n) => !PERSON.test(n) || NOT_A_PERSON.test(n))) return [];
  return names;
}
