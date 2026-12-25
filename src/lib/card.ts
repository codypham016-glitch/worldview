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
}
