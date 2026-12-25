import type { HubSlug, SourceCategory } from "@/content/types";
import type { ImageInfo } from "./snapshot";

/** Everything a story card shows. Safe to send to the browser. */
export interface CardData {
  key: string;
  href: string;
  title: string;
  summary: string;
  /** The longer story this belongs to, when the title does not already name it. */
  topic?: string;
  hubs: HubSlug[];
  /** Section of the Current Events portal, used when no hub covers the story. */
  category?: string;
  countries: string[];
  /** The source credited first. */
  publisher: string;
  /** Set when the wording is Wikipedia's and the publisher is only cited by it. */
  viaWikipedia?: boolean;
  /** Every publisher whose reports the page behind the card links to. */
  sources: string[];
  /** Says so when earlier reports gave another figure. */
  note?: string;
  /** ISO date, or an ISO timestamp when the publisher gives a time. */
  date: string;
  updated?: string;
  /** Set when the piece is not straight reporting. */
  kind?: SourceCategory;
  /** The publisher's own photograph of the event, where its policy allows reuse. */
  image?: ImageInfo;
  /** The picture chosen for this card within its list, by lib/pictures. Unset where a page chooses for itself. */
  art?: { kind: "own" | "none" } | { kind: "file"; of: string; image: ImageInfo } | { kind: "place"; iso: string };
}

/**
 * The place a story's satellite picture shows: a country, or "orbit" for the space station, which is over no country.
 * News about the Moon, planets and telescopes happens nowhere on the map, so it gets none.
 */
export function placeOf(title: string, countries: string[]): string | undefined {
  if (/\b(space station|spacewalks?|low[- ]earth orbit)\b/i.test(title)) return "orbit";
  if (/\b(lunar|on the moon|to the moon|mars|jupiter|saturn|asteroid|comet|galax(?:y|ies)|space telescope|webb telescope|hubble)\b/i.test(title)) return undefined;
  return countries[0];
}
