import Link from "next/link";
import type { ReactNode } from "react";
import type { CardData } from "@/lib/card";
import { plural } from "@/lib/format";
import type { StoryContext } from "@/lib/stories";
import { CardImage } from "./media";
import { CardMeta } from "./ui";

/** Why a report matters or what it belongs to, always with the page and source the words come from. */
export function Context({ context, heading: H = "h3" }: { context: StoryContext; heading?: "h2" | "h3" }) {
  return (
    <div className="context">
      <H>{context.title}</H>
      <p>{context.text}{context.source && <> <span className="muted">(<a href={context.source.url}>{context.source.name}</a>)</span></>}</p>
      <p className="small"><Link href={context.href}>{context.label}</Link></p>
    </div>
  );
}

/** The one story a page opens with. The headline comes first, and a photograph sits beside it only when one fits the story. */
export function LeadStory({ card, heading: H = "h2", context, compare }: { card: CardData; heading?: "h2" | "h3"; context?: StoryContext; compare?: { href: string; publishers: number } }) {
  return (
    <article className={`lead-story${card.image ? " has-art" : ""}`}>
      <div>
        <H className={`headline${card.title.length > 100 ? " long" : ""}`}><Link href={card.href}>{card.title}</Link></H>
        {card.summary && <p className="standfirst">{card.summary}</p>}
        <CardMeta card={card} />
        {context && <Context context={context} />}
        {compare && <p className="actions"><a className="btn" href={compare.href}>Compare {plural(compare.publishers, "publisher")}</a></p>}
      </div>
      {card.image && <CardImage card={card} priority ratio="4 / 3" sizes="(max-width: 760px) 100vw, 480px" />}
    </article>
  );
}

/** Columns that fold as the screen narrows. */
export const Columns = ({ at, children }: { at?: string; children: ReactNode }) => <div className="columns" style={at ? ({ "--at": at } as React.CSSProperties) : undefined}>{children}</div>;
