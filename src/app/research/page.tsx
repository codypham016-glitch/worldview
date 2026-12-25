import type { Metadata } from "next";
import Link from "next/link";
import { CountryChart, ResearchList } from "@/components/data-parts";
import { Columns } from "@/components/front";
import { LinkList, PageHead, Section, SectionTabs } from "@/components/ui";
import { explainers, readingMinutes } from "@/content/explainers";
import { countryIndicators, getIndicator } from "@/content/indicators";
import { models, papers, reports } from "@/content/library";
import { questionFor, timelines } from "@/content/timelines";
import { plural } from "@/lib/format";
import { getMedicalResearch, getPreprints } from "@/lib/public-data";
import { hasIndicator } from "@/lib/snapshot";
import { firstSentences, inSentence } from "@/lib/text";

export const metadata: Metadata = { title: "Research library", description: "Explainers, landmark papers, regular reports, country statistics and new research, each linked to its original." };
export const revalidate = 21600;

const LANDMARKS = ["turing-1950", "double-helix-1953", "lemons-1970", "crispr-2012", "gravitational-waves-2016", "attention-2017"];

export default async function Research() {
  const [medical, preprints] = await Promise.all([getMedicalResearch(), getPreprints("technology")]);
  const charted = countryIndicators.filter((i) => hasIndicator(i.code));
  const lead = explainers.find((x) => x.slug === "large-language-models") ?? explainers[0]!;
  const mortality = getIndicator("child-mortality")!;
  return (
    <div className="wrap">
      <SectionTabs of="Data" current="/research" />
      <PageHead title="Research library" intro="Explore the ideas and evidence behind the news." />
      <nav className="jump" aria-label="Browse the library">{[["Explainers", "#explainers"], ["Timelines", "/history"], ["Data", "/research/data"], ["Papers", "/research/papers"]].map(([name, href]) => <Link key={href} className="chip" href={href!}>{name}</Link>)}</nav>
      <Section id="explainers" title="Start with a question">
        <Columns at="minmax(0, 6fr) minmax(0, 6fr)">
          <article className="story feature lead-explainer">
            <h3 className="headline"><Link href={`/research/explainers/${lead.slug}`}>{lead.question}</Link></h3>
            <p className="report-text">{firstSentences(lead.parts.overview, 3)}</p>
            <div className="meta"><strong>{lead.title}</strong><span>{readingMinutes(lead)} min read</span></div>
            <p><Link className="btn" href={`/research/explainers/${lead.slug}`}>Read the explainer</Link></p>
          </article>
          <ul className="list">{explainers.filter((x) => x !== lead).map((x) => <li key={x.slug} className="story"><h3 className="headline"><Link href={`/research/explainers/${x.slug}`}>{x.question}</Link></h3><div className="meta"><strong>{x.title}</strong><span>{readingMinutes(x)} min read</span></div></li>)}</ul>
        </Columns>
        <div className="sub">
          <h3 className="column-title">Answered by a timeline</h3>
          <p className="inline-links">{timelines.filter((t) => !explainers.some((x) => x.timeline === t.slug)).slice(0, 6).map((t) => <Link key={t.slug} href={`/history/${t.slug}`}>{questionFor(t)}</Link>)}</p>
        </div>
      </Section>

      <Section title="Explore the data" more={{ href: "/research/data", label: "Data library" }}>
        <Columns at="minmax(0, 8fr) minmax(0, 4fr)">
          <CountryChart indicator={mortality} isos={["WLD", "IND", "NGA", "USA"]} title="Child deaths have fallen almost everywhere, but not equally" />
          <div className="stack-lg">
            <div><h3 className="column-title">Countries compared</h3><p className="inline-links stacked">{charted.map((i) => <Link key={i.slug} href={`/research/data/${i.slug}`}>{i.name}</Link>)}</p></div>
            <div><h3 className="column-title">More to explore</h3><LinkList items={[{ href: "/economy", title: "US economy", note: "Nine official measures with their full history" }, { href: "/elections", title: "US presidential elections", note: "Results by state since 2000" }, { href: "/history/then-and-now", title: "Then and now", note: "Any two years, side by side" }, { href: "/research/models", title: "AI model directory", note: plural(models.length, "notable release") }]} /></div>
          </div>
        </Columns>
      </Section>

      <Section title="Papers that changed a field" more={{ href: "/research/papers", label: `All ${papers.length} papers` }}>
        <ol className="years">
          {[...papers].filter((p) => LANDMARKS.includes(p.slug)).sort((a, b) => a.year - b.year).map((p) => (
            <li key={p.slug}><span className="when">{p.year}</span><div><h3><Link href={`/research/papers#${p.slug}`}>{p.title}</Link></h3><p>{p.finding}</p><p className="small">{p.authors}, {p.venue}. {p.status}.</p></div></li>
          ))}
        </ol>
      </Section>

      <Section title="New research">
        <div className="halves">
          <div><h3 className="column-title">Medicine, peer reviewed</h3><ResearchList limit={4} result={medical} source="PubMed" url="https://pubmed.ncbi.nlm.nih.gov/" note="Trials and reviews from leading medical journals." /></div>
          <div><h3 className="column-title">AI and computing, preprints</h3><ResearchList limit={4} result={preprints} source="arXiv" url="https://arxiv.org/list/cs.AI/recent" note="Not peer reviewed. Treat every result as provisional." /></div>
        </div>
      </Section>

      <Section reference title="Regular reports" more={{ href: "/research/papers#reports", label: `All ${reports.length} reports` }}>
        <ul className="terms">{reports.slice(0, 7).map((r) => <li key={r.url}><a href={r.url}>{r.title}</a><span>{r.about} {r.publisher}, {inSentence(r.cadence)}.</span></li>)}</ul>
      </Section>
    </div>
  );
}
