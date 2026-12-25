import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SaveButton } from "@/components/keep-buttons";
import { Picture } from "@/components/media";
import { HistoryLine } from "@/components/history-line";
import { EntryCheck } from "@/components/support";
import { Aside, Crumbs, Facts, LinkList, ProfileCard, Section, WikiText } from "@/components/ui";
import { checkOf } from "@/content/checks";
import { getProfile } from "@/content/profiles";
import { allEvents, getTimeline } from "@/content/timelines";
import { formatDate, formatSpan } from "@/lib/format";
import { articleFor, imageFor, revisionUrl, site } from "@/lib/snapshot";

export const dynamicParams = false;
export const generateStaticParams = () => allEvents.map((e) => ({ topic: e.timeline.slug, event: e.slug }));
type Params = { params: Promise<{ topic: string; event: string }> };
const find = async (params: Params["params"]) => { const { topic, event } = await params; const t = getTimeline(topic); const i = t?.events.findIndex((e) => e.slug === event) ?? -1; return { t, i, e: t?.events[i] }; };
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { e } = await find(params);
  return e ? { title: `${e.title} (${e.date.slice(0, 4)})`, description: e.summary } : {};
}

export default async function EventPage({ params }: Params) {
  const { t, e, i } = await find(params);
  if (!t || !e) notFound();
  const article = articleFor(e.wiki);
  const image = imageFor(e.wiki);
  const check = checkOf(t.slug, e.slug);
  // The source an entry was compared with comes first, and is named once.
  const sources = [...new Map([...(check ? [check.source, ...(check.also ?? [])] : []), ...(e.sources ?? [])].map((s) => [s.url, s])).values()];
  const people = (e.people ?? []).flatMap((s) => getProfile(s) ?? []);
  // This event with its neighbors, so the reader sees what led to it and what followed.
  const around = t.events.slice(Math.max(0, i - 2), i + 3);
  const elsewhere = allEvents.filter((x) => x.timeline.slug !== t.slug && Math.abs(Number(x.date.slice(0, 4)) - Number(e.date.slice(0, 4))) <= 1).slice(0, 4);
  return (
    <div className="wrap">
      <header className="story-head">
        <Crumbs items={[["Timelines", "/history"], [t.title, `/history/${t.slug}`]]} />
        <h1>{e.title}</h1>
        <p className="standfirst">{e.summary}</p>
        <div className="meta"><strong>{formatSpan(e.date, e.end)}</strong>{e.place && <span>{e.place}</span>}{e.turning && <span>Turning point</span>}</div>
        <EntryCheck check={check} linked={Boolean(e.sources?.length)} />
        <div className="row actions"><SaveButton item={{ key: `event:${t.slug}/${e.slug}`, href: `/history/${t.slug}/${e.slug}`, title: e.title, type: "Historical event" }} /></div>
      </header>
      <div className="split">
        <div>
          {image && <div className="event-photo" style={{ marginBottom: "var(--sp-48)" }}><Picture image={image} alt={image.caption ?? e.title} hub={t.hub} caption priority ratio={String(Math.min(1.9, Math.max(1.1, image.width / image.height)))} sizes="(max-width: 1080px) 100vw, 900px" /></div>}
          <Section title="Why it matters"><p className="prose">{e.significance}</p></Section>
          <Section title="Background and main developments">{article ? <WikiText article={article} retrieved={site.retrieved} paragraphs={5} /> : <p>No background text is stored for this event. Follow the sources below.</p>}</Section>
          <Section title="What came before and after" more={{ href: `/history/${t.slug}#timeline`, label: "Full timeline" }}>
            <HistoryLine points={around.map((x) => ({ year: x.date.slice(0, 4), title: x.title, href: `/history/${t.slug}/${x.slug}` }))} current={`/history/${t.slug}/${e.slug}`} />
          </Section>
          <Section reference title="Sources">
            <LinkList items={[...sources.map((s) => ({ href: s.url, title: s.title, note: s.category })), ...(article ? [{ href: revisionUrl(article), title: `Wikipedia: ${article.title}`, note: `Reference work, revision read on ${formatDate(site.retrieved)}. It lists its own primary and secondary sources` }] : [])]} />
          </Section>
        </div>
        <aside className="stack-lg">
          <Aside title="At a glance"><Facts rows={[["Date", formatSpan(e.date, e.end)], ["Place", e.place ?? ""], ["Topic", t.title]]} /></Aside>
          {people.length > 0 && <Aside title="People and organizations"><ul className="stack">{people.map((p) => <li key={p.slug}><ProfileCard profile={p} /></li>)}</ul></Aside>}
          {elsewhere.length > 0 && <Aside title="Around the same time"><LinkList items={elsewhere.map((x) => ({ href: `/history/${x.timeline.slug}/${x.slug}`, title: x.title, note: `${x.date.slice(0, 4)}, ${x.timeline.title}` }))} /></Aside>}
        </aside>
      </div>
    </div>
  );
}
