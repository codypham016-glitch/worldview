import type { Metadata } from "next";
import Link from "next/link";
import { CoverageRows, oneEach } from "@/components/coverage";
import { CountryChart } from "@/components/data-parts";
import { Columns, developingUpdates, LeadStory, otherHeadlines, PublisherCounts } from "@/components/front";
import { Globe } from "@/components/globe";
import { HistoryLine, pointsOf } from "@/components/history-line";
import { LineChart } from "@/components/line-chart";
import { Picture } from "@/components/media";
import { SearchBox } from "@/components/search-box";
import { LinkList, Section, StoryCard, StoryList, timelineLink, Unavailable } from "@/components/ui";
import { explainers } from "@/content/explainers";
import { getIndicator, usIndicators } from "@/content/indicators";
import { getHub, hubs, plannedCategories } from "@/content/hubs";
import { papers } from "@/content/library";
import { allEvents, timelines } from "@/content/timelines";
import type { HubSlug } from "@/content/types";
import { formatDate, formatDateTime, formatSpan, formatValue, readingNote } from "@/lib/format";
import { places } from "@/lib/places";
import { getUsSeries } from "@/lib/public-data";
import { eventImage, imageFor } from "@/lib/snapshot";
import { clusterCards, countriesInNews, currentCards, currentFor, developingCard, eventCountries, eventHref, eventText, getDesk, profilesFor, reportOn, splitHeadline, timelinesFor, withImages } from "@/lib/stories";

export const revalidate = 900;
export const metadata: Metadata = { alternates: { canonical: "/" } };

const TRIES = ["What is happening in Taiwan?", "History of the Federal Reserve", "Major developments in neuroscience"];
const MIX = ["United States", "International"];

