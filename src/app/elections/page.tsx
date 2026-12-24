import type { Metadata } from "next";
import { ElectionCalendar } from "@/components/data-parts";
import { ElectionMap } from "@/components/election-map";
import { Columns } from "@/components/front";
import { Aside, LinkList, Notice, OnPage, PageHead, Section, StoryCard, StoryList } from "@/components/ui";
import { currentCards, getDesk } from "@/lib/stories";

export const metadata: Metadata = { title: "Election center", description: "Upcoming national elections worldwide, US presidential results by state, and election news." };
export const revalidate = 900;

export default async function Elections() {
  const cards = currentCards(await getDesk(), (x) => x.subtopics.includes("elections"), 8);
  const [top, ...rest] = [...cards.filter((c) => c.image), ...cards.filter((c) => !c.image)];
  return (
    <div className="wrap">
      <PageHead title="Election center" intro="Who votes next, how past US presidential elections went, and what is being reported now." crumbs={[["Explore", "/explore"], ["Politics & government", "/explore/politics"]]} />
      <OnPage items={[["results", "US results"], ["calendar", "Calendar"], ["news", "News"], ["planned", "Planned"]]} />
      <Section id="results" title="US presidential results by state"><ElectionMap /></Section>
      <Section id="calendar" title="Who votes next" intro="National elections and referendums listed for the coming months.">
        <div className="split">
          <ElectionCalendar limit={40} />
          <aside className="stack-lg">
            <Aside title="Official sources"><LinkList items={[{ href: "https://www.fec.gov/data/", title: "Federal Election Commission", note: "Candidates, filings and campaign money" }, { href: "https://www.usa.gov/state-election-office", title: "State election offices", note: "Registration, dates and local ballots" }, { href: "https://www.archives.gov/electoral-college", title: "National Archives", note: "Official Electoral College records" }]} /></Aside>
            <Aside title="Background"><LinkList items={[{ href: "/research/explainers/us-electoral-system", title: "How the US presidential election works" }, { href: "/history/us-electoral-system", title: "How Americans came to elect a president" }]} /></Aside>
          </aside>
        </div>
      </Section>
      <Section id="news" title="Election news" more={{ href: "/live?subject=politics", label: "All politics news" }}>
        {top ? <Columns at="minmax(0, 6fr) minmax(0, 6fr)"><StoryCard card={top} variant="feature" /><StoryList cards={rest.slice(0, 6)} variant="brief" /></Columns> : <Notice title="No election report was found in the past four weeks." />}
      </Section>
      <Section id="planned" title="Planned" intro="Worldview does not have these yet.">
        <dl className="terms">
          <div><dt>Polling averages</dt><dd>These need a licensed source that names each pollster, its field dates and its sample size.</dd></div>
          <div><dt>Congressional, governor and local races</dt><dd>Candidate lists and filings are public, but connecting them reliably for every state takes separate work.</dd></div>
          <div><dt>Ballot measures</dt><dd>Planned after state races.</dd></div>
        </dl>
      </Section>
    </div>
  );
}
