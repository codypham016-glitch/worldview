import Link from "next/link";
import type { ReactNode } from "react";
import { CITE } from "@/content/promise";
import type { CardData } from "@/lib/card";
import { CiteButton, type CiteItem } from "./cite";
import type { StoryContext } from "@/lib/stories";
import { Picture } from "./media";
import { CardMeta, Marker } from "./ui";

/** Why a report matters or what it belongs to, always with the page and source the words come from. */
export function Context({ context, plain }: { context: StoryContext;
  /** The section around it already carries its title. */
  plain?: boolean }) {
  return (
    <div className="context">
      {!plain && <h3>{context.title}</h3>}
      <p>{context.text}{context.source && <> <span className="muted">(<a href={context.source.url}>{context.source.name}</a>)</span></>}</p>
      <p className="small"><Link href={context.href}>{context.label}</Link></p>
    </div>
  );
}

/** The one story a page opens with. The headline runs across the top. Under it stand the publisher's own photograph of the event, or a large map of where it happened, and the deck beside it. */
export function LeadStory({ card, heading: H = "h2", context, compare, marker, cite = [] }: { card: CardData; heading?: "h2" | "h3"; context?: StoryContext; compare?: { href: string; sources: number }; marker?: string;
  /** The reports behind the story, for its Cite sources button. */
  cite?: CiteItem[] }) {
  const art = card.image || card.countries[0];
  return (
    <article className={`lead-story${art ? " has-art" : ""}${card.title.length > 90 ? " long" : ""}`}>
      {marker && <Marker>{marker}</Marker>}
      <H className="headline"><Link href={card.href}>{card.title}</Link></H>
      {art && <Picture image={card.image} alt={card.image?.caption ?? ""} country={card.countries[0]} caption priority ratio={card.image ? "3 / 2" : "8 / 5"} sizes="(max-width: 760px) 100vw, 600px" />}
      <div className="lead-text">
        {card.summary && <p className="standfirst">{card.summary}</p>}
        {card.note && <p className="figure-note">{card.note}.</p>}
        <CardMeta card={card} />
        {context && <Context context={context} />}
        {(compare || cite.length > 0) && <div className="actions row">{compare && <a className="btn" href={compare.href}>Compare {compare.sources} sources</a>}<CiteButton items={cite} label={CITE.story} what="for the reports in this story" /></div>}
      </div>
    </article>
  );
}

/** Columns that fold as the screen narrows. */
export const Columns = ({ at, children }: { at?: string; children: ReactNode }) => <div className="columns" style={at ? ({ "--at": at } as React.CSSProperties) : undefined}>{children}</div>;
