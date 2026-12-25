import type { Metadata } from "next";
import Link from "next/link";
import { ChangeList } from "@/components/changes";
import { Notice, PageHead, Section } from "@/components/ui";
import { corrections, LOG_OPENED } from "@/content/corrections";
import { formatDate, plural } from "@/lib/format";
import { getNews } from "@/lib/public-data";
import { Moment } from "@/components/time";

export const metadata: Metadata = { title: "Corrections and changes", description: "Corrections to Worldview's own text, and changes publishers made to their headlines and figures after publication." };
export const revalidate = 900;

export default async function CorrectionsPage() {
  const { changes, recordedAt, recordingSince } = await getNews();
  const marked = changes.filter((c) => c.kind === "correction"), figures = changes.filter((c) => c.kind === "count"), headlines = changes.filter((c) => c.kind === "headline");
  return (
    <div className="wrap">
      <PageHead title="Corrections and changes" intro="What was changed after publication, and what it said before."
        updated={recordedAt ? <>Feeds last compared <Moment iso={recordedAt} />. Record began <Moment iso={recordingSince!} />.</> : undefined} />
      <Section title="Corrections to Worldview" intro={`Since ${formatDate(LOG_OPENED)}.`}>
        {corrections.length ? (
          <ol className="list changes">{corrections.map((c) => <li key={`${c.date}${c.page.href}`}><h3><Link href={c.page.href}>{c.page.title}</Link></h3><dl><div><dt>Before</dt><dd>{c.was}</dd></div><div><dt>After</dt><dd>{c.now}</dd></div></dl><p className="small muted">Corrected {formatDate(c.date)}</p></li>)}</ol>
        ) : <p>None recorded yet.</p>}
      </Section>
      {!recordedAt ? (
        <Section title="Changes by publishers"><Notice title="No record of publishers' changes is available.">Changes may have happened without being listed here.</Notice></Section>
      ) : (
        <>
          {marked.length > 0 && <Section title="Reports marked as corrected"><ChangeList changes={marked} /></Section>}
          <Section title="Figures that changed">
            {figures.length ? <ChangeList changes={figures.slice(0, 40)} /> : <p>No publisher has changed a figure since the record began.</p>}
          </Section>
          <Section title="Headlines that were reworded">
            {headlines.length ? <><ChangeList changes={headlines.slice(0, 40)} />{headlines.length > 40 && <p className="small muted">{plural(headlines.length - 40, "older change")} not shown.</p>}</> : <p>No publisher has reworded a headline since the record began.</p>}
          </Section>
        </>
      )}
      <p className="small muted" style={{ paddingBottom: "var(--space)" }}>Changes stay listed for 90 days. <Link href="/how-it-works#corrections">How it works</Link></p>
    </div>
  );
}
