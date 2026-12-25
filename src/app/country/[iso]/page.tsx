import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CountryChart, ElectionCalendar, WorldBankSource } from "@/components/data-parts";
import { FollowButton, SaveButton } from "@/components/keep-buttons";
import { Picture } from "@/components/media";
import { Columns } from "@/components/front";
import { Spark } from "@/components/indicator-table";
import { Facts, ImageCreditsLink, Notice, OnPage, PageHead, ProfileGrid, Section, StoryList } from "@/components/ui";
import { countryIndicators, getIndicator } from "@/content/indicators";
import { groupsOf, MEMBERSHIPS_CHECKED } from "@/content/memberships";
import { profiles } from "@/content/profiles";
import { allEvents } from "@/content/timelines";
import { countriesIn } from "@/lib/classify";
import { formatDate, formatValue, listOf } from "@/lib/format";
import { countries, countriesRetrieved, countryName, factsFor, getCountry, hasIndicator, latestOf, recentOf, revisionUrl, seriesFor, type ArticleSnapshot } from "@/lib/snapshot";
import { currentCards, developingCard, eventCountries, getDesk } from "@/lib/stories";
import { cleanIntro, firstSentences } from "@/lib/text";
import { Updated } from "@/components/time";

export const revalidate = 900;
export const dynamicParams = false;
export const generateStaticParams = () => countries.map((c) => ({ iso: c.iso3.toLowerCase() }));
type Params = { params: Promise<{ iso: string }> };
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const c = getCountry((await params).iso);
  return c ? { title: c.name, description: `${c.name}: government, economy, history, international ties, statistics and current news.` } : {};
}

const Passages = ({ items }: { items: { title: string; a: ArticleSnapshot; text: string }[] }) => (
  <ul className="background">{items.map(({ title, a, text }) => <li key={title}><h3>{title}</h3><div><p>{text}</p><p className="small"><a href={revisionUrl(a)}>Read more on Wikipedia<span className="sr">: {a.title}</span></a></p></div></li>)}</ul>
);

