import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CountryChart, UsChart } from "@/components/data-parts";
import { SaveButton } from "@/components/keep-buttons";
import { HistoryLine, pointsOf } from "@/components/history-line";
import { Aside, ImageCreditsLink, LinkList, OnPage, PageHead, ProfileGrid, Section, Sources } from "@/components/ui";
import { EXPLAINER_PARTS, explainers, getExplainer, readingMinutes, type ExplainerPart } from "@/content/explainers";
import { getHub } from "@/content/hubs";
import { getIndicator, getUsIndicator } from "@/content/indicators";
import { getProfile } from "@/content/profiles";
import { getTimeline } from "@/content/timelines";
import { formatDate } from "@/lib/format";
import { hasIndicator } from "@/lib/snapshot";

export const revalidate = 21600;
export const dynamicParams = false;
export const generateStaticParams = () => explainers.map((x) => ({ slug: x.slug }));
/** Shorter names for the page menu. */
const SHORT: Partial<Record<ExplainerPart, string>> = { development: "Development", people: "People", turning: "Turning points", today: "Today", perspectives: "Perspectives", evidence: "Evidence", unresolved: "Open questions", further: "Further reading" };
type Params = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const x = getExplainer((await params).slug);
  return x ? { title: x.title, description: x.question } : {};
}

export default async function ExplainerPage({ params }: Params) {
  const x = getExplainer((await params).slug);
  if (!x) notFound();
  const hub = getHub(x.hub)!;
  const timeline = x.timeline ? getTimeline(x.timeline) : undefined;
  const people = x.profiles.flatMap((s) => getProfile(s) ?? []);
  const charts = (x.indicators ?? []).flatMap((slug) => {
    const us = getUsIndicator(slug), c = getIndicator(slug);
    return us ? [<UsChart key={slug} indicator={us} />] : c && hasIndicator(c.code) ? [<CountryChart key={slug} indicator={c} isos={["USA", "CHN", "DEU", "JPN"]} />] : [];
  });
  return (
    <div className="wrap library">
      <PageHead title={x.title} intro={x.question} crumbs={[["Data", "/research"], [hub.name, `/explore/${hub.slug}`]]} updated={`${readingMinutes(x)} min read. AI-assisted, not reviewed by a subject expert.${x.check ? ` Compared by AI with original sources on ${formatDate(x.check.on)}: ${x.check.covers}. The rest has not been compared yet.` : " Not yet compared with original sources."}`}
        actions={<SaveButton item={{ key: `explainer:${x.slug}`, href: `/research/explainers/${x.slug}`, title: x.title, type: "Explainer" }} />} />
      {timeline && <div style={{ paddingBottom: "var(--sp-48)" }}><HistoryLine points={pointsOf(timeline, 5)} now={<Link href={`/history/${timeline.slug}`}>Full timeline: {timeline.title}</Link>} /></div>}
      <OnPage items={EXPLAINER_PARTS.map(([id, label]) => [id, SHORT[id] ?? label])} />
      <div className="split">
        <article>
          <div className="prose">
            {EXPLAINER_PARTS.map(([id, label], n) => (
              <section key={id} id={id}>
                <h2 style={n === 0 ? { marginTop: 0 } : undefined}>{label}</h2>
                {x.parts[id].split(/\n+/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
                {id === "evidence" && charts.length > 0 && <div className="stack-lg figures">{charts}</div>}
              </section>
            ))}
            <p className="attribution">AI-assisted summary, drafted from the sources below. Check the sources before relying on a detail.</p>
          </div>
        </article>
        <aside className="stack-lg">
          <Aside title="Terms used here"><dl className="stack">{x.terms.map((t) => <div key={t.term}><dt><strong>{t.term}</strong></dt><dd className="small muted">{t.meaning}</dd></div>)}</dl></Aside>
          <Aside title="Other explainers"><LinkList items={explainers.filter((o) => o !== x).map((o) => ({ href: `/research/explainers/${o.slug}`, title: o.title }))} /></Aside>
        </aside>
      </div>
      <div style={{ height: "var(--space)" }} />
      {people.length > 0 && <Section reference title="People and institutions in this explainer"><ProfileGrid items={people} /><ImageCreditsLink /></Section>}
      <Section reference title="Sources"><Sources items={x.sources} /></Section>
    </div>
  );
}
