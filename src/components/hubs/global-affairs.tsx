import Link from "next/link";
import { Activity, ColumnNews, HubHead, HubHistory, Issues, Reading, References, Topics, type HubProps } from "@/components/hub-parts";
import { ImageCreditsLink, OnPage, PeopleGroups, Section, Thumb, Unavailable } from "@/components/ui";
import { WorldMap } from "@/components/world-map";
import { profiles } from "@/content/profiles";
import { formatDate, plural } from "@/lib/format";
import { indicatorLayers, newsLayer, places } from "@/lib/places";
import { countries, countryName, factsFor, latestOf, seriesFor } from "@/lib/snapshot";
import { countriesInNews, splitHeadline, storyCountries } from "@/lib/stories";
import { hubsForCategory } from "@/lib/classify";

const fact = (slug: string, name: string) => factsFor(slug).find(([k]) => k === name)?.[1] ?? "";
const founded = (slug: string) => fact(slug, "Founded").match(/\b(1[89]|20)\d\d\b/)?.[0] ?? "";
const members = (slug: string) => fact(slug, "Members").match(/^\d{1,3}\b/)?.[0] ?? "";
const seat = (slug: string) => { const h = fact(slug, "Headquarters"); return ["New York", "Geneva", "Brussels", "Washington", "Addis Ababa", "Jakarta", "Vienna", "The Hague"].find((c) => h.includes(c))?.replace("Washington", "Washington, D.C.") ?? ""; };

const people = (iso: string) => latestOf(seriesFor("SP.POP.TOTL", iso))?.[1] ?? 0;

/** Opens with the map, then the conflicts and crises that keep returning in the news. */
export function GlobalAffairsHub(props: HubProps) {
  const { hub, desk } = props;
  const news = countriesInNews(desk.events, desk.latestDay);
  const crises = desk.developing.filter((s) => s.days > 1 && hubsForCategory(s.category).includes("global-affairs")).sort((a, b) => b.events.length - a.events.length || b.latest.localeCompare(a.latest)).slice(0, 10);
  const regions = Object.entries(Object.groupBy(countries, (c) => c.region)).sort((a, b) => a[0].localeCompare(b[0]));
  const count = new Map(news.map((n) => [n.iso3, n.count]));
  const orgs = profiles.filter((p) => p.type === "international");
  return (
    <>
      <div className="wrap">
        <HubHead hub={hub} desk={desk} />
        <section id="map" className="section" aria-label="World map">
          <WorldMap layers={[...(desk.latestDay ? [newsLayer(news, desk.latestDay)] : []), ...indicatorLayers()]} places={places} />
        </section>
        <OnPage items={[["map", "Map"], ["now", "Now"], ["crises", "Conflicts and crises"], ["regions", "Regions"], ["organizations", "Organizations"], ["history", "History"], ["topics", "Topics"], ["research", "Research"]]} />
        <ColumnNews {...props} />

        <Section id="crises" title="Conflicts and crises" intro="Stories with cited reports on several days in the past four weeks. The bars show entries per day, so a tall recent bar means reporting has picked up. They measure coverage, not severity.">
          {crises.length ? (
            <div className="table-wrap folds">
              <table className="big-table">
                <thead><tr><th scope="col">Story</th><th scope="col">Latest development</th><th scope="col">Past four weeks</th></tr></thead>
                <tbody>
                  {crises.map((s) => (
                    <tr key={s.slug}>
                      <th scope="row" style={{ width: "27%" }}><Link href={`/developing/${encodeURIComponent(s.slug)}`}>{s.label}</Link><span className="small muted" style={{ display: "block", font: "400 var(--t-meta)/1.45 var(--sans)", marginTop: 4 }}>{storyCountries(s.events).slice(0, 3).map(countryName).join(", ")}</span></th>
                      <td>{splitHeadline(s.events[0]!.text).title}<span className="small muted" style={{ display: "block", marginTop: 4 }}>{s.events[0]!.sources[0]!.publisher}, {formatDate(s.latest, true)}</span></td>
                      <td style={{ width: 190 }}><Activity events={s.events} latestDay={desk.latestDay!} /><span className="small muted">{plural(s.events.length, "entry", "entries")}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Unavailable source="Wikipedia's Current Events portal, which this list is built from," url="https://en.wikipedia.org/wiki/Portal:Current_events" reason={desk.eventsError} />}
        </Section>

        <Section id="regions" title="Countries by region" more={{ href: "/map", label: "All countries" }} intro={count.size ? "The countries named most often in this week’s reports, or the most populous where a region is quiet." : "The most populous countries in each region."}>
          <dl className="terms">
            {regions.map(([region, list]) => (
              <div key={region}><dt>{region}</dt><dd className="inline-links" style={{ maxWidth: "none" }}>{[...list!].sort((a, b) => (count.get(b.iso3) ?? 0) - (count.get(a.iso3) ?? 0) || people(b.iso3) - people(a.iso3)).slice(0, 9).map((c) => <Link key={c.iso3} href={`/country/${c.iso3.toLowerCase()}`}>{c.name}</Link>)}</dd></div>
            ))}
          </dl>
        </Section>

        <Section id="organizations" title="International organizations" intro="What each one is for, and how old and how large it is.">
          <div className="table-wrap folds">
            <table className="big-table">
              <thead><tr><th scope="col">Organization</th><th scope="col">What it does</th><th scope="col">Founded</th><th scope="col">Members</th><th scope="col">Seat</th></tr></thead>
              <tbody>
                {orgs.map((p) => (
                  <tr key={p.slug}>
                    <th scope="row" style={{ width: "30%" }}><Link href={`/profiles/${p.slug}`} className="entity" style={{ gridTemplateColumns: "44px 1fr", alignItems: "center" }}><span className="org-thumb"><Thumb profile={p} /></span>{p.name}</Link></th>
                    <td className="muted">{p.why}</td><td data-label={founded(p.slug) && "Founded:"}>{founded(p.slug)}</td><td data-label={members(p.slug) && "Members:"}>{members(p.slug)}</td><td className="nowrap" data-label={seat(p.slug) && "Seat:"}>{seat(p.slug)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="source">Founding dates, member counts and seats come from each organization&rsquo;s Wikipedia article, dated on its profile. A blank means the article gives no single figure.</p>
        </Section>
      </div>

      <HubHistory hub={hub} desk={desk} main="united-nations" />

      <div className="wrap">
        <Section id="people" title="People in international affairs" more={{ href: `/profiles?subject=${hub.slug}`, label: "Full directory" }}>
          <PeopleGroups groups={[
            { title: "In office or recently in office", note: "Dates are on each page.", items: ["antonio-guterres", "ursula-von-der-leyen", "volodymyr-zelenskyy", "vladimir-putin", "xi-jinping", "narendra-modi"].flatMap((s) => profiles.find((p) => p.slug === s) ?? []) },
            { title: "Historical figures", items: ["eleanor-roosevelt", "nelson-mandela"].flatMap((s) => profiles.find((p) => p.slug === s) ?? []) },
          ]} />
          <ImageCreditsLink />
        </Section>
        <Issues hub={hub} desk={desk} stories={false} />
        <Topics hub={hub} />
        <Reading hub={hub} title="Reports and explainers" />
        <References hub={hub} />
      </div>
    </>
  );
}