export default async function CountryPage({ params }: Params) {
  const c = getCountry((await params).iso);
  if (!c) notFound();
  const desk = await getDesk();
  const cards = currentCards(desk, (x) => x.countries.includes(c.iso3), 8);
  const issues = desk.developing.filter((s) => s.days > 1 && s.events.some((e) => eventCountries(e).includes(c.iso3)))
    .map((s) => ({ s, n: s.events.filter((e) => eventCountries(e).includes(c.iso3)).length })).sort((a, b) => b.n - a.n).slice(0, 6);
  const past = allEvents.filter((e) => countriesIn(`${e.place ?? ""}. ${e.title}. ${e.summary}`).includes(c.iso3)).sort((a, b) => a.date.localeCompare(b.date));
  const leaderNames = new Set(c.leaders.map((l) => l.name));
  const people = profiles.filter((p) => leaderNames.has(p.name) || (p.type !== "person" && countriesIn(`${factsFor(p.slug).find(([k]) => k === "Headquarters")?.[1] ?? ""}`).includes(c.iso3))).slice(0, 9);
  const member = groupsOf(c.iso3);
  const stats = countryIndicators.filter((i) => hasIndicator(i.code)).map((i) => ({ i, p: recentOf(i.code, c.iso3) }));
  const glance = ["population", "gdp-per-capita", "life-expectancy", "inflation"].flatMap((slug) => stats.filter((x) => x.i.slug === slug && x.p));
  const charts = ["population", "life-expectancy", "inflation", "unemployment"].flatMap((s) => { const i = getIndicator(s)!; return hasIndicator(i.code) && seriesFor(i.code, c.iso3).length > 1 ? [i] : []; }).slice(0, 2);
  const gdp = getIndicator("gdp-per-capita")!;
  const perPerson = hasIndicator(gdp.code) && seriesFor(gdp.code, c.iso3).length > 1 ? gdp : undefined;
  const near = c.borders.flatMap((iso) => getCountry(iso) ?? []);
  const region = countries.filter((x) => x.subregion === c.subregion && x.iso3 !== c.iso3 && !c.borders.includes(x.iso3)).slice(0, 10);
  const background = [
    { title: "Overview", a: c.overview }, { title: "Government and politics", a: c.politics }, { title: "Economy", a: c.economy }, { title: "Foreign relations", a: c.foreign }, { title: "History", a: c.history },
  ].flatMap(({ title, a }) => (a ? [{ title, a }] : []));
  // About 120 words stand open. The first passage always does.
  const passages = background.map(({ title, a }) => ({ title, a, text: firstSentences(cleanIntro(a.intro)) }));
  let words = 0;
  const open = Math.max(1, passages.filter((p) => (words += p.text.split(" ").length) <= 120).length);
  const href = `/country/${c.iso3.toLowerCase()}`;

  return (
    <div className="wrap">
      <PageHead title={c.name} intro={c.overview?.description ? [c.overview.description, c.capital[0] ? `Capital: ${listOf(c.capital)}` : ""].filter(Boolean).map((x) => x.replace(/\.?$/, ".")).join(" ") : undefined} crumbs={[["Countries", "/map"], [c.region, "/map#countries"]]}
        actions={<><FollowButton item={{ kind: "country", id: c.iso3, title: c.name, href }} /><SaveButton item={{ key: `country:${c.iso3}`, href, title: c.name, type: "Country profile" }} /></>}
        art={<Picture alt="" country={c.iso3} ratio="3 / 2" wide sizes="100vw" priority />}
        updated={desk.eventsAt && <Updated iso={desk.eventsAt} />} />
      <OnPage items={[["facts", "Key facts"], ["issues", "Ongoing issues"], ["statistics", "Statistics"], ["news", "News"], ["government", "Government"], ["background", "Background"], ["related", "Related countries"]]} />

      {glance.length > 0 && (
        <section id="glance" aria-label="Headline figures">
          <ul className="glance">{glance.map(({ i, p }) => (
            <li key={i.slug}><Link href={`/research/data/${i.slug}?country=${c.iso3}`}>{i.short}</Link><b>{formatValue(p![1], i.format)}</b><Spark points={seriesFor(i.code, c.iso3)} /><span>{p![0]}</span></li>
          ))}</ul>
          <p className="source"><WorldBankSource indicator={stats[0]!.i} /></p>
        </section>
      )}

      <div className="halves tops">
        <Section id="facts" title="Key facts">
          <Facts rows={[
            ["Official name", c.official === c.name ? "" : c.official], ["Capital", listOf(c.capital)], ["Largest city", /^capital$/i.test(c.largestCity) ? "" : c.largestCity],
            ["Region", `${c.subregion || c.region}`], ["Area", `${Math.round(c.area).toLocaleString("en-US")} square km`], ["Coast", c.landlocked ? "Landlocked" : ""],
            ["Languages", listOf(c.languages)], ["Currency", listOf(c.currencies)], ["Government", c.government], ["Legislature", c.legislature],
          ]} />
        </Section>
        <Section id="issues" title="Ongoing issues">
          {issues.length ? <ul className="links dated">{issues.map(({ s }) => <li key={s.slug}><Link className="go" href={developingCard(s).href}><strong>{s.label}</strong><span>{formatDate(s.latest)}</span></Link></li>)}</ul>
            : <p className="muted">{desk.eventsError ? `The news source did not respond: ${desk.eventsError}.` : `No developing story has named ${c.name} in the past four weeks.`}</p>}
        </Section>
      </div>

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
            <p className="source"><WorldBankSource indicator={stats[0]!.i} /></p>
            {perPerson && <div style={{ marginTop: "var(--sp-48)" }}><CountryChart indicator={perPerson} isos={[c.iso3, "WLD"]} title={`GDP per person, ${c.name} and the world`} /></div>}
            {charts.length > 0 && <details className="more-text more-charts"><summary>{listOf(charts.map((i, n) => (n ? i.short.toLowerCase() : i.short)))} over time</summary><div className="halves">{charts.map((i) => <CountryChart key={i.slug} indicator={i} isos={[c.iso3]} />)}</div></details>}
          </>
        ) : <Notice title="The World Bank publishes no series for this country." />}
        <p className="source"><a href={`https://wits.worldbank.org/CountryProfile/en/${c.iso3}`}>Trade by product, at World Integrated Trade Solution</a></p>
      </Section>

      <Section id="news" title="Current news" more={{ href: `/live?country=${c.iso3}`, label: `All news naming ${c.name}` }}>
        {cards.length ? <div className="news-first"><StoryList cards={cards.slice(0, 6)} variant="brief" /></div>
          : <Notice title={`No report naming ${c.name} was found.`}>{desk.eventsError ? `The news source did not respond: ${desk.eventsError}.` : "None in the past four weeks."}</Notice>}
      </Section>

      <Section id="government" title="Government">
        <Columns at="minmax(0, 7fr) minmax(0, 5fr)">
          <div>
            {c.leaders.length > 0 && <><dl className="leaders">{c.leaders.map((l) => <div key={l.title + l.name}><dt>{l.title}</dt><dd>{l.name}</dd></div>)}</dl><p className="small muted" style={{ marginTop: "var(--sp-16)" }}>As of {formatDate(countriesRetrieved)}.</p></>}
            <h3 className="column-title" style={{ marginTop: "var(--sp-32)" }}>Organizations and groups</h3>
            <p className="inline-links">{c.unMember && <Link href="/profiles/united-nations">United Nations</Link>}{member.map((g) => <Link key={g.slug} href={g.profile ? `/profiles/${g.profile}` : `/map#group-${g.slug}`}>{g.name}</Link>)}</p>
            <p className="small muted" style={{ marginTop: "var(--sp-12)" }}>{!c.unMember && `${c.name} is not a UN member state. `}Checked {formatDate(MEMBERSHIPS_CHECKED)}.</p>
          </div>
          <div><h3 className="column-title">Next national votes</h3><ElectionCalendar iso3={c.iso3} limit={4} compact /></div>
        </Columns>
      </Section>

      {people.length > 0 && <Section reference title="People and organizations"><ProfileGrid items={people} /><ImageCreditsLink /></Section>}

      <Section id="background" title="Background">
        {background.length ? (
          <>
            <Passages items={passages.slice(0, open)} />
            {passages.length > open && <details className="more-text"><summary>Show more</summary><Passages items={passages.slice(open)} /></details>}
            <p className="source">From Wikipedia, {formatDate(countriesRetrieved)}. <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
          </>
        ) : <p>No background text is stored for {c.name} yet.</p>}
        {past.length > 0 && <><h3 className="column-title" style={{ marginTop: "var(--sp-48)" }}>In Worldview&rsquo;s timelines</h3><ol className="agenda">{past.slice(0, 14).map((e) => <li key={`${e.timeline.slug}/${e.slug}`}><span className="d">{e.date.slice(0, 4)}</span><span><Link href={`/history/${e.timeline.slug}/${e.slug}`}><strong>{e.title}</strong></Link><span className="t">{e.timeline.title}</span></span></li>)}</ol></>}
      </Section>

      <Section reference id="related" title="Related countries and regions">
        <dl className="terms">
          {near.length > 0 && <div><dt>Shares a land border with</dt><dd className="inline-links">{near.map((x) => <Link key={x.iso3} href={`/country/${x.iso3.toLowerCase()}`}>{x.name}</Link>)}</dd></div>}
          {region.length > 0 && <div><dt>{near.length ? "Also in" : "In"} {c.subregion}</dt><dd className="inline-links">{region.map((x) => <Link key={x.iso3} href={`/country/${x.iso3.toLowerCase()}`}>{countryName(x.iso3)}</Link>)}</dd></div>}
        </dl>
      </Section>
    </div>
  );
}
