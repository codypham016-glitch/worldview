import type { Metadata } from "next";
import Link from "next/link";
import { LinkList, PageHead, Section } from "@/components/ui";
import { WorldMap } from "@/components/world-map";
import { groups, MEMBERSHIPS_CHECKED } from "@/content/memberships";
import { formatDate, plural } from "@/lib/format";
import { indicatorLayers, newsLayer, places } from "@/lib/places";
import { countries } from "@/lib/snapshot";
import { countriesInNews, getDesk } from "@/lib/stories";

export const metadata: Metadata = { title: "World map", description: "Explore countries by news, population and economy, and open a full profile of each." };
export const revalidate = 900;

export default async function MapPage() {
  const desk = await getDesk();
  const news = countriesInNews(desk.events, desk.latestDay);
  const regions = [...Map.groupBy(countries, (c) => c.region).entries()].sort((a, b) => a[0].localeCompare(b[0]));
  return (
    <div className="wrap">
      <PageHead title="World map" intro="Choose what to show, then select a country to open its profile. Each layer says what it measures, where it comes from and how recent it is." />
      <WorldMap layers={[...(desk.latestDay ? [newsLayer(news, desk.latestDay)] : []), ...indicatorLayers()]} places={places} />
      <div style={{ height: "var(--space)" }} />
      <Section id="countries" title="All countries" intro={`${plural(countries.length, "profile")}: the UN members, its two observer states, and Kosovo and Taiwan. Inclusion is not a position on any dispute.`}>
        <div className="atlas">
          {regions.map(([region, list]) => (
            <section key={region}>
              <h3>{region}<span className="small muted">{list.length}</span></h3>
              <ul>{list.sort((a, b) => a.name.localeCompare(b.name)).map((c) => <li key={c.iso3}><Link href={`/country/${c.iso3.toLowerCase()}`}>{c.name}</Link></li>)}</ul>
            </section>
          ))}
        </div>
      </Section>
      <Section id="groups" title="Groups and alliances" intro={`Who belongs to what. Memberships checked ${formatDate(MEMBERSHIPS_CHECKED)}.`}>
        <dl className="terms">
          {groups.map((g) => (
            <div key={g.slug} id={`group-${g.slug}`}>
              <dt>{g.name}</dt>
              <dd>
                {g.about} {g.note} {g.profile && <Link href={`/profiles/${g.profile}`}>Read the profile</Link>}
                <details><summary>{plural(g.members.length, "member country", "member countries")}</summary><p className="inline-links">{g.members.map((iso) => places.find((p) => p.iso3 === iso)).filter((p) => p !== undefined).sort((a, b) => a.name.localeCompare(b.name)).map((p) => <Link key={p.iso3} href={`/country/${p.iso3.toLowerCase()}`}>{p.name}</Link>)}</p></details>
              </dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Map layers that are planned"><LinkList items={[{ href: "/elections", title: "Elections", note: "US presidential results are mapped by state. Other countries are not mapped yet" }, { href: "/about#roadmap", title: "Climate, energy and historical maps", note: "Planned, not available yet" }]} /></Section>
    </div>
  );
}
