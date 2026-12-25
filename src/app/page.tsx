import type { Metadata } from "next";
import Link from "next/link";
import { Comparison } from "@/components/coverage";
import { UsChart } from "@/components/data-parts";
import { LeadStory } from "@/components/front";
import { Globe } from "@/components/globe";
import { Rotator } from "@/components/rotator";
import { Moment } from "@/components/time";
import { Developing, Notice, Section, StoryCard, Unavailable } from "@/components/ui";
import { getUsIndicator } from "@/content/indicators";
import { explainers, readingMinutes } from "@/content/explainers";
import { mastheadLine } from "@/content/masthead";
import { getTimeline, questionFor } from "@/content/timelines";
import { placeOf } from "@/lib/card";
import { isSpecific, type StoryCluster } from "@/lib/cluster";
import { oneEach } from "@/lib/compare";
import { formatDate } from "@/lib/format";
import { eachOnce } from "@/lib/front";
import { illustrate } from "@/lib/pictures";
import { places } from "@/lib/places";
import { countryName } from "@/lib/snapshot";
import { clusterCard, clusterHubs, contextFor, continues, countriesInNews, developingCard, explainersFor, getDesk, historyOf, profilesFor, seriesInNews, reportOn, reportsOn, splitHeadline } from "@/lib/stories";
import { firstSentences } from "@/lib/text";

export const revalidate = 900;
export const metadata: Metadata = { alternates: { canonical: "/" } };

/** How many stories the reader can move through at the top. */
const TURNS = 4;
const placeFor = ({ story, also }: { story: StoryCluster; also: StoryCluster[] }) => { const card = clusterCard(story, also); return placeOf(card.title, card.countries); };

