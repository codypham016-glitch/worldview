import Link from "next/link";
import type { ReactNode } from "react";
import { placeOf, type CardData } from "@/lib/card";
import type { StoryContext } from "@/lib/stories";
import { firstSentences } from "@/lib/text";
import { Picture, SubjectArt } from "./media";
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
export function LeadStory({ card, heading: H = "h2", context, compare, top, marker }: { card: CardData; heading?: "h2" | "h3";
  /** The homepage lead, set larger than anything else on the site, with what stands above its headline. */
  top?: ReactNode; marker?: ReactNode; context?: StoryContext; compare?: { href: string; sources: number } }) {
  const place = placeOf(card.title, card.countries), art = card.image || place, front = top !== undefined;
  return (
    <article className={`lead-story${front ? " front" : ""}${art || front ? " has-art" : ""}`}>
      <div className="lead-text">
        {top}
        {marker && <p>{marker}</p>}
        <H className="headline"><Link href={card.href}>{card.title}</Link></H>
        {card.summary && <p className="standfirst">{front ? firstSentences(card.summary, 2, 40) : card.summary}</p>}
        {card.note && <p className="figure-note">{card.note}.</p>}
        <CardMeta card={card} />
        {compare && <p className="actions"><a className="btn" href={compare.href}>Compare {compare.sources} sources</a></p>}
        {context && <Context context={context} short={front} />}
      </div>
      {art && <Picture image={card.image} alt={card.image?.caption ?? ""} country={place} caption priority ratio={card.image ? "3 / 2" : "8 / 5"} sizes="(max-width: 860px) 100vw, 800px" />}
      {!art && front && <SubjectArt hub={card.hubs[0]} />}
    </article>
  );
}

/** Columns that fold as the screen narrows. */
export const Columns = ({ at, children }: { at?: string; children: ReactNode }) => <div className="columns" style={at ? ({ "--at": at } as React.CSSProperties) : undefined}>{children}</div>;
