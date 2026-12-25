import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, Section } from "@/components/ui";

export const metadata: Metadata = { title: "How Worldview works", description: "How news is gathered, grouped, counted and ranked on Worldview, in one place." };

/**
 * The method, said once. Pages elsewhere carry short labels, such as "3 independent sources", and this page explains them.
 * Keep each entry to what a reader needs to trust or question a label.
 */
const PARTS: { id: string; title: string; items: [string, string][] }[] = [
  {
    id: "news", title: "News", items: [
      ["Where it comes from", "Publishers’ public feeds and Wikipedia’s Current Events portal. Every item links to its original report, and Worldview stores only headlines, short summaries, dates and links."],
      ["Order", "The homepage and the news page are sorted by fixed rules on wording, the number of separate reports and how recent they are, not by an editor."],
      ["New event and Update to", "On the news page, New event marks something several publishers first reported in the last 24 hours. Update to marks a report that adds to an ongoing story."],
      ["Developing stories", "A story with cited entries on more than one day in the past four weeks. Each update links to the entry and the reports it cites."],
      ["Matching reports to a story", "A publisher’s report joins a story when it names the same country, comes from the same days and shares most of its distinctive words. Digests and similar events in other places are kept apart."],
      ["Opinion", "Commentary is kept apart from reporting. A story that has only opinion pieces lists nothing as known."],
    ],
  },
  {
    id: "sources", title: "Counting sources", items: [
      ["Independent sources", "Publishers count as independent when no two of them credit the same news agency or carry the same text in their feeds. Copies of one agency’s story count once."],
      ["Based on reports", "A count of the reports Worldview found. Nobody at Worldview has checked them against each other or against the event."],
      ["Where reports differ", "Shown only when publishers give different figures, such as the number of people killed. It says who gave each figure and when, and never which one is right."],
      ["What has changed", "Differences between what a publisher’s feed said earlier and what it says now, kept on the corrections page."],
    ],
  },
  {
    id: "places", title: "Places and maps", items: [
      ["Most covered this week", "The countries named in the most stories over the past seven days, counting each story once. It measures coverage, not importance or severity."],
      ["Conflicts and crises", "Stories with cited reports on several days in the past four weeks. The bars show entries per day, so a tall recent bar means reporting has picked up."],
      ["Countries by region", "The countries named most often in this week’s reports, or the most populous where a region is quiet."],
      ["Locator maps", "Shown when a story has no photograph released by its publisher. Worldview does not use loosely related file photos."],
    ],
  },
  {
    id: "reference", title: "Reference and data", items: [
      ["Country background", "The first sentences of Wikipedia articles as they stood on the date shown, without pronunciations, under CC BY-SA 4.0."],
      ["Statistics", "Official series from the World Bank, FRED and US agencies. Every chart can be read as a table, and nothing is estimated to fill a gap."],
      ["Timelines and explainers", "Each timeline runs from the origins of a subject to today. Explainers are written for readers new to a subject and end with what is still unresolved."],
      ["AI model directory", "Maintained by hand, newest first. It does not list every model or rank them."],
      ["Following and saved", "Your choices stay in this browser. There is no account."],
    ],
  },
];

export default function HowItWorks() {
  return (
    <div className="wrap">
      <PageHead title="How Worldview works" intro="What the short labels on other pages mean." />
      {PARTS.map((p) => (
        <Section key={p.id} id={p.id} title={p.title}>
          <dl className="terms">{p.items.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </Section>
      ))}
      <p className="source" style={{ paddingBottom: "var(--space)" }}>Each source and its gaps are listed on <Link href="/sources">Sources and methods</Link>. Fixes are on <Link href="/corrections">Corrections and changes</Link>.</p>
    </div>
  );
}