export default async function Home() {
  const desk = await getDesk();

  // Each event once. The lead is the most widely reported specific event, and among the first few, one with background goes first.
  const events = eachOnce(desk.clusters.filter((c) => c.lead.category === "Original reporting" && isSpecific(c.lead.title)).slice(0, 40));
  const wide = events.filter(({ story }) => oneEach(story).length > 1);
  const candidates = (wide.length ? wide : events).slice(0, 4);
  const contexts = await Promise.all(candidates.map(({ story }) => contextFor(desk, story)));
  // A story with no place to show leads the list beside it instead, so the arrows always lie on a picture.
  const seen = candidates.map((x) => Boolean(placeFor(x)));
  const at = Math.max(0, [seen.findIndex((s, i) => s && contexts[i]), seen.indexOf(true), contexts.findIndex(Boolean)].find((i) => i >= 0) ?? 0);
  const first = candidates[at];

  // The comparison keeps one widely reported story for itself, so the same event is not told twice on the page.
  // When the lead is the only one with several reports, its own headlines are compared.
  const compared = wide.filter((x) => x !== first).sort((a, b) => oneEach(b.story).length - oneEach(a.story).length)[0] ?? wide[0];
  const rest = [...wide, ...events.filter((x) => !wide.includes(x))].filter((x) => x !== first && x !== compared);
  // The lead takes turns with the next stories that have a place to show, each from a different country so no picture repeats.
  const shown = first ? [first] : [], taken = new Set(shown.map((x) => placeFor(x)));
  for (const x of rest) { const place = placeFor(x); if (shown.length < TURNS && first && place && !taken.has(place)) { shown.push(x); taken.add(place); } }
  const ranked = rest.filter((x) => !shown.includes(x)).slice(0, 4);
  const told = [...shown, compared, ...ranked].flatMap((x) => (x ? [x.story, ...x.also] : []));

  // Stories that connected publishers are reporting too come before those known only from cited entries.
  const running = desk.leading.filter((s) => !told.some((c) => reportOn([c], s)));
  const direct = new Set(running.filter((s) => reportsOn(desk.clusters, s.events).length));
  const ongoing = [...running.filter((s) => direct.has(s)), ...running.filter((s) => !direct.has(s))].slice(0, 9);
  const lead = !first && ongoing[0] ? developingCard(ongoing[0]) : undefined;
  const developing = (first ? ongoing : ongoing.slice(1)).slice(0, 5);

  // Each story shown beside the lead has a picture the lead has not used.
  const [side, below] = [ranked.slice(0, 3), ranked.slice(3)];
  const beside = illustrate(side.map(({ story, also }) => ({ ...clusterCard(story, also), summary: "" })), [...taken].flatMap((p) => p ?? []));
  // Pictures for every story in the column or for none of them.
  const even = beside.every((c) => c.art && c.art.kind !== "none");
  const named = countriesInNews(desk).slice(0, 8);

  // Background for today's news: the timeline and explainer the most reports lead to, or a standing one when none do.
  const titles = desk.clusters.slice(0, 40).filter((c) => c.lead.category === "Original reporting");
  const history = titles.map((c) => historyOf(c.lead.title, clusterHubs(c), c.lead.subtopics)).find(Boolean) ?? getTimeline("united-nations")!;
  const explainer = titles.flatMap((c) => explainersFor(clusterHubs(c), profilesFor(c.lead.title))).find((x) => x.timeline !== history.slug) ?? explainers.find((x) => x.slug === "us-electoral-system") ?? explainers[0]!;
  const series = getUsIndicator(titles.map(seriesInNews).find(Boolean) ?? "us-inflation")!;

  const slides = await Promise.all(shown.map(async (x, i) => {
    const card = clusterCard(x.story, x.also), sources = oneEach(x.story).length;
    return { key: x.story.id, title: card.title, content: <LeadStory front card={card} priority={i === 0} marker={continues(desk, x.story) ? <Developing /> : undefined} context={x === first ? contexts[at] : await contextFor(desk, x.story)} compare={sources > 1 ? { href: `${card.href}#coverage`, sources } : undefined} /> };
  }));

  return (
    <div className="home">
      <div className="hero ocean">
        <header className="edition wrap"><h1>Today&rsquo;s briefing</h1><p>{mastheadLine}</p></header>
              {slides.length > 1 ? <Rotator label="Top stories" slides={slides} pictured={shown.every((x) => placeFor(x))} />
                : slides[0]?.content ?? (lead ? <LeadStory front card={lead} marker={<Developing />} />
                  : <Unavailable source="Current news" url="https://en.wikipedia.org/wiki/Portal:Current_events" reason={desk.eventsError}>Neither the publisher feeds nor the Current Events portal answered. History, country pages and data still work.</Unavailable>)}
            {beside.length > 0 && (
              <section className="also wrap" aria-labelledby="also-title">
                <h2 id="also-title">Also important</h2>
                <ol>{beside.map((c) => <li key={c.key}><StoryCard card={even ? c : { ...c, art: { kind: "none" } }} variant="row" /></li>)}{below.map(({ story, also }) => <li key={story.id}><StoryCard card={{ ...clusterCard(story, also), summary: "" }} variant="brief" /></li>)}</ol>
                <p><Link href="/live">All live news</Link></p>
              </section>
            )}
      </div>

      {desk.news.state !== "fresh" && <div className="wrap strip-top"><Notice title={desk.news.checkedAt ? "This news may be out of date." : "Publishers’ feeds are not available."}>{desk.news.checkedAt ? <>Most publishers were last read <Moment iso={desk.news.checkedAt} />. Newer reports may be missing.</> : "Only entries from Wikipedia’s Current Events portal are listed for now."}</Notice></div>}

      {compared && (
        <div className="stripe compared"><div className="wrap">
          <Section id="compare" title="Across newsrooms" intro="The same event, as each newsroom put it." more={{ href: "/live?kind=major", label: "More stories with several sources" }}>
            <Comparison story={compared.story} />
          </Section>
        </div></div>
      )}

      {developing.length > 0 && (
        <div className="ocean stripe atlas-band"><div className="wrap">
          <Section title="World at a glance" more={{ href: "/map", label: "Open the world atlas" }}>
            <Globe places={places} stories={developing.map((s) => ({ key: s.slug, href: `/developing/${encodeURIComponent(s.slug)}`, title: s.label, update: splitHeadline(s.events[0]!.text).title, date: s.latest, dateLabel: formatDate(s.latest).replace(/ \d{4}$/, ""), iso3: developingCard(s).countries[0] }))} />
            {named.length > 0 && <p className="most-named"><span>Most covered this week</span>{named.map((n) => <Link key={n.iso3} href={`/country/${n.iso3.toLowerCase()}`}>{countryName(n.iso3)}<span>{n.count}</span></Link>)}</p>}
          </Section>
        </div></div>
      )}

      <div className="stripe"><div className="wrap">
        <Section title="Understand the background" more={{ href: "/research", label: "Research library" }}>
          <div className="backgrounds">
            <article className="sunlit">
              <h3 className="kind-line">Explainer</h3>
              <p className="headline"><Link href={`/research/explainers/${explainer.slug}`}>{explainer.question}</Link></p>
              <p>{firstSentences(explainer.parts.overview, 4)}</p>
              <p className="meta"><Link className="btn" href={`/research/explainers/${explainer.slug}`}>Read the explainer</Link><span>{readingMinutes(explainer)} min read</span></p>
            </article>
            <UsChart indicator={series} range={10} height={270} />
            <article className="then">
              <h3 className="kind-line">Timeline</h3>
              <p className="headline"><Link href={`/history/${history.slug}`}>{questionFor(history)}</Link></p>
              <ol className="mini-line">{history.events.filter((e) => e.turning).slice(-4).map((e) => <li key={e.slug}><span>{e.date.slice(0, 4)}</span><Link href={`/history/${history.slug}/${e.slug}`}>{e.title}</Link></li>)}</ol>
            </article>
          </div>
        </Section>
      </div></div>
    </div>
  );
}
