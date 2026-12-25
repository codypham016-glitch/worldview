import Link from "next/link";
import type { ReactNode } from "react";
import type { Profile } from "@/content/profiles";
import type { Explainer } from "@/content/explainers";
import type { Timeline } from "@/content/types";
import type { CurrentEvent, DevelopingStory } from "@/lib/current-events";
import { storySlug } from "@/lib/current-events";
import { formatDate, plural } from "@/lib/format";
import { getCountry, mainLeaders } from "@/lib/snapshot";
import { eventHref } from "@/lib/stories";
import { cleanIntro } from "@/lib/text";
import type { LiveArticle } from "@/lib/wikipedia";
import { HistoryLine, pointsOf } from "./history-line";
import { isDrawing, Picture, type PictureProps } from "./media";
import { Aside, Crumbs, LinkList, Marker, ProfileCard, Section, timelineLink, type Crumb } from "./ui";

/** Opens a story with its headline first. A picture sits beside it, cropped only when it is a photograph. Without one, a large locator map shows the place. */
export function StoryTop({ crumbs, title, standfirst, meta, flags, actions, picture, marker }: { marker?: string; flags?: ReactNode; crumbs: Crumb[]; title: string; standfirst?: string; meta: ReactNode; actions: ReactNode; picture: PictureProps }) {
  const { image, country } = picture;
  const drawing = isDrawing(image), photo = image && !drawing && image.width >= 900;
  const ratio = photo ? "3 / 2" : image ? String(Math.min(1.9, Math.max(0.8, image.width / image.height))) : "8 / 5";
  return (
    <div className={`story-top${image || country ? " has-art" : ""}${photo ? " wide-art" : ""}`}>
      <header className="story-head">
        <Crumbs items={crumbs} />
        {marker && <Marker>{marker}</Marker>}
        <h1 className={title.length > 95 ? "long" : undefined}>{title}</h1>
        {standfirst && <p className="standfirst">{standfirst}</p>}
        <div className="meta one-line">{meta}</div>
        {flags && <div className="meta flags">{flags}</div>}
        <div className="row actions">{actions}</div>
      </header>
      {(image || country) && <Picture {...picture} caption priority contain={drawing} ratio={ratio} sizes="(max-width: 860px) 100vw, 520px" />}
    </div>
  );
}

/** The entry's own words, with links to the articles it mentions. */
export function EntryText({ event }: { event: CurrentEvent }) {
  return <>{event.segments.map((s, i) => (s.article ? <a key={i} href={`https://en.wikipedia.org/wiki/${encodeURIComponent(s.article.replace(/ /g, "_"))}`}>{s.text}</a> : <span key={i}>{s.text}</span>))}</>;
}

export function EntrySources({ event }: { event: CurrentEvent }) {
  return <p className="small muted">Wikipedia entry, citing {event.sources.map((s, i) => <span key={s.url}>{i > 0 && ", "}<a href={s.url}>{s.publisher}</a></span>)}</p>;
}

export function EntryList({ events, link = true }: { events: CurrentEvent[]; link?: boolean }) {
  return (
    <ol className="years">
      {events.map((e) => (
        <li key={e.id} id={e.id}>
          <span className="when"><time dateTime={e.date}>{link ? <Link href={eventHref(e)}>{formatDate(e.date)}</Link> : formatDate(e.date)}</time></span>
          <div>
            <p style={{ color: "var(--text)", margin: 0, fontSize: "var(--fs-17)" }}><EntryText event={e} /></p>
            <EntrySources event={e} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Places a report at the end of the timeline it belongs to. */
export function StoryHistory({ timeline, title }: { timeline?: Timeline; title: string }) {
  if (!timeline) return null;
  return (
    <Section id="history" title="How it got here" more={{ href: `/history/${timeline.slug}`, label: `Full timeline: ${timeline.title}` }}>
      <HistoryLine points={pointsOf(timeline, 4)} now={<strong style={{ fontWeight: 500 }}>{title}</strong>} />
    </Section>
  );
}

export function CoverageTable({ rows, caption }: { rows: { name: string; count: number; urls: string[] }[]; caption: string }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={caption}>
      <table>
        <caption>{caption}</caption>
        <thead><tr><th scope="col">Publisher</th><th scope="col" className="num">Reports</th><th scope="col">Read the original</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <th scope="row">{r.name}</th><td className="num">{r.count}</td>
              <td>{r.urls.slice(0, 6).map((u, i) => <span key={u}>{i > 0 && ", "}<a href={u}>{new URL(u).hostname.replace(/^www\./, "")}{r.urls.length > 1 ? ` ${i + 1}` : ""}</a></span>)}{r.urls.length > 6 && ` and ${r.urls.length - 6} more in the entries above`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LiveBackground({ article, paragraphs = 3 }: { article: LiveArticle; paragraphs?: number }) {
  return (
    <div className="prose">
      {cleanIntro(article.intro).split(/\n+/).filter(Boolean).slice(0, paragraphs).map((p, i) => <p key={i}>{p}</p>)}
      <p className="attribution">Opening of Wikipedia&rsquo;s article <a href={article.revision ? `https://en.wikipedia.org/w/index.php?oldid=${article.revision}` : article.url}>{article.title}</a>, checked within the last 6 hours. Anyone can edit it, so follow its citations for important facts. <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
    </div>
  );
}

/** Everything on the site that a story touches, for the side column. */
export function Connections({ people, countries, developing, timelines, explainers, children }: { people: Profile[]; countries: string[]; developing: DevelopingStory[]; timelines: Timeline[]; explainers: Explainer[]; children?: ReactNode }) {
  const places = countries.slice(0, 5).flatMap((iso) => getCountry(iso) ?? []);
  return (
    <aside className="stack-lg" aria-label="Connected pages">
      {children}
      {people.length > 0 && <Aside title="Key people and organizations"><ul className="stack">{people.slice(0, 6).map((p) => <li key={p.slug}><ProfileCard profile={p} /></li>)}</ul></Aside>}
      {places.length > 0 && <Aside title="Countries"><LinkList items={places.map((c) => ({ href: `/country/${c.iso3.toLowerCase()}`, title: c.name, note: mainLeaders(c).map((l) => `${l.title}: ${l.name}`).join(". ") || c.subregion }))} /></Aside>}
      {timelines.length > 0 && <Aside title="Related timelines"><LinkList items={timelines.map(timelineLink)} /></Aside>}
      {explainers.length > 0 && <Aside title="Explainers"><LinkList items={explainers.map((x) => ({ href: `/research/explainers/${x.slug}`, title: x.title, note: x.question }))} /></Aside>}
      {developing.length > 0 && <Aside title="Related stories"><LinkList items={developing.map((s) => ({ href: `/developing/${storySlug(s.article)}`, title: s.label, note: `${plural(s.events.length, "update")}, latest ${formatDate(s.latest)}` }))} /></Aside>}
    </aside>
  );
}
