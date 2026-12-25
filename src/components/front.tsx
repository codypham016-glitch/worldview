import Link from "next/link";
import type { ReactNode } from "react";
import { placeOf, type CardData } from "@/lib/card";
import type { StoryContext } from "@/lib/stories";
import { firstSentences } from "@/lib/text";
import { Picture } from "./media";
import { CardMeta } from "./ui";

/** Why a report matters or what it belongs to, always with the page and source the words come from. */
export function Context({ context, plain, short }: { context: StoryContext; short?: boolean;
  /** The section around it already carries its title. */
  plain?: boolean }) {
  return (
    <div className="context">
      {!plain && <h3>{context.title}</h3>}
      <p>{short ? firstSentences(context.text, 1) : context.text}{context.source && <> <span className="muted">(<a href={context.source.url}>{context.source.name}</a>)</span></>}</p>
      <p className="small"><Link href={context.href}>{context.label}</Link></p>
    </div>
  );
}

/** The one story a page opens with. Beside it stands the publisher's own photograph of the event, or the place from orbit. */
export function LeadStory({ card, heading: H = "h2", context, compare, front, marker, priority = true }: { priority?: boolean; card: CardData; heading?: "h2" | "h3";
  /** The homepage lead: its picture on top, and only the first sentences of its text. */
  front?: boolean; marker?: ReactNode; context?: StoryContext; compare?: { href: string; sources: number } }) {
  const place = placeOf(card.title, card.countries), art = card.image || place;
  const text = (
      <div className="lead-text">
        {marker && <p>{marker}</p>}
        <H className="headline"><Link href={card.href}>{card.title}</Link></H>
        {card.summary && <p className="standfirst">{front ? firstSentences(card.summary, 2, 40) : card.summary}</p>}
        {card.note && <p className="figure-note">{card.note}.</p>}
        <CardMeta card={card} />
        {context && <Context context={context} short={front} />}
        {(front || compare) && <p className="row actions">{front && <Link className="btn" href={card.href}>Explore the story</Link>}{compare && <a className={front ? "btn quiet" : "btn"} href={compare.href}>Compare {compare.sources} sources</a>}</p>}
      </div>
  );
  return (
    <article className={`lead-story${front ? " front" : ""}${art ? " has-art" : ""}${front && card.image ? " photo" : ""}`}>
      {front ? <div className="wrap">{text}</div> : text}
      {art && <Picture image={card.image} alt={card.image?.caption ?? ""} country={place} caption priority={priority} wide={front} ratio={front ? "3 / 2" : card.image ? "3 / 2" : "8 / 5"} sizes={front ? "100vw" : "(max-width: 860px) 100vw, 800px"} />}
    </article>
  );
}

/** Columns that fold as the screen narrows. */
export const Columns = ({ at, children }: { at?: string; children: ReactNode }) => <div className="columns" style={at ? ({ "--at": at } as React.CSSProperties) : undefined}>{children}</div>;