export default async function Home() {
  const [desk, inflation] = await Promise.all([getDesk(), getUsSeries("us-inflation")]);

  // The most widely reported story leads, provided a licensed photograph of its subject exists among the first few.
  const top = desk.clusters.filter((c) => c.lead.category === "Original reporting").slice(0, 14);
  const topCards = await clusterCards(top, desk.developing);
  const pick = Math.max(0, topCards.slice(0, 6).findIndex((c) => c.image));
  const leadCluster = top[pick];
  // A developing story that the lead already reports is not shown a second time.
  const ongoing = desk.leading.filter((s) => !leadCluster || !reportOn([leadCluster], s)).slice(0, 7);
  const developing = await withImages(ongoing.map((s) => ({ card: developingCard(s), article: s.article })));
  const lead = topCards[pick] ?? developing.shift();
  const compared = [...top].filter((c) => c !== leadCluster).sort((a, b) => oneEach(b).length - oneEach(a).length)[0];
  const alsoCovered = top.filter((c) => c !== leadCluster && c !== compared && c.publishers.length > 1).slice(0, 4);
  // When the Current Events portal answers with too little to fill the section, the most widely reported stories join it.
  const enough = developing.length > 2;
  const mosaic = enough ? developing : [...developing, ...topCards.filter((c) => c !== lead && c.key !== `story:${compared?.id}` && !alsoCovered.some((a) => c.key === `story:${a.id}`))].slice(0, 7);
  const [feature, ...others] = [...mosaic.filter((c) => c.image), ...mosaic.filter((c) => !c.image)];

  const used = new Set<string>([...mosaic.map((c) => c.key.replace(/^story:/, "")), ...desk.leading.slice(0, 7).flatMap((s) => [s.article, s.events[0]!.id]), ...[leadCluster, compared, ...alsoCovered].flatMap((c) => (c ? [c.id] : []))]);
  const cardsFor = (match: Parameters<typeof currentCards>[1], n: number, subject?: HubSlug) => {
    const cards = currentCards(desk, match, n, used, subject);
    return cards.map((c) => topCards.find((t) => t.key === c.key) ?? c);
  };
  const halves = [
    { title: MIX[0]!, href: "/country/usa", cards: cardsFor((x) => x.countries[0] === "USA", 4) },
    { title: MIX[1]!, href: "/explore/global-affairs", cards: cardsFor((x) => x.countries.length > 0 && !x.countries.includes("USA"), 4) },
  ].filter((s) => s.cards.length);
  const subjects = hubs.filter((h) => h.slug !== "global-affairs").map((h) => ({ title: h.short, href: `/explore/${h.slug}`, cards: cardsFor((x) => x.hubs.includes(h.slug), 4, h.slug) })).filter((s) => s.cards.length);
  const other = cardsFor((x) => x.hubs.length === 0, 3);

  const news = countriesInNews(desk.events, desk.latestDay);
  const inNews = new Set(news.map((n) => n.iso3));
  const newsPlaces = news.map((n) => {
    const about = desk.events.filter((x) => eventCountries(x).includes(n.iso3));
    const mainly = about.filter((x) => eventCountries(x)[0] === n.iso3);
    const e = mainly.find((x) => !/^sport/i.test(x.category)) ?? mainly[0] ?? about[0];
    return { ...places.find((p) => p.iso3 === n.iso3)!, count: n.count, headline: e && { title: splitHeadline(e.text).title.replace(/^(.{0,150})\s.*$/s, (m, a: string) => (m.length > 155 ? `${a}…` : m)), href: eventHref(e) } };
  });

  // An event from this date in an earlier year, or a turning point that changes daily.
  const dayNumber = Math.floor(Date.parse(desk.today) / 86_400_000);
  const illustrated = allEvents.filter((e) => e.turning && /\.jpe?g/i.test(eventImage(e)?.src ?? ""));
  const anniversary = allEvents.find((e) => e.date.length === 10 && e.date.slice(5) === desk.today.slice(5) && eventImage(e));
  const headlines = [...top.map((c) => c.lead.title), ...desk.leading.map((s) => s.events.map(eventText).join(" "))].join(". ");
  const named = profilesFor(headlines, desk.leading.flatMap((s) => s.events.flatMap((e) => e.articles)));
  const behind = timelinesFor(headlines);
  const spotlight = anniversary ?? illustrated.filter((e) => e.timeline === behind[0])[dayNumber % Math.max(1, illustrated.filter((e) => e.timeline === behind[0]).length)] ?? illustrated[dayNumber % illustrated.length]!;
  const line = spotlight.timeline;
  const now = currentFor(desk, line);
  const elsewhere = timelines.filter((t) => !behind.includes(t) && t !== line);
  const paper = papers[dayNumber % papers.length]!;

  const measure = usIndicators.find((i) => i.slug === "us-inflation")!;
  const obs = inflation.ok ? inflation.data.observations : [];
  const latest = obs.at(-1), yearAgo = latest && obs.find(([d]) => d === `${Number(latest[0].slice(0, 4)) - 1}${latest[0].slice(4)}`);
  const peak = obs.filter(([d]) => d >= "2020").reduce<typeof latest>((a, b) => (!a || b[1] > a[1] ? b : a), undefined);
  const population = getIndicator("population")!;

  return (
    <>
      <div className="wrap">
        <header className="front">
          <div>
            <p>{formatDate(desk.today)}</p>
            <h1>Understand what&rsquo;s happening. Explore why it matters.</h1>
          </div>
          <div>
            <SearchBox />
            <p className="small" style={{ marginTop: 8 }}>Try {TRIES.map((t, i) => <span key={t}>{i > 0 && ", "}<Link href={`/search?q=${encodeURIComponent(t)}`}>{t}</Link></span>)}</p>
          </div>
        </header>
        <nav className="front-subjects" aria-label="Subjects"><ul>{hubs.map((h) => <li key={h.slug}><Link href={`/explore/${h.slug}`}>{h.name.replace(" and International Relations", "")}</Link></li>)}</ul></nav>

        {lead
          ? <LeadStory card={lead} updatesTitle={leadCluster ? "How others are reporting it" : "Latest updates"} updates={leadCluster ? otherHeadlines(leadCluster) : desk.leading[0] && developingUpdates(desk.leading[0])} />
          : <div className="section"><Unavailable source="Current news" url="https://en.wikipedia.org/wiki/Portal:Current_events" reason={desk.eventsError}>Neither the publisher feeds nor the Current Events portal answered. History, country pages and data below still work.</Unavailable></div>}

        <Section title={enough ? "Developing stories" : "More top stories"} more={enough ? { href: "/live#developing", label: "All developing stories" } : { href: "/live", label: "All news" }}
          intro={enough ? `Stories with new cited reports on several days this month. Checked ${formatDateTime(desk.eventsAt!)}.` : `Wikipedia’s Current Events portal, which tracks stories over time, ${desk.eventsError ? "is not answering" : desk.eventsIncomplete ? "is only partly readable" : "lists few new developments"} right now, so these come mostly from publisher feeds.${desk.eventsError ?? desk.eventsIncomplete ? ` Reason: ${(desk.eventsError ?? desk.eventsIncomplete)!.replace(/\.$/, "").replace(/^./, (x) => x.toLowerCase())}.` : ""}`}>
          {feature ? (
            <Columns at="minmax(0, 6fr) minmax(0, 3.4fr) minmax(0, 3.6fr)">
              <StoryCard card={feature} variant="feature" />
              <div className="stack-lg">{others.slice(0, 2).map((c) => <StoryCard key={c.key} card={c} variant={c.image ? "image" : "text"} />)}</div>
              <StoryList cards={others.slice(2, 7)} variant="brief" />
            </Columns>
          ) : <Unavailable source="Wikipedia's Current Events portal" url="https://en.wikipedia.org/wiki/Portal:Current_events" reason={desk.eventsError} />}
        </Section>

        {compared && oneEach(compared).length > 1 && (
          <Section title="One story, several newsrooms" more={{ href: "/live?kind=major", label: "Stories with more than one publisher" }} intro="The same event in each publisher’s own words. Compare what they put first.">
            <Columns at="minmax(0, 8.4fr) minmax(0, 3.6fr)">
              <div>
                <CoverageRows articles={oneEach(compared).slice(0, 4)} summaries />
                <p style={{ marginTop: 14 }}><Link href={`/story/${compared.id}`}>What is known, and what is not</Link></p>
              </div>
              {alsoCovered.length > 0 && <div><h3 className="column-title">Also widely covered</h3><PublisherCounts clusters={alsoCovered} /></div>}
            </Columns>
          </Section>
        )}

        {halves.length + subjects.length > 0 && (
          <Section title="Today’s world" more={{ href: "/live", label: "Everything in the live feed" }}>
            {halves.length > 0 && (
              <Columns at={halves.length > 1 ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)"}>
                {halves.map((s) => {
                  const [first, ...more] = [...s.cards].sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)));
                  return (
                    <div key={s.title}>
                      <h3 className="column-title"><Link href={s.href}>{s.title}</Link></h3>
                      {first && <StoryCard card={first} variant={first.image ? "row" : "text"} heading="h4" />}
                      <div style={{ marginTop: 20, borderTop: "1px solid var(--line)", paddingTop: 18 }}><StoryList cards={more} variant="brief" heading="h4" /></div>
                    </div>
                  );
                })}
              </Columns>
            )}
            {subjects.length > 0 && (
              <div style={{ borderTop: "1px solid var(--line)", marginTop: 36, paddingTop: 30 }}>
                <Columns at={`repeat(${subjects.length}, minmax(0, 1fr))`}>
                  {subjects.map((s) => <div key={s.title}><h3 className="column-title"><Link href={s.href}>{s.title}</Link></h3><StoryList cards={s.cards} variant="brief" heading="h4" /></div>)}
                </Columns>
              </div>
            )}
            {other.length > 0 && (
              <div style={{ borderTop: "1px solid var(--line)", marginTop: 36, paddingTop: 24 }}>
                <h3 className="column-title"><Link href="/live?subject=other">Other developments</Link></h3>
                <Columns>{other.map((c) => <StoryCard key={c.key} card={c} variant="brief" heading="h4" />)}</Columns>
              </div>
            )}
          </Section>
        )}
      </div>

      {newsPlaces.length > 0 && (
        <div className="band on-navy">
          <div className="wrap">
            <Section title="Around the world this week" more={{ href: "/map", label: "Open the world map" }} intro={`Countries named most often in cited reports over the seven days to ${formatDate(desk.latestDay!)}. Each name opens a country page.`}>
              <Globe places={newsPlaces} others={places.filter((p) => !inNews.has(p.iso3))} days={7} latest={formatDate(desk.latestDay!, true)} />
            </Section>
          </div>
        </div>
      )}

      <div className="wrap">
        <Section title="Data and research" more={{ href: "/research", label: "Research library" }}>
          <div className="split narrow-lead">
            <div className="stack">
              {latest ? (
                <>
                  <h3 className="headline" style={{ fontSize: "var(--h-feature)" }}>US prices rose {formatValue(latest[1], "percent")} in the year to {formatDate(latest[0].slice(0, 7))}</h3>
                  {yearAgo && <p>A year earlier the rate was {formatValue(yearAgo[1], "percent")}.{peak ? ` The highest rate since 2020 was ${formatValue(peak[1], "percent")}, in ${formatDate(peak[0].slice(0, 7))}.` : ""}</p>}
                  <p className="muted">This tracks what households pay for the same basket of goods and services. {measure.why}</p>
                  <p><Link href="/economy">Compare nine measures of the US economy</Link></p>
                </>
              ) : (
                <>
                  <h3 className="headline" style={{ fontSize: "var(--h-feature)" }}>India passed China as the most populous country</h3>
                  <p className="muted">{population.why}</p>
                  <p><Link href="/research/data/population">Compare any country</Link></p>
                </>
              )}
            </div>
            {latest && inflation.ok
              ? <LineChart title="Inflation in the United States" unit={measure.definition} series={[{ name: measure.name, points: obs.map(([d, v]) => [Date.parse(d), v]) }]} format={measure.format} x="date" defaultRange={20} height={340}
                  source={<>{measure.agency}, through <a href={`https://fred.stlouisfed.org/series/${measure.series}`}>FRED</a>. {measure.frequency}. {readingNote(inflation.fetchedAt, inflation.data.saved, "FRED")}.</>} />
              : <CountryChart indicator={population} isos={["IND", "CHN", "USA"]} title="Population of the three largest countries" />}
          </div>
          <div style={{ borderTop: "1px solid var(--line)", marginTop: 44, paddingTop: 32 }}>
            <Columns at="minmax(0, 7fr) minmax(0, 5fr)">
              <article className="story feature">
                <h3 className="headline"><Link href={`/research/papers#${paper.slug}`}>{paper.title}</Link></h3>
                <div className="meta"><strong>{paper.authors}</strong><span>{paper.venue}, {paper.year}</span><span className={paper.status === "Preprint" ? "tag warn" : "tag"}>{paper.status}</span></div>
                <p>{paper.finding}</p>
                <p><strong style={{ color: "var(--ink)" }}>Keep in mind:</strong> {paper.limits}</p>
              </article>
              <div><h3 className="column-title">Start from the beginning</h3><LinkList items={explainers.slice(0, 4).map((x) => ({ href: `/research/explainers/${x.slug}`, title: x.title, note: x.question }))} /></div>
            </Columns>
          </div>
        </Section>

        <Section title="From the archive" more={{ href: "/history", label: "All timelines" }}>
          <div className="split wide-side" style={{ alignItems: "center" }}>
            <Picture image={eventImage(spotlight)} alt={eventImage(spotlight)?.caption ?? spotlight.title} hub={line.hub} ratio="16 / 10" sizes="(max-width: 1080px) 100vw, 760px" />
            <div className="stack">
              <p className="muted">{anniversary ? `On this day in ${spotlight.date.slice(0, 4)}` : formatSpan(spotlight.date, spotlight.end)}{spotlight.place ? `, ${spotlight.place}` : ""}</p>
              <h3 className="headline" style={{ fontSize: "var(--h-page)", lineHeight: 1.1 }}><Link href={`/history/${line.slug}/${spotlight.slug}`}>{spotlight.title}</Link></h3>
              <p>{spotlight.summary}</p>
              <p>{spotlight.significance}</p>
            </div>
          </div>
          <div style={{ marginTop: 48 }}>
            <h3 className="column-title"><Link href={`/history/${line.slug}`}>{line.title}</Link></h3>
            <HistoryLine points={pointsOf(line, 5)} now={now ? <Link href={now.href}>{now.title}</Link> : <Link href={`/history/${line.slug}`}>Where things stand now</Link>} />
          </div>
        </Section>

        <Section title="Explore by subject" more={{ href: "/explore", label: "All topics" }}>
          <ul className="subjects">
            {hubs.map((h) => (
              <li key={h.slug}>
                <Picture image={imageFor(h.photo)} alt={imageFor(h.photo)?.caption ?? h.photo} hub={h.slug} />
                <h3 className="headline"><Link href={`/explore/${h.slug}`}>{h.name}</Link></h3>
                <p>{h.intro.split(/(?<=\.)\s/)[0]}</p>
                <p className="inline-links">{h.subtopics.slice(0, 4).map((t) => <Link key={t.slug} href={`/explore/${h.slug}/${t.slug}`}>{t.name}</Link>)}</p>
              </li>
            ))}
          </ul>
          <p className="muted" style={{ marginTop: 40 }}>Planned next: {plannedCategories.map((c) => c.name).join(", ")}. <Link href="/about#roadmap">See the roadmap</Link></p>
        </Section>

        <Section title="Keep reading">
          <Columns at="repeat(3, minmax(0, 1fr))">
            <div><h3 className="column-title">History behind today&rsquo;s news</h3>{behind.length ? <LinkList items={behind.map(timelineLink)} /> : <p className="muted">No timeline matches today&rsquo;s main stories.</p>}</div>
            <div><h3 className="column-title">People and organizations in the news</h3><LinkList items={named.slice(0, 4).map((p) => ({ href: `/profiles/${p.slug}`, title: p.name, note: p.why }))} /></div>
            <div><h3 className="column-title">Something different</h3><LinkList items={Array.from({ length: 4 }, (_, i) => elsewhere[(dayNumber + i * 3) % elsewhere.length]!).filter((t, i, a) => a.indexOf(t) === i).map((t) => ({ ...timelineLink(t), note: getHub(t.hub)!.short }))} /></div>
          </Columns>
        </Section>
      </div>
    </>
  );
}
