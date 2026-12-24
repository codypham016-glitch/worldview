import type { Metadata } from "next";
import Link from "next/link";
import { CountryChart, ResearchList } from "@/components/data-parts";
import { Columns } from "@/components/front";
import { Picture } from "@/components/media";
import { LinkList, PageHead, Section, SectionTabs } from "@/components/ui";
import { explainers, readingMinutes } from "@/content/explainers";
import { countryIndicators, getIndicator } from "@/content/indicators";
import { models, papers, reports } from "@/content/library";
import { getTimeline, questionFor, timelines } from "@/content/timelines";
import { plural } from "@/lib/format";
import { getMedicalResearch, getPreprints } from "@/lib/public-data";
import { hasIndicator, imageFor } from "@/lib/snapshot";
import { inSentence } from "@/lib/text";

export const metadata: Metadata = { title: "Research and data", description: "Explainers, landmark papers, regular reports, country statistics and new research, each linked to its original." };
export const revalidate = 21600;

const LANDMARKS = ["turing-1950", "double-helix-1953", "lemons-1970", "crispr-2012", "gravitational-waves-2016", "attention-2017"];
/** Explainers with a photograph from the history they cover. */
const guides = explainers.map((x) => { const t = x.timeline ? getTimeline(x.timeline) : undefined; return { x, image: t && imageFor(t.wiki) }; });

export default async function Research() {
  const [medical, preprints] = await Promise.all([getMedicalResearch(), getPreprints("technology")]);
  const charted = countryIndicators.filter((i) => hasIndicator(i.code));
  const lead = guides.find((g) => g.x.slug === "large-language-models") ?? guides[0]!;
  const mortality = getIndicator("child-mortality")!;
  return (
    <div className="wrap">
      <SectionTabs of="Research" current="/research" />
      <PageHead title="Research and data" intro="Go past the headline to the evidence. Everything here names its author or institution, and links to the original." />
      <Section title="Start with a question" intro="Explainers for readers new to a subject, from its origins to what is still unresolved.">
        <Columns at="minmax(0, 6fr) minmax(0, 6fr)">
          <article className="story feature">
            {lead.image && <Picture image={lead.image} alt={lead.image.caption ?? lead.x.title} hub={lead.x.hub} priority sizes="(max-width: 760px) 100vw, 580px" ratio="16 / 9" />}
            <h3 className="headline"><Link href={`/research/explainers/${lead.x.slug}`}>{lead.x.question}</Link></h3>
            <div className="meta"><strong>{lead.x.title}</strong><span>{readingMinutes(lead.x)} min read</span></div>
          </article>
          <ul className="list">{guides.filter((g) => g !== lead).map(({ x }) => <li key={x.slug} className="story"><h3 className="headline"><Link href={`/research/explainers/${x.slug}`}>{x.question}</Link></h3><div className="meta"><strong>{x.title}</strong><span>{readingMinutes(x)} min read</span></div></li>)}</ul>
        </Columns>
        <div className="sub">
          <h3 className="column-title">Answered by a timeline</h3>
          <p className="inline-links">{timelines.filter((t) => !explainers.some((x) => x.timeline === t.slug)).slice(0, 6).map((t) => <Link key={t.slug} href={`/history/${t.slug}`}>{questionFor(t)}</Link>)}</p>
        </div>
      </Section>

      <Section title="Explore the data" more={{ href: "/research/data", label: "Data library" }} intro="Official statistics by country and year. Every chart can be read as a table.">
        <Columns at="minmax(0, 8fr) minmax(0, 4fr)">
          <CountryChart indicator={mortality} isos={["WLD", "IND", "NGA", "USA"]} title="Child deaths have fallen almost everywhere, but not equally" />
          <div className="stack-lg">
            <div><h3 className="column-title">Countries compared</h3><p className="inline-links stacked">{charted.map((i) => <Link key={i.slug} href={`/research/data/${i.slug}`}>{i.name}</Link>)}</p></div>
            <div><h3 className="column-title">More to explore</h3><LinkList items={[{ href: "/economy", title: "US economy", note: "Nine official measures with their full history" }, { href: "/elections", title: "US presidential elections", note: "Results by state since 2000" }, { href: "/history/then-and-now", title: "Then and now", note: "Any two years, side by side" }, { href: "/research/models", title: "AI model directory", note: plural(models.length, "notable release") }]} /></div>
          </div>
        </Columns>
      </Section>

      <Section title="Papers that changed a field" more={{ href: "/research/papers", label: `All ${papers.length} papers` }} intro="What each one found, and where its limits are.">
        <ol className="years">
          {[...papers].filter((p) => LANDMARKS.includes(p.slug)).sort((a, b) => a.year - b.year).map((p) => (
            <li key={p.slug}><span className="when">{p.year}</span><div><h3><Link href={`/research/papers#${p.slug}`}>{p.title}</Link></h3><p>{p.finding}</p><p className="small">{p.authors}, {p.venue}. {p.status}.</p></div></li>
          ))}
        </ol>
      </Section>

      <Section title="New research" intro="Read from the original archives. A single new study is evidence, not a settled answer.">
        <div className="halves">
          <div><h3 className="column-title">Medicine, peer reviewed</h3><ResearchList limit={4} result={medical} source="PubMed" url="https://pubmed.ncbi.nlm.nih.gov/" note="Trials and reviews from leading medical journals." /></div>
          <div><h3 className="column-title">AI and computing, preprints</h3><ResearchList limit={4} result={preprints} source="arXiv" url="https://arxiv.org/list/cs.AI/recent" note="Not peer reviewed. Treat every result as provisional." /></div>
        </div>
      </Section>

      <Section title="Regular reports" more={{ href: "/research/papers#reports", label: `All ${reports.length} reports` }} intro="Publications that governments and institutions update on a schedule.">
        <ul className="terms">{reports.slice(0, 7).map((r) => <li key={r.url}><a href={r.url}>{r.title}</a><span>{r.about} {r.publisher}, {inSentence(r.cadence)}.</span></li>)}</ul>
      </Section>
    </div>
  );
}
