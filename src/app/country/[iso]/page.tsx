import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CountryChart, ElectionCalendar, WorldBankSource } from "@/components/data-parts";
import { FollowButton, SaveButton } from "@/components/keep-buttons";
import { Picture } from "@/components/media";
import { Columns } from "@/components/front";
import { Spark } from "@/components/indicator-table";
import { Aside, Facts, ImageCreditsLink, LinkList, Notice, OnPage, PageHead, ProfileGrid, Section, StoryCard, StoryList, WikiText } from "@/components/ui";
import { countryIndicators, getIndicator } from "@/content/indicators";
import { groupsOf, MEMBERSHIPS_CHECKED } from "@/content/memberships";
import { profiles } from "@/content/profiles";
import { allEvents } from "@/content/timelines";
import { countriesIn } from "@/lib/classify";
import { formatDate, formatValue, listOf, plural } from "@/lib/format";
import { countries, countriesRetrieved, countryImage, countryName, factsFor, getCountry, hasIndicator, latestOf, recentOf, seriesFor } from "@/lib/snapshot";
import { currentCards, developingCard, eventCountries, getDesk } from "@/lib/stories";
import { Moment } from "@/components/time";

export const revalidate = 900;
export const dynamicParams = false;
export const generateStaticParams = () => countries.map((c) => ({ iso: c.iso3.toLowerCase() }));
type Params = { params: Promise<{ iso: string }> };
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const c = getCountry((await params).iso);
  return c ? { title: c.name, description: `${c.name}: government, economy, history, international ties, statistics and current news.` } : {};
}
/** Flags and seals are not useful as the lead picture. */
const isEmblem = (file?: string) => !file || /\.svg$|flag|seal|coat_of_arms|emblem|map|logo/i.test(file);

