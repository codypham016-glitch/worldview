import type { Metadata } from "next";
import { UsChart } from "@/components/data-parts";
import { Columns } from "@/components/front";
import { IndicatorTable } from "@/components/indicator-table";
import { LinkList, PageHead, Section, SectionTabs, Unavailable } from "@/components/ui";
import { getUsIndicator, usIndicators } from "@/content/indicators";
import { getTimeline } from "@/content/timelines";
import { getAllUsSeries } from "@/lib/public-data";

export const metadata: Metadata = { title: "US economy", description: "Inflation, jobs, growth, interest rates, debt, trade and housing, from official sources with plain explanations." };
export const revalidate = 21600;

const GROUPS = [
  { title: "Prices and interest rates", intro: "When prices rise too fast, the Federal Reserve raises the cost of borrowing. These two lines are best read together.", items: ["us-inflation", "us-interest-rate"] },
  { title: "Jobs, output and pay", intro: "Whether people can find work, and how much the economy produces with it.", items: ["us-unemployment", "us-jobs", "us-gdp-growth", "us-productivity"] },
  { title: "Debt, trade and housing", intro: "What the government owes, what the country buys abroad, and how much it builds.", items: ["us-debt", "us-trade-balance", "us-housing"] },
];

export default async function Economy() {
  const all = await getAllUsSeries();
  const down = all.every((s) => !s.result.ok);
  const reason = all.flatMap((s) => (s.result.ok ? [] : [s.result.reason]))[0];
  const history = getTimeline("financial-crises");
  return (
    <div className="wrap">
      <SectionTabs of="Research" current="/economy" />
        <PageHead title="US economy" intro="Nine official measures, each with its latest value, its history and why it matters. No single number describes an economy." crumbs={[["Explore", "/explore"], ["Business & economics", "/explore/business"]]} />
      {down && (
        <div className="stack">
          <Unavailable source="FRED, which supplies these charts," url="https://fred.stlouisfed.org/" reason={reason} />
          <dl className="terms">{usIndicators.map((i) => <div key={i.slug} id={i.slug}><dt><a href={`https://fred.stlouisfed.org/series/${i.series}`}>{i.name}</a></dt><dd>{i.definition} {i.why}</dd></div>)}</dl>
        </div>
      )}
      {!down && (
        <>
          <Section title="All nine at a glance" intro="Choose a measure to see its full history."><IndicatorTable indicators={usIndicators} /></Section>
          {GROUPS.map((g) => (
            <Section key={g.title} title={g.title} intro={g.intro}>
              <div className={g.items.length === 3 ? "stack-lg" : "halves"}>
                {g.items.length === 3
                  ? <><Chart slug={g.items[0]!} wide /><div className="halves">{g.items.slice(1).map((x) => <Chart key={x} slug={x} />)}</div></>
                  : g.items.map((x) => <Chart key={x} slug={x} />)}
              </div>
            </Section>
          ))}
        </>
      )}
      <Section title="Keep reading">
        <Columns at="minmax(0, 7fr) minmax(0, 5fr)">
          <LinkList items={[{ href: "/research/explainers/federal-reserve", title: "Understanding the Federal Reserve", note: "What it does, and why its decisions reach the whole world" }, ...(history ? [{ href: `/history/${history.slug}`, title: history.title, note: history.summary }] : []), { href: "/research/data/gdp", title: "Compare GDP across countries", note: "World Bank figures for every country" }]} />
          <div><h3 className="column-title">Not charted here</h3><LinkList items={[{ href: "https://www.sca.isr.umich.edu/", title: "Consumer confidence", note: "The University of Michigan survey is copyrighted, so it is linked and not copied" }]} /></div>
        </Columns>
      </Section>
    </div>
  );
}

const Chart = ({ slug, wide }: { slug: string; wide?: boolean }) => <div id={slug}><UsChart indicator={getUsIndicator(slug)!} height={wide ? 340 : undefined} range={wide ? null : undefined} /></div>;
