import type { Metadata } from "next";
import { PaperCard } from "@/components/data-parts";
import { LinkList, OnPage, PageHead, Section } from "@/components/ui";
import { hubs } from "@/content/hubs";
import { papers, reports } from "@/content/library";
import { inSentence } from "@/lib/text";

export const metadata: Metadata = { title: "Papers and reports", description: "Influential research papers with findings, methods and limits, and regular reports from official institutions." };

export default function Papers() {
  const used = hubs.filter((h) => papers.some((p) => p.hub === h.slug));
  return (
    <div className="wrap library">
      <PageHead title="Papers and reports" intro="What each paper found, how, and what it cannot tell you. Summaries are AI-assisted and not reviewed by a specialist. Titles, authors, years and journals were compared with each paper’s published record on 25 December 2026, and findings with its abstract where one was available." crumbs={[["Data", "/research"]]} />
      <OnPage items={[...used.map((h) => [h.slug, h.name] as [string, string]), ["reports", "Regular reports"]]} />
      <Section title="How to read the labels"><dl className="terms"><div><dt>Established</dt><dd>Repeated and confirmed many times, and part of mainstream understanding.</dd></div><div><dt>Influential, still debated</dt><dd>Widely cited, but researchers disagree about how far the result holds.</dd></div><div><dt>Peer reviewed</dt><dd>Checked by other specialists before publication. It may still be wrong or not repeat.</dd></div><div><dt>Preprint</dt><dd>Shared by its authors without independent review.</dd></div></dl></Section>
      {used.map((h) => <Section key={h.slug} id={h.slug} title={h.name}><ul className="grid cols-2" style={{ rowGap: "var(--sp-48)" }}>{papers.filter((p) => p.hub === h.slug).map((p) => <li key={p.slug}><PaperCard paper={p} full /></li>)}</ul></Section>)}
      <Section id="reports" title="Regular reports">
        <div className="grid cols-2" style={{ rowGap: "var(--sp-48)" }}>{hubs.filter((h) => reports.some((r) => r.hub === h.slug)).map((h) => <div key={h.slug}><h3 className="column-title">{h.name}</h3><LinkList items={reports.filter((r) => r.hub === h.slug).map((r) => ({ href: r.url, title: r.title, note: `${r.publisher}. ${r.category}, ${inSentence(r.cadence)}. ${r.about}` }))} /></div>)}</div>
      </Section>
    </div>
  );
}