export default async function CountryPage({ params }: Params) {
  const c = getCountry((await params).iso);
  if (!c) notFound();
  const desk = await getDesk();
  const cards = currentCards(desk, (x) => x.countries.includes(c.iso3), 8);
  const issues = desk.developing.filter((s) => s.days > 1 && s.events.some((e) => eventCountries(e).includes(c.iso3)))
    .map((s) => ({ s, n: s.events.filter((e) => eventCountries(e).includes(c.iso3)).length })).sort((a, b) => b.n - a.n).slice(0, 6);
  const lead = [c.economy, c.history, c.politics, c.foreign, c.overview].find((a) => a && !isEmblem(a.image) && countryImage(a));
  const image = countryImage(lead);
  const past = allEvents.filter((e) => countriesIn(`${e.place ?? ""}. ${e.title}. ${e.summary}`).includes(c.iso3)).sort((a, b) => a.date.localeCompare(b.date));
  const leaderNames = new Set(c.leaders.map((l) => l.name));
  const people = profiles.filter((p) => leaderNames.has(p.name) || (p.type !== "person" && countriesIn(`${factsFor(p.slug).find(([k]) => k === "Headquarters")?.[1] ?? ""}`).includes(c.iso3))).slice(0, 9);
  const member = groupsOf(c.iso3);
  const stats = countryIndicators.filter((i) => hasIndicator(i.code)).map((i) => ({ i, p: recentOf(i.code, c.iso3) }));
  const charts = ["population", "life-expectancy", "inflation", "unemployment"].flatMap((s) => { const i = getIndicator(s)!; return hasIndicator(i.code) && seriesFor(i.code, c.iso3).length > 1 ? [i] : []; }).slice(0, 2);
  const gdp = getIndicator("gdp-per-capita")!;
  const perPerson = hasIndicator(gdp.code) && seriesFor(gdp.code, c.iso3).length > 1 ? gdp : undefined;
  const [top, ...rest] = [...cards.filter((x) => x.image), ...cards.filter((x) => !x.image)];
  const near = c.borders.flatMap((iso) => getCountry(iso) ?? []);
  const region = countries.filter((x) => x.subregion === c.subregion && x.iso3 !== c.iso3 && !c.borders.includes(x.iso3)).slice(0, 10);
  const wiki = (a: typeof c.overview, n = 2): ReactNode => (a ? <WikiText article={a} retrieved={countriesRetrieved} paragraphs={n} /> : <p>No article on this is stored for {c.name} yet.</p>);
  const href = `/country/${c.iso3.toLowerCase()}`;

  return (
    <div className="wrap">
      <PageHead title={c.name} intro={c.overview?.description ? `${c.overview.description}${c.capital[0] ? `. Capital: ${listOf(c.capital)}` : ""}.` : undefined} crumbs={[["World map", "/map"], [c.region, "/map#countries"]]}
        actions={<><FollowButton item={{ kind: "country", id: c.iso3, title: c.name, href }} /><SaveButton item={{ key: `country:${c.iso3}`, href, title: c.name, type: "Country profile" }} /></>}
        art={<Picture image={image} alt={image?.caption ?? `Scene connected with ${c.name}`} country={c.iso3} caption priority />}
        updated={<>Reference text and leaders as of {formatDate(countriesRetrieved)}.{desk.eventsAt && <> News checked <Moment iso={desk.eventsAt} />.</>}</>} />
      <OnPage items={[["overview", "Overview"], ["government", "Government"], ["economy", "Economy"], ["relations", "Relations"], ["history", "History"], ["news", "News"], ["statistics", "Statistics"], ["related", "Related countries"]]} />

      <div className="split">
        <aside className="stack-lg first">
          <Aside title="Key facts">
            <Facts rows={[
              ["Official name", c.official === c.name ? "" : c.official], ["Capital", listOf(c.capital)], ["Largest city", /^capital$/i.test(c.largestCity) ? c.capital[0] ?? "" : c.largestCity],
              ["Region", `${c.subregion || c.region}`], ["Area", `${Math.round(c.area).toLocaleString("en-US")} square km`], ["Coast", c.landlocked ? "Landlocked" : "Has a coastline"],
              ["Languages", listOf(c.languages)], ["Currency", listOf(c.currencies)], ["Government", c.government], ["Legislature", c.legislature],
              ...stats.slice(0, 2).map(({ i, p }) => [i.short, p ? `${formatValue(p[1], i.format)} (${p[0]})` : "No data"] as [string, ReactNode]),
            ]} />
          </Aside>
          <Aside id="issues" title="Ongoing issues">{issues.length ? <LinkList items={issues.map(({ s, n }) => ({ href: developingCard(s).href, title: s.label, note: `${plural(n, "entry", "entries")} naming ${c.name}, latest ${formatDate(s.latest)}` }))} /> : <p className="small muted">{desk.eventsError ? `The news source did not respond: ${desk.eventsError}.` : `No developing story has named ${c.name} in the past four weeks.`}</p>}</Aside>
        </aside>
        <div>
          <Section id="overview" title="Overview">{wiki(c.overview, 3)}</Section>
          <Section id="government" title="Government and political system">
            {c.leaders.length > 0 && <div style={{ marginBottom: "var(--sp-32)" }}><dl className="leaders">{c.leaders.map((l) => <div key={l.title + l.name}><dt>{l.title}</dt><dd>{l.name}</dd></div>)}</dl><p className="small muted" style={{ marginTop: "var(--sp-16)" }}>As listed on {formatDate(countriesRetrieved)}. Leaders can change at any time.</p></div>}
            {wiki(c.politics)}
            <h3 style={{ margin: "var(--sp-32) 0 var(--sp-16)" }}>Next national votes</h3>
            <ElectionCalendar iso3={c.iso3} limit={4} compact />
          </Section>
          <Section id="economy" title="Economy and major industries">
            {wiki(c.economy)}
            {perPerson && <div style={{ marginTop: "var(--sp-32)" }}><CountryChart indicator={perPerson} isos={[c.iso3, "WLD"]} title={`GDP per person, ${c.name} and the world`} /></div>}
            <div style={{ marginTop: "var(--sp-24)" }}><Notice title="Itemized exports and imports are not connected yet.">For trade by product, see <a href={`https://wits.worldbank.org/CountryProfile/en/${c.iso3}`}>World Integrated Trade Solution</a>.</Notice></div>
          </Section>
          <Section id="relations" title="International relationships">
            {wiki(c.foreign)}
            <h3 style={{ margin: "var(--sp-32) 0 var(--sp-8)" }}>Organizations and groups</h3>
            <p className="inline-links">{c.unMember && <Link href="/profiles/united-nations">United Nations</Link>}{member.map((g) => <Link key={g.slug} href={g.profile ? `/profiles/${g.profile}` : `/map#group-${g.slug}`}>{g.name}</Link>)}</p>
            <p className="small muted" style={{ marginTop: "var(--sp-12)" }}>{!c.unMember && `${c.name} is not a UN member state. `}Covers the UN and 12 major groups, checked {formatDate(MEMBERSHIPS_CHECKED)}. It is not a full list.</p>
          </Section>
          <Section id="history" title="History">
            {wiki(c.history)}
            {past.length > 0 && <><h3 style={{ margin: "var(--sp-32) 0 var(--sp-8)" }}>Events in Worldview&rsquo;s timelines</h3><ol className="agenda" style={{ marginTop: "var(--sp-16)" }}>{past.slice(0, 14).map((e) => <li key={`${e.timeline.slug}/${e.slug}`}><span className="d">{e.date.slice(0, 4)}</span><span><Link href={`/history/${e.timeline.slug}/${e.slug}`}><strong>{e.title}</strong></Link><span className="t">{e.timeline.title}</span></span></li>)}</ol></>}
          </Section>
        </div>
      </div>

      <Section id="news" title="Current news" more={{ href: `/live?country=${c.iso3}`, label: `All news naming ${c.name}` }}>
        {top ? <Columns at={rest.length ? "minmax(0, 6fr) minmax(0, 6fr)" : "minmax(0, 8fr)"}><StoryCard card={top} variant="feature" />{rest.length > 0 && <StoryList cards={rest.slice(0, 6)} variant="brief" />}</Columns>
          : <Notice title={`No report naming ${c.name} was found.`}>{desk.eventsError ? `The news source did not respond: ${desk.eventsError}.` : "Connected sources have listed none in the past four weeks. Coverage of smaller countries is thin, which says more about the sources than about the country."}</Notice>}
      </Section>

      <Section id="statistics" title="Statistics" more={{ href: `/research/data?country=${c.iso3}`, label: "Compare with other countries" }}>
        {stats.some((s) => s.p) ? (
          <>
            <div className="table-wrap folds">
              <table className="big-table">
                <thead><tr><th scope="col">Measure</th><th scope="col">{c.name}</th><th scope="col">World</th><th scope="col">Change over time</th></tr></thead>
                <tbody>{stats.map(({ i, p }) => {
                  const world = latestOf(seriesFor(i.code, "WLD")), series = seriesFor(i.code, c.iso3);
                  return (
                    <tr key={i.slug}>
                      <th scope="row"><Link href={`/research/data/${i.slug}?country=${c.iso3}`}>{i.name}</Link><span className="sub">{i.definition}</span></th>
                      <td>{p ? <><span className="value">{formatValue(p[1], i.format)}</span> <span className="small muted">{p[0]}</span></> : <span className="muted">{series.length ? `No data since ${series.at(-1)![0]}` : "No data"}</span>}</td>
                      <td data-label="World:">{world ? <>{formatValue(world[1], i.format)} <span className="small muted">{world[0]}</span></> : <span className="muted">No data</span>}</td>
                      <td>{series.length > 1 && <><Spark points={series} /><span className="small muted">{series[0]![0]} to {series.at(-1)![0]}</span></>}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
            <p className="source"><WorldBankSource indicator={stats[0]!.i} /> World figures are totals for population and GDP, and averages for the rest. Each line has its own scale.</p>
            {charts.length > 0 && <div className="halves" style={{ marginTop: "var(--sp-48)" }}>{charts.map((i) => <CountryChart key={i.slug} indicator={i} isos={[c.iso3]} />)}</div>}
          </>
        ) : <Notice title="The World Bank publishes no series for this country." />}
      </Section>

      {people.length > 0 && <Section title="People and organizations"><ProfileGrid items={people} /><ImageCreditsLink /></Section>}

      <Section id="related" title="Related countries and regions">
        <dl className="terms">
          {near.length > 0 && <div><dt>Shares a land border with</dt><dd className="inline-links">{near.map((x) => <Link key={x.iso3} href={`/country/${x.iso3.toLowerCase()}`}>{x.name}</Link>)}</dd></div>}
          {region.length > 0 && <div><dt>{near.length ? "Also in" : "In"} {c.subregion}</dt><dd className="inline-links">{region.map((x) => <Link key={x.iso3} href={`/country/${x.iso3.toLowerCase()}`}>{countryName(x.iso3)}</Link>)}</dd></div>}
        </dl>
      </Section>
    </div>
  );
}
