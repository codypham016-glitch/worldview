export const HUB_SLUGS = ["politics", "global-affairs", "business", "technology", "science"] as const;
export type HubSlug = (typeof HUB_SLUGS)[number];

/** What kind of material a source is. Shown next to every source and article. */
export type SourceCategory =
  | "Original reporting"
  | "Official statement"
  | "Academic research"
  | "Institutional report"
  | "Reference work"
  | "Commentary"
  | "Opinion"
  | "Analysis";

export interface SourceRef {
  title: string;
  url: string;
  category: SourceCategory;
}

/** Dates are ISO prefixes: "1913", "1913-12" or "1913-12-23", so precision is never overstated. */
export type PartialDate = string;

export interface TimelineEvent {
  slug: string;
  date: PartialDate;
  end?: PartialDate;
  title: string;
  place?: string;
  summary: string;
  significance: string;
  /** Exact English Wikipedia article title. Supplies background text and the image. */
  wiki: string;
  /** Marks an event that changed the direction of the topic. */
  turning?: boolean;
  /** The picture needs its page's context: human remains, severe illness or a scanned document. Other pages never borrow it. */
  ownPageOnly?: true;
  /** Profile slugs. */
  people?: string[];
  sources?: SourceRef[];
}

export interface Timeline {
  slug: string;
  title: string;
  hub: HubSlug;
  wiki: string;
  summary: string;
  origins: string;
  early: string;
  consequences: string;
  today: string;
  next: string;
  /** Profile slugs. */
  profiles: string[];
  /** Subtopic slugs, unique within their hub. */
  subtopics: string[];
  related: string[];
  /** Sources for the overview passages, such as a figure under "today". */
  sources?: SourceRef[];
  events: TimelineEvent[];
}
