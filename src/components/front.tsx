import Link from "next/link";
import type { ReactNode } from "react";
import type { CardData } from "@/lib/card";
import type { StoryCluster } from "@/lib/cluster";
import type { DevelopingStory } from "@/lib/current-events";
import { formatDate, plural } from "@/lib/format";
import { eventHref, splitHeadline } from "@/lib/stories";
import { oneEach } from "./coverage";
import { CardImage } from "./media";
import { CardMeta } from "./ui";

export interface Update { when: string; text: string; href: string }

/** The one story a page opens with: a large photograph beside the headline, then what else has been reported. */
export function LeadStory({ card, heading: H = "h2", updates, updatesTitle }: { card: CardData; heading?: "h2" | "h3"; updates?: Update[]; updatesTitle?: string }) {
  return (
    <article className="lead-story">
      <CardImage card={card} priority ratio="4 / 3" sizes="(max-width: 860px) 100vw, 760px" />
      <div>
        <H className={`headline${card.title.length > 110 ? " long" : ""}`}><Link href={card.href}>{card.title}</Link></H>
        {card.summary && <p className="standfirst">{card.summary}</p>}
        <CardMeta card={card} />
        {updates && updates.length > 0 && (
          <div className="updates">
            <h3>{updatesTitle}</h3>
            <ul>{updates.map((u) => <li key={u.href + u.when}><span>{u.when}</span><a href={u.href}>{u.text}</a></li>)}</ul>
          </div>
        )}
      </div>
    </article>
  );
}

export const developingUpdates = (s: DevelopingStory, n = 3): Update[] => s.events.slice(0, n).map((e) => ({ when: formatDate(e.date, true).replace(/ \d{4}$/, ""), text: splitHeadline(e.text).title, href: eventHref(e) }));
/** What other publishers put at the top of their own report. */
export const otherHeadlines = (c: StoryCluster, n = 3): Update[] => oneEach(c).filter((a) => a.publisherId !== c.lead.publisherId).slice(0, n).map((a) => ({ when: a.publisher.replace(/ (News|Newsroom)$/, ""), text: a.title, href: a.url }));

/** A headline list where the number of publishers is the point. */
export function PublisherCounts({ clusters }: { clusters: StoryCluster[] }) {
  return (
    <ul className="list tight">
      {clusters.map((c) => (
        <li key={c.id} className="story brief">
          <h4 className="headline"><Link href={`/story/${c.id}`}>{c.lead.title}</Link></h4>
          <div className="meta"><strong>{plural(c.publishers.length, "publisher")}</strong><span>{c.publishers.slice(0, 3).join(", ")}{c.publishers.length > 3 ? " and others" : ""}</span></div>
        </li>
      ))}
    </ul>
  );
}

/** Two unequal parts separated by a rule. */
export const Columns = ({ at, children }: { at?: string; children: ReactNode }) => <div className="columns" style={at ? ({ "--at": at } as React.CSSProperties) : undefined}>{children}</div>;
