/**
 * Small wikitext reader. Covers what Worldview needs from Wikipedia: infobox
 * fields and the bulleted Current Events portal. Unknown templates are dropped
 * rather than guessed at, so a field may be missing but should not be wrong.
 */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ", "&thinsp;": " ", "&ensp;": " ", "&ndash;": "–", "&mdash;": "—", "&amp;": "&", "&quot;": '"', "&apos;": "'",
  "&lt;": "<", "&gt;": ">", "&minus;": "−", "&middot;": "·", "&bull;": "•", "&#39;": "'", "&#32;": " ", "&#160;": " ", "&times;": "×",
};

export function decodeEntities(text: string): string {
  return text
    .replace(/&[a-z]+;|&#\d+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? (/^&#\d+;$/.test(m) ? String.fromCodePoint(Number(m.slice(2, -1))) : m));
}

/** Splits on "|" outside nested [[links]] and {{templates}}. */
export function splitTopLevel(body: string, sep = "|"): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2);
    if (two === "{{" || two === "[[") { depth++; current += two; i++; continue; }
    if (two === "}}" || two === "]]") { depth = Math.max(0, depth - 1); current += two; i++; continue; }
    if (body[i] === sep && depth === 0) { parts.push(current); current = ""; continue; }
    current += body[i];
  }
  parts.push(current);
  return parts;
}

const stripNoise = (t: string) =>
  t
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/\[\[(?:File|Image):(?:[^[\]]|\[\[[^\]]*\]\])*\]\]/gi, "");

function formatDate(args: string[]): string {
  const [y, m, d] = args.filter((a) => /^\d+$/.test(a.trim())).map(Number);
  if (!y) return "";
  if (!m || m > 12) return String(y);
  return d ? `${d} ${MONTHS[m - 1]} ${y}` : `${MONTHS[m - 1]} ${y}`;
}

const LISTS = new Set(["ubl", "ublist", "ubli", "unbulleted list", "plainlist", "plain list", "hlist", "flatlist", "bulleted list", "blist", "cslist", "comma separated entries", "indented plainlist", "tree list"]);
const PASS_THROUGH = new Set(["nowrap", "nobr", "small", "smaller", "big", "nobold", "nbold", "noitalic", "longitem", "abbr", "native name", "nowrap begin", "resize", "no wrap", "avoid wrap", "center", "normal", "sort", "noflag"]);

const UNITS: Record<string, string> = {
  km: "km", m: "metres", cm: "cm", mm: "mm", mi: "miles", ft: "feet", yd: "yards", in: "inches", nmi: "nautical miles", kg: "kg", g: "grams", lb: "pounds", t: "metric tons", oz: "ounces",
  km2: "square km", sqkm: "square km", mi2: "square miles", sqmi: "square miles", m2: "square metres", ha: "hectares", acre: "acres", acres: "acres", "km/h": "km/h", mph: "mph", kn: "knots", C: "°C", F: "°F", l: "litres", L: "litres", bbl: "barrels",
};
/** {{convert|14500|sqkm}} becomes "14,500 square km"; {{convert|5|to|10|km}} keeps its range. */
function measure(args: string[]): string {
  const at = args.findIndex((a, i) => i > 0 && !/^[\d.,]+$/.test(a) && !/^(to|and|by|x|-|–|or|\+\/-)$/.test(a));
  const amounts = args.slice(0, at < 0 ? 1 : at).map((a) => (/^\d{5,}$/.test(a) ? Number(a).toLocaleString("en-US") : a === "-" ? "–" : a));
  const unit = at < 0 ? "" : UNITS[args[at]!] ?? args[at]!;
  return `${amounts.join(" ").replace(/ – /g, "–")} ${unit}`.trim();
}

