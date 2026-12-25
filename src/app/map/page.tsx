import type { Metadata } from "next";
import Link from "next/link";
import { LinkList, Section } from "@/components/ui";
import { WorldMap } from "@/components/world-map";
import { groups, MEMBERSHIPS_CHECKED } from "@/content/memberships";
import { formatDate, plural } from "@/lib/format";
import { developments, indicatorLayers, newsLayer, places } from "@/lib/places";
import { countries } from "@/lib/snapshot";
import { countriesInNews, getDesk } from "@/lib/stories";

export const metadata: Metadata = { title: "World atlas", description: "Explore countries by news, population and economy, and open a full profile of each." };
export const revalidate = 900;

export default async function MapPage() {
  const desk = await getDesk();
  const news = countriesInNews(desk);
  const regions = [...Map.groupBy(countries, (c) => c.region).entries()].sort((a, b) => a[0].localeCompare(b[0]));
  return (
    <div className="wrap">
      <div className="ocean atlas-stage"><WorldMap head={<header><h1>World atlas</h1><p className="muted">Pick a country to see its news and figures, or change the layer to compare them all.</p></header>} layers={[...(news.length ? [newsLayer(news, desk.today)] : []), ...indicatorLayers()]} places={places} atlas={developments(desk)} /></div>
      <Section id="countries" title="All countries" intro={`${plural(countries.length, "profile")}. Inclusion is not a position on any dispute.`}>
        <div className="atlas">
          {regions.map(([region, list]) => (
            <section key={region}>
              <h3>{region}<span className="small muted">{list.length}</span></h3>
              <ul>{list.sort((a, b) => a.name.localeCompare(b.name)).map((c) => <li key={c.iso3}><Link href={`/country/${c.iso3.toLowerCase()}`}>{c.name}</Link></li>)}</ul>
            </section>
          ))}
        </div>
      </Section>
      <Section id="groups" title="Groups and alliances" intro={`Checked ${formatDate(MEMBERSHIPS_CHECKED)}.`}>
        <dl className="terms pairs">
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
      <Section reference title="Map layers that are planned"><LinkList items={[{ href: "/elections", title: "Elections", note: "US presidential results are mapped by state. Other countries are not mapped yet" }, { href: "/about#roadmap", title: "Climate, energy and historical maps", note: "Planned, not available yet" }]} /></Section>
    </div>
  );
}
