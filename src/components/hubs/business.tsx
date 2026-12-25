import Link from "next/link";
import { CountryChart, UsChart } from "@/components/data-parts";
import { ColumnNews, HubHead, HubHistory, Issues, Reading, References, Topics, type HubProps } from "@/components/hub-parts";
import { IndicatorTable } from "@/components/indicator-table";
import { ImageCreditsLink, OnPage, PeopleGroups, Section } from "@/components/ui";
import { getIndicator, getUsIndicator } from "@/content/indicators";
import { profiles } from "@/content/profiles";

/** Opens with the numbers in one table, then a single large chart, before the news. */
export function BusinessHub(props: HubProps) {
  const { hub, desk } = props;
  const industries = Object.entries(Object.groupBy(profiles.filter((p) => p.type === "company" && p.industry), (p) => p.industry!)).sort((a, b) => b[1]!.length - a[1]!.length);
  return (
    <>
      <div className="wrap">
        <HubHead hub={hub} desk={desk} />
        <Section id="dashboard" title="The US economy now" more={{ href: "/economy", label: "All nine measures" }}>
          <IndicatorTable indicators={["us-inflation", "us-unemployment", "us-interest-rate", "us-gdp-growth", "us-trade-balance"].map((s) => getUsIndicator(s)!)} />
        </Section>
        <OnPage items={[["dashboard", "US economy"], ["now", "Now"], ["rates", "Interest rates"], ["world-economy", "World economy"], ["history", "History"], ["issues", "Questions"], ["research", "Research"], ["industries", "Companies"], ["people", "People"], ["topics", "Topics"]]} />
        <ColumnNews {...props} />

        <Section id="rates" title="What money costs">
          <div className="split narrow-lead">
            <div className="stack">
              <h3 className="headline" style={{ fontSize: "var(--fs-28)" }}>One rate moves mortgages, car loans and currencies</h3>
              <p className="muted">The Federal Reserve sets a target for the rate banks charge each other overnight. It raises the target to cool inflation and cuts it to support jobs, and other borrowing costs follow.</p>
              <p><Link href="/research/explainers/federal-reserve">Understanding the US Federal Reserve</Link></p>
              <p><Link href="/history/federal-reserve">How the Fed came about</Link></p>
            </div>
            <UsChart indicator={getUsIndicator("us-interest-rate")!} range={50} height={360} />
          </div>
        </Section>

        <Section id="world-economy" title="The world economy" more={{ href: "/research/data", label: "Compare any countries" }}>
          <div className="halves">
            <CountryChart indicator={getIndicator("gdp")!} isos={["USA", "CHN", "DEU", "JPN"]} title="China’s economy passed Germany’s in 2007 and Japan’s in 2010" defaultRange={50} />
            <CountryChart indicator={getIndicator("inflation")!} isos={["USA", "GBR", "DEU", "JPN"]} title="Inflation surged in the 1970s and returned in 2022" defaultRange={50} />
          </div>
        </Section>
      </div>

      <HubHistory hub={hub} desk={desk} main="financial-crises" />

      <div className="wrap">
        <Issues hub={hub} desk={desk} />
        <Reading hub={hub} />
        <Section reference id="industries" title="Companies by industry" more={{ href: "/profiles?type=company", label: "All companies" }}>
          <PeopleGroups groups={industries.map(([title, items]) => ({ title, items: items!.slice(0, 9) }))} />
        </Section>
        <Section reference id="people" title="Who sets policy">
          <PeopleGroups groups={[
            { title: "Central banks and statistics", items: ["federal-reserve", "european-central-bank", "bureau-of-labor-statistics"].flatMap((s) => profiles.find((p) => p.slug === s) ?? []) },
            { title: "People", items: profiles.filter((p) => p.hubs[0] === "business" && p.type === "person" && !p.historical) },
            { title: "Economists and investors of the past", items: profiles.filter((p) => p.hubs[0] === "business" && p.type === "person" && p.historical) },
          ]} />
          <ImageCreditsLink />
        </Section>
        <Topics hub={hub} />
        <References hub={hub} />
      </div>
    </>
  );
}