function renderTemplate(inner: string): string {
  const [rawName = "", ...args] = splitTopLevel(inner);
  const name = rawName.trim().toLowerCase().replace(/_/g, " ");
  const positional = args.filter((a) => !/^\s*[a-z_0-9 -]+\s*=/i.test(a) || /^\s*\d\s*=/.test(a)).map((a) => a.replace(/^\s*\d\s*=/, "").trim());
  if (LISTS.has(name)) return positional.join("\n* ").replace(/^/, "\n* ");
  if (/^(start|end|birth|death|film)[ -]date|^(birth|death)-date|^start and end date|^(b|d)da$/.test(name)) {
    const nums = positional.flatMap((x) => (/^\d{4}-\d\d?-\d\d?$/.test(x) ? x.split("-") : [x]));
    return formatDate(nums.slice(0, 3)) || (positional[0] ?? "");
  }
  if (name === "sort") return positional[1] ?? "";
  if (name === "resize") return positional[1] ?? positional[0] ?? "";
  if (PASS_THROUGH.has(name)) return positional[0] ?? "";
  if (name === "lang" || name === "transl" || name === "transliteration") return positional[1] ?? "";
  if (/^(us\$|usd)$/.test(name)) return `US$${positional[0] ?? ""}`;
  if (name === "€" || name === "euro" || name === "eur") return `€${positional[0] ?? ""}`;
  if (name === "¥" || name === "jpy") return `¥${positional[0] ?? ""}`;
  if (name === "currency") return positional.slice(0, 2).reverse().join(" ").trim();
  if (name === "circa" || name === "c.") return `c. ${positional[0] ?? ""}`;
  if (name === "convert" || name === "cvt") return measure(positional);
  if (name === "nbsp" || name === "space") return " ";
  if (/^(snd|spnd|spaced ndash|snds)$/.test(name)) return " – ";
  if (/^(ndash|en dash|–)$/.test(name)) return "–";
  if (name === "flag" || name === "flagu" || name === "flagcountry" || name === "flaglink") return positional[0] ?? "";
  if (name === "ill" || name === "interlanguage link") return positional[0] ?? "";
  if (name === "'" || name === "'s") return name;
  if (/^formatnum:/.test(name)) return name.slice(10);
  return "";
}

/** Replaces templates from the innermost outwards. */
export function expandTemplates(text: string): string {
  let out = text;
  for (let i = 0; i < 12 && out.includes("{{"); i++) {
    const next = out.replace(/\{\{((?:(?!\{\{|\}\})[\s\S])*)\}\}/g, (_, inner: string) => renderTemplate(inner));
    if (next === out) break;
    out = next;
  }
  return out.replace(/\{\{|\}\}/g, "");
}

const stripLinks = (t: string) =>
  t
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[(?:https?:)?\/\/[^\s\]]+\s*([^\]]*)\]/g, "$1");

/** Readable one-line text for an infobox value. List items are joined with "; ". */
export function plainText(value: string): string {
  const text = stripLinks(expandTemplates(stripNoise(value)))
    .replace(/<br\s*\/?>/gi, "\n* ")
    .replace(/<[^>]+>/g, "")
    .replace(/'{2,}/g, "");
  return decodeEntities(text)
    .split(/\n\s*\**\s*|^\s*\*+\s*/)
    .map((x) => x.replace(/^\*+\s*/, "").replace(/\s+/g, " ").replace(/\(\s*\)/g, "").trim())
    .filter((x) => x && x !== "·" && x !== ",")
    .join("; ")
    .replace(/\s+([,;.)])/g, "$1")
    .replace(/;\s*\(/g, " (")
    .replace(/[,;]\s*;/g, ";")
    .replace(/^[;,\s]+|[;,\s]+$/g, "");
}

/** Reads the first template whose name starts with "infobox" into raw key/value pairs. */
export function parseInfobox(wikitext: string): Record<string, string> {
  const clean = stripNoise(wikitext);
  const start = clean.search(/\{\{\s*infobox/i);
  if (start < 0) return {};
  let depth = 0;
  let end = clean.length;
  for (let i = start; i < clean.length - 1; i++) {
    const two = clean.slice(i, i + 2);
    if (two === "{{") { depth++; i++; }
    else if (two === "}}") { depth--; i++; if (depth === 0) { end = i - 1; break; } }
  }
  const fields: Record<string, string> = {};
  for (const part of splitTopLevel(clean.slice(start + 2, end)).slice(1)) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const key = part.slice(0, eq).trim().toLowerCase().replace(/\s+/g, "_");
    const value = part.slice(eq + 1).trim();
    if (value) fields[key] = value;
  }
  return fields;
}

export interface Segment {
  text: string;
  /** English Wikipedia article title, when the words are linked. */
  article?: string;
}

/** Splits a line of prose into plain and linked runs, so it can be rendered without injecting HTML. */
export function toSegments(line: string): Segment[] {
  const text = decodeEntities(
    expandTemplates(stripNoise(line)).replace(/<[^>]+>/g, "").replace(/'{2,}/g, ""),
  );
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(/\[\[([^\]|]*)(?:\|([^\]]*))?\]\]([a-z]*)/g)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    const article = m[1]!.replace(/^:/, "").split("#")[0]!.trim();
    const label = (m[2] ?? m[1]!) + (m[3] ?? "");
    out.push(article ? { text: label, article } : { text: label });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

export const segmentsText = (segments: Segment[]) => segments.map((x) => x.text).join("").replace(/\s+/g, " ").trim();
