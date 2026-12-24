import Link from "next/link";
import type { ReactNode } from "react";
import type { Profile } from "@/content/profiles";
import type { Explainer } from "@/content/explainers";
import type { Timeline } from "@/content/types";
import type { CurrentEvent, DevelopingStory } from "@/lib/current-events";
import { storySlug } from "@/lib/current-events";
import { formatDate, plural } from "@/lib/format";
import { getCountry, mainLeaders } from "@/lib/snapshot";
import type { StoryCluster } from "@/lib/cluster";
import { ATTRIBUTED, CONTESTED, eventHref } from "@/lib/stories";
import { cleanIntro } from "@/lib/text";
import type { LiveArticle } from "@/lib/wikipedia";
import { HistoryLine, pointsOf } from "./history-line";
import { isDrawing, Picture, type PictureProps } from "./media";
import { Aside, Crumbs, LinkList, ProfileCard, Section, timelineLink, type Crumb } from "./ui";

/** Opens a story. A photograph runs wide below the headline. Without one, a small locator map sits beside it. */
export function StoryTop({ crumbs, title, standfirst, meta, actions, picture }: { crumbs: Crumb[]; title: string; standfirst?: string; meta: ReactNode; actions: ReactNode; picture: PictureProps }) {
  const head = (
    <header className="story-head">
      <Crumbs items={crumbs} />
      <h1 className={title.length > 95 ? "long" : undefined}>{title}</h1>
      {standfirst && <p className="standfirst">{standfirst}</p>}
      <div className="meta">{meta}</div>
      <div className="row actions">{actions}</div>
    </header>
  );
  const { image } = picture;
  // Only a photograph with enough detail fills the page. Maps and small pictures stay beside the headline, uncropped.
  if (image && (isDrawing(image) || image.width < 900)) {
    const ratio = String(Math.min(1.9, Math.max(0.8, image.width / image.height)));
    return <div className="story-top">{head}<Picture {...picture} story caption priority contain={isDrawing(image)} ratio={ratio} sizes="(max-width: 860px) 100vw, 400px" /></div>;
  }
  if (image) return <>{head}<div className="story-photo"><Picture {...picture} story caption priority sizes="(max-width: 1400px) 100vw, 1320px" /></div></>;
  return <div className="story-top">{head}<Picture {...picture} priority /></div>;
}

/** The entry's own words, with links to the articles it mentions. */
export function EntryText({ event }: { event: CurrentEvent }) {
  return <>{event.segments.map((s, i) => (s.article ? <a key={i} href={`https://en.wikipedia.org/wiki/${encodeURIComponent(s.article.replace(/ /g, "_"))}`}>{s.text}</a> : <span key={i}>{s.text}</span>))}</>;
}

export function EntrySources({ event }: { event: CurrentEvent }) {
  return <p className="small muted">Reported by {event.sources.map((s, i) => <span key={s.url}>{i > 0 && ", "}<a href={s.url}>{s.publisher}</a></span>)}</p>;
}

