import Link from "next/link";
import { ElectionCalendar, GovernmentList, GovernmentRegister } from "@/components/data-parts";
import { ElectionMap } from "@/components/election-map";
import { Columns } from "@/components/front";
import { HubHead, HubHistory, Issues, LeadNews, Reading, References, Topics, type HubProps } from "@/components/hub-parts";
import { IndicatorTable } from "@/components/indicator-table";
import { ImageCreditsLink, Notice, OnPage, PeopleGroups, Section } from "@/components/ui";
import { getUsIndicator } from "@/content/indicators";
import { profiles } from "@/content/profiles";
import { getElectionCalendar } from "@/lib/wikipedia";
import { imageFor } from "@/lib/snapshot";
import { Picture } from "@/components/media";
import { getExecutiveOrders, getRecentBills, getSignificantRules } from "@/lib/public-data";

const by = (...slugs: string[]) => slugs.flatMap((s) => profiles.find((p) => p.slug === s) ?? []);

/** Opens with the next national votes, then builds around the election map and the government record. */
export async function PoliticsHub(props: HubProps) {
  const { hub, desk } = props;
  const [orders, rules, bills, calendar] = await Promise.all([getExecutiveOrders(), getSignificantRules(), getRecentBills(), getElectionCalendar()]);
  return (
    <>
      <div className="wrap">
        <HubHead hub={hub} desk={desk} top={calendar.ok} art={calendar.ok
          ? <section><h2 className="aside-title">Next national elections</h2><ElectionCalendar limit={5} compact /></section>
          : <Picture image={imageFor(hub.photo)} alt="The Houses of Parliament in London" hub={hub.slug} ratio="16 / 9" priority pictured="the Houses of Parliament, London" />} />
        <OnPage items={[["now", "Now"], ["elections", "Elections"], ["tracker", "US government"], ["economy", "Economy"], ["history", "History"], ["people", "People"], ["topics", "Topics"], ["research", "Research"]]} />
        <LeadNews {...props} />

        <Section id="elections" title="Election center" more={{ href: "/elections", label: "Full results and calendar" }}>
          <ElectionMap />
          <div style={{ borderTop: "1px solid var(--border)", marginTop: "var(--sp-48)", paddingTop: "var(--sp-32)" }}>
            <Columns at="minmax(0, 7.6fr) minmax(0, 4.4fr)">
              <div><h3 className="column-title">Elections coming up around the world</h3><ElectionCalendar limit={8} /></div>
              <div className="stack">
                <h3 className="column-title">How to read the map</h3>
                <p className="muted">Voters choose electors state by state, so a candidate can win the presidency with fewer votes nationwide. That last happened in 2016.</p>
                <p><Link href="/research/explainers/us-electoral-system">How the US presidential election works</Link></p>
                <Notice title="Polling averages are planned.">They need a licensed source that lists pollster, field dates and sample size.</Notice>
              </div>
            </Columns>
          </div>
        </Section>

        <Section id="tracker" title="What the US government is doing" intro="Read directly from official records, newest first.">
          <Columns at="minmax(0, 7fr) minmax(0, 5fr)">
            <div><h3 className="column-title">Executive orders</h3><GovernmentRegister result={orders} source="Federal Register, executive orders" url="https://www.federalregister.gov/presidential-documents/executive-orders" /></div>
            <div className="stack-lg">
              <div><h3 className="column-title">Bills with recent action</h3><GovernmentList result={bills} limit={5} source="Congress.gov" url="https://www.congress.gov/" /></div>
              <div><h3 className="column-title">Significant new rules</h3><GovernmentList result={rules} limit={4} source="Federal Register, rules" url="https://www.federalregister.gov/documents/search?conditions%5Btype%5D%5B%5D=RULE&conditions%5Bsignificant%5D=1" /></div>
            </div>
          </Columns>
        </Section>

        <Section id="economy" title="The economy voters are living with" more={{ href: "/economy", label: "All nine measures" }} intro="Four official measures that shape US campaigns and policy, lined up so they can be compared.">
          <IndicatorTable indicators={["us-inflation", "us-unemployment", "us-interest-rate", "us-gdp-growth"].map((s) => getUsIndicator(s)!)} />
        </Section>
      </div>

      <HubHistory hub={hub} desk={desk} main="us-electoral-system" />

      <div className="wrap">
        <Section id="people" title="Who holds power" more={{ href: `/profiles?subject=${hub.slug}`, label: "Full directory" }}>
          <PeopleGroups groups={[
            { title: "US executive branch", items: by("donald-trump", "jd-vance", "us-department-of-state") },
            { title: "Congress and the courts", items: by("united-states-congress", "supreme-court-of-the-united-states", "federal-election-commission") },
            { title: "World leaders", note: "Heads of government, state or the EU executive, and one opposition leader. Each page gives dates in office.", items: profiles.filter((p) => p.hubs[0] === "politics" && p.type === "person" && !p.historical && p.tags.includes("international-politics")) },
            { title: "Political parties", items: profiles.filter((p) => p.type === "party") },
            { title: "Historical figures", items: profiles.filter((p) => p.hubs[0] === "politics" && p.type === "person" && p.historical) },
          ]} />
          <ImageCreditsLink />
        </Section>
        <Issues hub={hub} desk={desk} />
        <Topics hub={hub} />
        <Reading hub={hub} />
        <References hub={hub} />
      </div>
    </>
  );
}
