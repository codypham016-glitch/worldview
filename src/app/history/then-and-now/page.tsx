import type { Metadata } from "next";
import { ThenAndNow } from "@/components/then-and-now";
import { WorldBankSource } from "@/components/data-parts";
import { LinkList, PageHead, Section } from "@/components/ui";
import { countryIndicators } from "@/content/indicators";
import { getTimeline } from "@/content/timelines";
import { countries, hasIndicator, seriesFor } from "@/lib/snapshot";

export const metadata: Metadata = { title: "Then and now", description: "Compare population, economies and prices between any two years." };

export default function Page() {
  const indicators = countryIndicators.filter((i) => hasIndicator(i.code));
  const initial = Object.fromEntries(indicators.map((i) => [i.slug, seriesFor(i.code, "USA")]));
  const ai = getTimeline("artificial-intelligence")!;
  return (
    <div className="wrap">
      <PageHead title="Then and now" intro="Choose a place and two years to see what changed. Every figure is an official estimate, and years without data are left out." crumbs={[["Timelines", "/history"]]} />
      <ThenAndNow initial={initial} indicators={indicators.map(({ slug, name, format, definition }) => ({ slug, name, format, definition }))} places={[{ iso: "WLD", name: "World" }, ...countries.map((c) => ({ iso: c.iso3, name: c.name }))]} />
      <p className="source" style={{ marginBottom: "var(--space)" }}><WorldBankSource indicator={indicators[0]!} /> Money is in current US dollars and is not adjusted for inflation.</p>
      <Section title="Change you cannot put in one number" intro="Some comparisons need a story instead of a statistic.">
        <LinkList items={ai.events.filter((e) => ["2012", "2017", "2022"].includes(e.date.slice(0, 4))).slice(0, 4).map((e) => ({ href: `/history/${ai.slug}/${e.slug}`, title: `${e.date.slice(0, 4)}: ${e.title}`, note: e.significance })).concat([{ href: "/history/us-electoral-system", title: "How US elections changed", note: "Rules, voters and results since 1787" }])} />
      </Section>
    </div>
  );
}