export function EntryList({ events, link = true }: { events: CurrentEvent[]; link?: boolean }) {
  return (
    <ol className="years">
      {events.map((e) => (
        <li key={e.id} id={e.id}>
          <span className="when"><time dateTime={e.date}>{link ? <Link href={eventHref(e)}>{formatDate(e.date, true)}</Link> : formatDate(e.date, true)}</time></span>
          <div>
            <p style={{ color: "var(--ink)", margin: 0, fontSize: "var(--t-body)" }}><EntryText event={e} /></p>
            <EntrySources event={e} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The two halves of every story page: what holds up, and what does not yet. */
function KnownAndUnclear({ known, unclear }: { known: ReactNode; unclear: ReactNode }) {
  return (
    <div className="halves section">
      <section id="known"><h2 className="half-title">What we know</h2>{known}</section>
      <section id="unclear"><h2 className="half-title">What is still unclear</h2>{unclear}</section>
    </div>
  );
}
const NoEditor = () => <p className="small muted" style={{ marginTop: 18 }}>This sorting follows fixed rules on wording and number of sources. No editor has listed the open questions yet. <Link href="/sources#stories">How it works</Link></p>;

/** Splits entries by how well they are supported. The rule is mechanical and explained to the reader. */
export function Certainty({ events }: { events: CurrentEvent[] }) {
  const publishers = (e: CurrentEvent) => new Set(e.sources.map((s) => s.publisher.toLowerCase())).size;
  const contested = events.filter((e) => CONTESTED.test(e.text) || ATTRIBUTED.test(e.text));
  const known = events.filter((e) => !contested.includes(e) && publishers(e) > 1).slice(0, 5);
  const single = events.filter((e) => !contested.includes(e) && publishers(e) === 1);
  const row = (e: CurrentEvent) => <li key={e.id}><p>{e.text}</p><EntrySources event={e} /></li>;
  return (
    <KnownAndUnclear
      known={<>
        <p className="small muted">Entries that cite two or more publishers and do not rest on one side’s account.</p>
        {known.length ? <ul className="list ruled">{known.map(row)}</ul> : <p style={{ marginTop: 16 }}>No entry meets that test yet. {single.length > 0 && `${plural(single.length, "entry rests", "entries rest")} on a single report.`}</p>}
        {known.length > 0 && single.length > 0 && <p className="small muted" style={{ marginTop: 18 }}>{plural(single.length, "other entry rests", "other entries rest")} on a single report.</p>}
      </>}
      unclear={<>
        <p className="small muted">Entries that repeat what one side says, or contain accusations, denials or unconfirmed claims.</p>
        {contested.length ? <ul className="list ruled">{contested.slice(0, 5).map(row)}</ul> : <p style={{ marginTop: 16 }}>No entry uses the language of a disputed claim. That does not mean everything is settled.</p>}
        <NoEditor />
      </>}
    />
  );
}

/** The same split for grouped publisher reports, where only headlines and short summaries are available. */
export function ReportCertainty({ story }: { story: StoryCluster }) {
  const reporting = story.articles.filter((a) => a.category !== "Opinion");
  const names = [...new Set(reporting.map((a) => a.publisher))];
  const claims = reporting.filter((a) => CONTESTED.test(`${a.title}. ${a.summary}`) || ATTRIBUTED.test(`${a.title}. ${a.summary}`));
  const plain = reporting.filter((a) => !claims.includes(a));
  const row = (a: StoryCluster["articles"][number]) => <li key={a.id}><p><a href={a.url} className="plain">{a.title}</a></p><p className="small muted">{a.publisher}</p></li>;
  return (
    <KnownAndUnclear
      known={names.length > 1 ? <>
        <p>{plural(names.length, "publisher")} have reported this event: {names.join(", ")}. Some may rely on the same news agency.</p>
        {plain.length > 0 && <><p className="small muted" style={{ marginTop: 14 }}>These reports state what happened in their own voice.</p><ul className="list ruled tight">{plain.slice(0, 5).map(row)}</ul></>}
      </> : <p>Only {names[0]} has reported this among the publishers connected here. Treat the details as preliminary until another newsroom confirms them.</p>}
      unclear={<>
        {claims.length ? <><p>These reports attribute key points to someone else, or mention claims, denials or accusations.</p><ul className="list ruled tight">{claims.slice(0, 5).map(row)}</ul></> : <p>None of the headlines or summaries uses the language of a disputed claim. The full reports may still raise doubts.</p>}
        <NoEditor />
      </>}
    />
  );
}

/** Places a report at the end of the timeline it belongs to. */
export function StoryHistory({ timeline, title }: { timeline?: Timeline; title: string }) {
  if (!timeline) return null;
  return (
    <Section id="history" title="How it got to this point" more={{ href: `/history/${timeline.slug}`, label: `Full timeline: ${timeline.title}` }}>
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
      {developing.length > 0 && <Aside title="Related stories"><LinkList items={developing.map((s) => ({ href: `/developing/${storySlug(s.article)}`, title: s.label, note: `${plural(s.events.length, "update")}, latest ${formatDate(s.latest, true)}` }))} /></Aside>}
    </aside>
  );
}
