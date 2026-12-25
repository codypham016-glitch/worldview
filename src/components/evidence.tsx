import type { ReactNode } from "react";
import type { CountryIndicator, UsIndicator } from "@/content/indicators";
import type { Paper } from "@/content/library";
import type { Timeline } from "@/content/types";
import type { Fetched } from "@/lib/http";
import type { ResearchItem } from "@/lib/public-data";
import Link from "next/link";
import { CountryChart, PaperCard, UsChart } from "./data-parts";
import { HistoryLine, pointsOf } from "./history-line";
import { Section } from "./ui";
import { Moment } from "./time";

export interface EvidenceProps {
  title: string; series?: UsIndicator; chart?: { indicator: CountryIndicator; isos: string[] }; papers: Paper[]; history?: Timeline;
  reviews?: { condition: string; result: Fetched<ResearchItem[]> };
}

/** Official figures, history and studies on the subject of a story. Each names its own source, and none is about the event itself. */
export function Evidence({ title, series, chart, papers, reviews, history }: EvidenceProps) {
  const found = reviews?.result.ok ? reviews.result : undefined;
  const parts: ReactNode[] = [
    series && <UsChart key="us" indicator={series} />,
    !series && chart && <CountryChart key="chart" indicator={chart.indicator} isos={chart.isos} defaultRange={20} />,
    history && <div key="history"><h3 className="column-title"><Link href={`/history/${history.slug}`}>{history.title}</Link></h3><HistoryLine points={pointsOf(history, 4)} now={<strong style={{ fontWeight: 500 }}>{title}</strong>} /></div>,
    (found || papers.length > 0) && (
      <div key="studies">
        <h3 className="column-title">Studies on the subject</h3>
        <ul className="list">
          {found?.data.map((r) => <li key={r.id} className="story brief"><h4 className="headline"><a href={r.url}>{r.title}</a></h4><div className="meta"><strong>{r.venue}</strong><span>{r.authors}</span><span>{r.date.slice(0, 4)}</span></div></li>)}
          {papers.map((p) => <li key={p.slug}><PaperCard paper={p} heading="h4" /></li>)}
        </ul>
        {found && <p className="source">Systematic reviews with “{reviews!.condition}” in the title, from <a href="https://pubmed.ncbi.nlm.nih.gov/">PubMed</a>, checked <Moment iso={found.fetchedAt} />.</p>}
      </div>
    ),
  ].filter(Boolean);
  return parts.length ? <Section id="evidence" title="Related evidence"><div className="stack-lg">{parts}</div></Section> : null;
}
