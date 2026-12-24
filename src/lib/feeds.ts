import { XMLParser } from "fast-xml-parser";
import type { Publisher } from "@/content/sources";
import type { HubSlug, SourceCategory } from "@/content/types";
import { classify, countriesIn } from "./classify";
import type { ImageInfo } from "./snapshot";
import { excerpt, hashId, stripHtml } from "./text";

export interface Article {
  id: string;
  title: string;
  summary: string;
  url: string;
  publisherId: string;
  publisher: string;
  region: Publisher["region"];
  category: SourceCategory;
  author?: string;
  /** ISO timestamps. */
  published: string;
  updated?: string;
  /** When Worldview first found the report. Known only once the news record has seen it. */
  firstSeen?: string;
  /** Set when the report comes from the saved record, because its feed no longer lists it or did not answer. */
  saved?: boolean;
  hubs: HubSlug[];
  subtopics: string[];
  countries: string[];
  photo?: ImageInfo;
}

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", textNodeName: "#text", trimValues: true, processEntities: { enabled: true, maxTotalExpansions: 200_000 }, htmlEntities: true, parseTagValue: false });

const list = <T,>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
const textOf = (x: unknown): string => (x == null ? "" : typeof x === "object" ? String((x as Record<string, unknown>)["#text"] ?? "") : String(x));

function linkOf(item: Record<string, unknown>): string {
  for (const l of list(item.link as unknown)) {
    if (typeof l === "string") return l;
    const o = l as Record<string, string>;
    if (o["@href"] && (!o["@rel"] || o["@rel"] === "alternate")) return o["@href"];
    if (o["#text"]) return o["#text"];
  }
  const guid = textOf(item.guid);
  return guid.startsWith("http") ? guid : "";
}

const iso = (value: string): string | undefined => {
  const t = Date.parse(value.replace(/\bE[SD]T\b/, (z) => (z === "EDT" ? "-0400" : "-0500")));
  return Number.isNaN(t) ? undefined : new Date(t).toISOString();
};

/** Drops tracking parameters so the same report from two feeds counts once. */
export function canonicalUrl(url: string): string {
  try {
    const u = new URL(url.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|at_|fbclid|ftag|cmp|ref$|src$|xml$|maca$)/i.test(k)) u.searchParams.delete(k);
    u.hash = "";
    return u.toString();
  } catch {
    return "";
  }
}

const OPINION = /\/(commentisfree|opinion|opinions|commentary|blogs?|op-ed|editorials?|worldview)\//i;
const ANALYSIS = /\/(analysis|explainers?)\//i;

const plainText = (html: string) => stripHtml(html).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]+/gu, " ").replace(/\s+/g, " ").trim();

/**
 * A photograph the publisher releases for reuse, taken from its own feed. Only publishers marked `reuse` are read, and
 * only a picture credited to that publisher alone, because the same page can carry pictures owned by others.
 * Artists' impressions are skipped: a card has no room to explain that they are not photographs.
 */
export function reusablePhoto(html: string, publisher: Publisher, page: string): ImageInfo | undefined {
  if (!publisher.reuse) return undefined;
  const { host, credit, license, licenseUrl } = publisher.reuse;
  for (const part of html.split(/(?=<img\b)/).filter((p) => p.startsWith("<img"))) {
    const tag = part.slice(0, part.indexOf(">") + 1), after = stripHtml(part.slice(tag.length));
    const attr = (name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1]?.replace(/&#0?38;|&amp;/g, "&") ?? "";
    // The credit runs to the end of its own element. A second name after a comma or "and" means someone else shares the rights.
    const by = part.match(new RegExp(`Credits?:\\s*(?:<[^>]+>\\s*)*(${credit}[^<]{0,80})<`))?.[1]?.trim();
    const w = Number(attr("width")), h = Number(attr("height")), src = attr("src"), alt = stripHtml(attr("alt"));
    if (!by || !new RegExp(`^${credit}(/|$)`).test(by) || /,| and |&/.test(by) || w < 900 || w / h < 0.75 || !URL.canParse(src) || /artist|artwork|illustration|concept|rendering/i.test(`${src} ${alt} ${after.slice(0, 400)}`)) continue;
    const u = new URL(src);
    if (u.protocol !== "https:" || u.hostname !== host || !/\.(jpe?g|png|webp)$/i.test(u.pathname)) continue;
    return { src: `${u.origin}${u.pathname}?w=960`, width: 960, height: Math.round((960 * h) / w), artist: by, license, licenseUrl, page, caption: alt ? excerpt(alt, 200) : `Photograph released by ${publisher.name} with this report` };
  }
  return undefined;
}

/** Reads RSS 2.0, RDF and Atom. Items without a title, link or date are left out. */
export function parseFeed(xml: string, publisher: Publisher, feedHubs: HubSlug[], now = Date.now()): Article[] {
  const doc = parser.parse(xml) as Record<string, any>;
  const items = list<Record<string, unknown>>(doc.rss?.channel?.item ?? doc["rdf:RDF"]?.item ?? doc.feed?.entry);
  return items.flatMap((item) => {
    const title = plainText(textOf(item.title));
    const url = canonicalUrl(linkOf(item));
    const published = iso(textOf(item.pubDate ?? item["dc:date"] ?? item.published ?? item.updated ?? item["prism:publicationDate"]));
    if (!title || !url || !published || Date.parse(published) > now + 3_600_000) return [];
    const updated = item.updated ? iso(textOf(item.updated)) : undefined;
    const described = plainText(textOf(item.description ?? item.summary ?? ""));
    // Some feeds paste the page's menu into the description. That is not a summary.
    const summary = /Today.s APOD ?Archive|Archive ?Submissions|Skip to (?:main )?content/i.test(described) ? "" : excerpt(described, 260);
    const body = `${title}. ${summary}`;
    const category: SourceCategory = OPINION.test(url) ? "Opinion" : ANALYSIS.test(url) ? "Analysis" : publisher.category;
    const author = stripHtml(textOf(list(item["dc:creator"] as unknown)[0] ?? (item.author as any)?.name ?? "")).slice(0, 80);
    return [{
      id: hashId(url), title, summary: summary === title ? "" : summary, url, publisherId: publisher.id, publisher: publisher.name,
      region: publisher.region, category, author: author || undefined, published, updated: updated && updated > published ? updated : undefined,
      ...classify(body, feedHubs), countries: countriesIn(body), photo: reusablePhoto(textOf(item["content:encoded"] ?? ""), publisher, url),
    }];
  });
}
