import type { Metadata } from "next";
import Link from "next/link";
import { Picture } from "@/components/media";
import { Columns } from "@/components/front";
import { LinkList, PageHead, ProfileGrid, Section, timelineLink } from "@/components/ui";
import { hubs, plannedCategories } from "@/content/hubs";
import { questionFor } from "@/content/timelines";
import { imageFor } from "@/lib/snapshot";
import { eventText, getDesk, profilesFor, timelinesFor } from "@/lib/stories";

export const metadata: Metadata = { title: "Explore subjects", description: "Five subject hubs with news, history, people, data and research, and the subjects planned next." };

export const revalidate = 900;

export default async function Explore() {
  const desk = await getDesk();
  const headlines = [...desk.clusters.filter((c) => c.lead.category === "Original reporting").slice(0, 14).map((c) => c.lead.title), ...desk.leading.map((s) => s.events.map(eventText).join(" "))].join(". ");
  const named = profilesFor(headlines, desk.leading.flatMap((s) => s.events.flatMap((e) => e.articles))).slice(0, 6);
  const behind = timelinesFor(headlines);
  return (
    <div className="wrap">
      <PageHead title="Explore" intro="Each subject brings together current news, long-running issues, history, people, data and research. Start with one that interests you." />
      <ul className="shelves">
        {hubs.map((h) => (
          <li key={h.slug}>
            <Picture image={imageFor(h.photo)} alt={imageFor(h.photo)?.caption ?? h.photo} hub={h.slug} ratio="3 / 2" sizes="(max-width: 860px) 100vw, 560px" />
            <div>
              <h2 className="headline"><Link href={`/explore/${h.slug}`}>{h.name}</Link></h2>
              <p>{h.intro}</p>
              <p className="inline-links">{h.subtopics.map((t) => <Link key={t.slug} href={`/explore/${h.slug}/${t.slug}`}>{t.name}</Link>)}</p>
            </div>
          </li>
        ))}
      </ul>
      {named.length > 0 && <Section title="People and organizations in the news" more={{ href: "/profiles", label: "Full directory" }}><ProfileGrid items={named} /></Section>}
      <Section title="Reference">
        <Columns at="minmax(0, 6fr) minmax(0, 6fr)">
          <div><h3 className="column-title">{behind.length ? "Timelines behind today’s news" : "Timelines"}</h3><LinkList items={[...behind.map((t) => ({ ...timelineLink(t), title: questionFor(t), note: `Timeline: ${t.title}` })), { href: "/history", title: "All timelines" }]} /></div>
          <div><h3 className="column-title">Look something up</h3><LinkList items={[{ href: "/map", title: "Countries", note: "A profile of every country, with maps" }, { href: "/elections", title: "Elections", note: "The world calendar and US results by state" }, { href: "/economy", title: "US economy", note: "Nine official measures" }, { href: "/research/data", title: "Country data", note: "Compare countries over time" }]} /></div>
        </Columns>
      </Section>
      <Section title="Planned subjects" intro="These do not have pages yet. News about them still appears in the live feed.">
        <dl className="terms">{plannedCategories.map((c) => <div key={c.name}><dt>{c.name}</dt><dd>{c.scope}</dd></div>)}</dl>
      </Section>
    </div>
  );
}
