import type { ReactNode } from "react";
import { articleFor, site } from "@/lib/snapshot";
import type { Profile } from "@/content/profiles";
import type { Briefing, Passage } from "@/lib/briefing";
import { agencyOf, type Discrepancy } from "@/lib/compare";
import type { CurrentEvent } from "@/lib/current-events";
import type { StoryContext } from "@/lib/stories";
import { Differ } from "./coverage";
import { Context } from "./front";
import { EntrySources, EntryText } from "./story-parts";
import { Section, WikiText } from "./ui";

/** A publisher's own words, always with the report they come from. */
function Passages({ items }: { items: Passage[] }) {
  return (
    <ul className="passages">
      {items.map(({ text, article: a }) => <li key={a.id + text}><p>{text}</p><p className="small muted"><a href={a.url}>{a.publisher}</a></p></li>)}
    </ul>
  );
}

const Part = ({ id, title, open, children }: { id?: string; title: string; open?: boolean; children: ReactNode }) => <details id={id} open={open}><summary><h3>{title}</h3></summary><div className="stack">{children}</div></details>;

/**
 * The story in brief: one publisher's account, then what else is on record under four headings. A heading with nothing
 * behind it is left out, so a thin story has a short briefing.
 */
export function StoryBriefing({ briefing: b, context, entries, subject, differ, scale }: { briefing: Briefing; context?: StoryContext; entries: CurrentEvent[]; subject?: Profile; differ: Discrepancy[];
  /** Why the official figure in the headline is watched. */
  scale?: { text: string; name: string } }) {
  // The longer story an event belongs to says why it matters. A subject's history or description is background.
  const wider = context?.title === "The wider story" ? context : undefined;
  const about = context && context !== wider ? context : undefined;
  const page = subject && articleFor(subject.wiki);
  const { overview } = b;
  // Without a publisher's summary, the cited entry on this event opens the briefing.
  const opening = overview ? undefined : entries[0], others = opening ? entries.slice(1) : entries;
  const background = (about || page) && (
    <>
      {about && (!page || !about.source) && <Context context={about} plain />}
      {page && <WikiText article={page} paragraphs={1} retrieved={site.retrieved} />}
    </>
  );
  const parts = [
    (b.happened.length > 0 || others.length > 0) && (
      <Part key="happened" title="What happened" open>
        <Passages items={b.happened} />
        {others.map((e) => <div key={e.id}><p><EntryText event={e} /></p><EntrySources event={e} /></div>)}
      </Part>
    ),
    (wider || b.matters.length > 0 || scale) && (
      <Part key="matters" title="Why it matters" open>
        <Passages items={b.matters} />
        {scale && <p>{scale.name}: {scale.text}</p>}
        {wider && <Context context={wider} plain />}
      </Part>
    ),
    background && <Part key="background" title="Background">{background}</Part>,
    (b.open.length > 0 || differ.length > 0) && (
      // Figures that disagree are never hidden behind a click.
      <Part key="open" id={differ.length > 0 ? "differ" : undefined} title="Unresolved questions" open={differ.length > 0}>
        {differ.length > 0 && <Differ items={differ} />}
        <Passages items={b.open} />
      </Part>
    ),
  ].filter(Boolean);
  if (!overview && !opening && !parts.length) return null;
  if (!overview && !opening && background && parts.length === 1) return <Section id="background" title="Background"><div className="stack">{background}</div></Section>;
  const agency = overview && agencyOf(overview.article);
  return (
    <Section id="briefing" title="Briefing">
      {overview && <div className="overview"><p>{overview.text}</p><p className="small muted"><a href={overview.article.url}>{overview.article.publisher}</a>{agency ? `, text credited to ${agency}` : overview.article.author && overview.article.author.toLowerCase() !== overview.article.publisher.toLowerCase() ? `, by ${overview.article.author}` : ""}</p></div>}
      {opening && <div className="overview"><p><EntryText event={opening} /></p><EntrySources event={opening} /></div>}
      {parts.length > 0 && <div className="folds-list">{parts}</div>}
    </Section>
  );
}
