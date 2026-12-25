import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Columns } from "@/components/front";
import { HistoryLine, pointsOf } from "@/components/history-line";
import { SaveButton } from "@/components/keep-buttons";
import { Picture } from "@/components/media";
import { Aside, ImageCreditsLink, LinkList, OnPage, PageHead, ProfileGrid, Section, timelineLink } from "@/components/ui";
import { TimelineExplorer } from "@/components/timeline-explorer";
import { checkOf } from "@/content/checks";
import { explainers } from "@/content/explainers";
import { getHub } from "@/content/hubs";
import { getProfile } from "@/content/profiles";
import { getTimeline, questionFor, timelines } from "@/content/timelines";
import type { Timeline, TimelineEvent } from "@/content/types";
import { formatDate } from "@/lib/format";
import { articleFor, eventImage, imageFor, revisionUrl, site } from "@/lib/snapshot";

export const revalidate = 86400;
export const dynamicParams = false;
export const generateStaticParams = () => timelines.map((t) => ({ topic: t.slug }));
type Params = { params: Promise<{ topic: string }> };
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const t = getTimeline((await params).topic);
  return t ? { title: t.title, description: t.summary } : {};
}

function Turn({ e, t, big }: { e: TimelineEvent; t: Timeline; big?: boolean }) {
  const image = eventImage(e);
  return (
    <article className={big ? "story feature" : "story"}>
      {big && <Picture image={image} alt={image?.caption ?? e.title} hub={t.hub} sizes="(max-width: 760px) 100vw, 640px" />}
      <p className="muted small">{formatDate(e.date)}</p>
      <h3 className="headline"><Link href={`/history/${t.slug}/${e.slug}`}>{e.title}</Link></h3>
      <p>{e.significance}</p>
    </article>
  );
}

export default async function Topic({ params }: Params) {
  const t = getTimeline((await params).topic);
  if (!t) notFound();
  const hub = getHub(t.hub)!;
  const turning = t.events.filter((e) => e.turning);
  const main = turning.find((e) => eventImage(e)) ?? turning[0]!;
  const image = imageFor(t.wiki) ?? turning.map(eventImage).find(Boolean);
  const article = articleFor(t.wiki);
  const checked = t.events.flatMap((e) => checkOf(t.slug, e.slug) ?? []);
  const guide = explainers.find((x) => x.timeline === t.slug);
  return (
    <div className="wrap">
      <PageHead title={t.title} intro={<><strong style={{ display: "block", marginBottom: "var(--sp-8)", fontWeight: 600 }}>{questionFor(t)}</strong>{t.summary}</>} crumbs={[["Timelines", "/history"], [hub.name, `/explore/${hub.slug}`]]}
        actions={<SaveButton item={{ key: `timeline:${t.slug}`, href: `/history/${t.slug}`, title: t.title, type: "Timeline" }} />}
        updated={`AI-assisted. Not reviewed by a subject expert. ${checked.length} of ${t.events.length} events compared with an original source.`}
        art={<Picture image={image} alt={image?.caption ?? t.title} hub={t.hub} caption priority />} />
      <HistoryLine points={pointsOf(t, 5)} now={<a href="#today">Where things stand</a>} />
      <div style={{ height: 40 }} />
      <OnPage items={[["origins", "Origins"], ["timeline", "Timeline"], ["turning", "Turning points"], ["people", "People"], ["consequences", "Consequences"], ["today", "Today"], ["sources", "Sources"]]} />
      <div className="split">
        <div className="prose">
          <h2 id="origins" style={{ marginTop: 0 }}>Origins</h2><p>{t.origins}</p>
          <h2>Early developments</h2><p>{t.early}</p>
        </div>
        <aside className="stack-lg">
          {guide && <Aside title="New to this?"><LinkList items={[{ href: `/research/explainers/${guide.slug}`, title: guide.title, note: guide.question }]} /></Aside>}
          <Aside title="Related timelines"><LinkList items={t.related.flatMap((s) => getTimeline(s) ?? []).map(timelineLink)} /></Aside>
        </aside>
      </div>
      <Section id="timeline" title="Timeline">
        <TimelineExplorer today={new Date().toISOString().slice(0, 10)} items={t.events.map((e) => ({ id: e.slug, date: e.date, end: e.end, title: e.title, summary: e.summary, href: `/history/${t.slug}/${e.slug}`, turning: e.turning }))} />
      </Section>
      <Section id="turning" title="Major turning points">
        <Columns at="minmax(0, 6fr) minmax(0, 6fr)">
          <Turn e={main} t={t} big />
          <ul className="list">{turning.filter((e) => e !== main).slice(0, 5).map((e) => <li key={e.slug}><Turn e={e} t={t} /></li>)}</ul>
        </Columns>
      </Section>
      <Section reference id="people" title="Important people and institutions"><ProfileGrid items={t.profiles.flatMap((s) => getProfile(s) ?? [])} /><ImageCreditsLink /></Section>
      <div className="prose" style={{ paddingBottom: "var(--space)" }}>
        <h2 id="consequences" style={{ marginTop: 0 }}>Long-term consequences</h2><p>{t.consequences}</p>
        <h2 id="today">The situation today</h2><p>{t.today}</p>
        <h2>How it may develop</h2><p>{t.next}</p>
        <p className="attribution">AI-assisted. {t.sources ? "Some dates and facts in these passages were compared with the sources below. The rest has" : "These overview passages have"} not been compared with original sources line by line. Each event above says what was checked.</p>
      </div>
      <Section reference id="sources" title="Sources and further reading">
        <LinkList items={[...(article ? [{ href: revisionUrl(article), title: `Wikipedia: ${article.title}`, note: `Reference work, revision read on ${formatDate(site.retrieved)}` }] : []), ...[...new Map([...(t.sources ?? []), ...checked.flatMap((c) => [c.source, ...(c.also ?? [])]), ...t.events.flatMap((e) => e.sources ?? [])].map((s) => [s.url, s])).values()].map((s) => ({ href: s.url, title: s.title, note: s.category }))]} />
      </Section>
    </div>
  );
}
