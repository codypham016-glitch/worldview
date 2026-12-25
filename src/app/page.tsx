import type { Metadata } from "next";
import Link from "next/link";
import { Comparison } from "@/components/coverage";
import { UsChart } from "@/components/data-parts";
import { LeadStory } from "@/components/front";
import { Globe } from "@/components/globe";
import { Picture } from "@/components/media";
import { Rotator } from "@/components/rotator";
import { Moment } from "@/components/time";
import { Developing, Notice, Section, StoryCard, Unavailable } from "@/components/ui";
import { getUsIndicator } from "@/content/indicators";
import { mastheadLine } from "@/content/masthead";
import { placeOf } from "@/lib/card";
import { isSpecific, type StoryCluster } from "@/lib/cluster";
import { oneEach } from "@/lib/compare";
import { formatDate } from "@/lib/format";
import { eachOnce } from "@/lib/front";
import { newsPlaces, places } from "@/lib/places";
import { clusterCard, contextFor, continues, developingCard, getDesk, reportOn, reportsOn, splitHeadline } from "@/lib/stories";

export const revalidate = 900;
export const metadata: Metadata = { alternates: { canonical: "/" } };

/** How many stories take turns at the top. */
const TURNS = 4;
const placeFor = ({ story, also }: { story: StoryCluster; also: StoryCluster[] }) => { const card = clusterCard(story, also); return placeOf(card.title, card.countries); };

export default async function Home() {
  const desk = await getDesk();

  // Each event once. The lead is the most widely reported specific event, and among the first few, one with background goes first.
  const events = eachOnce(desk.clusters.filter((c) => c.lead.category === "Original reporting" && isSpecific(c.lead.title)).slice(0, 40));
  const wide = events.filter(({ story }) => oneEach(story).length > 1);
  const candidates = (wide.length ? wide : events).slice(0, 4);
  const contexts = await Promise.all(candidates.map(({ story }) => contextFor(desk, story)));
  const at = Math.max(0, contexts.findIndex(Boolean));
  const first = candidates[at];

  // The comparison keeps one widely reported story for itself, so the same event is not told twice on the page.
  const compared = wide.filter((x) => x !== first).sort((a, b) => oneEach(b.story).length - oneEach(a.story).length)[0];
  const rest = [...wide, ...events.filter((x) => !wide.includes(x))].filter((x) => x !== first && x !== compared);
  // The lead takes turns with the next stories that have a place to show, each from a different country so no picture repeats.
  const shown = first ? [first] : [], taken = new Set(shown.map((x) => placeFor(x)));
  for (const x of rest) { const place = placeFor(x); if (shown.length < TURNS && first && place && !taken.has(place)) { shown.push(x); taken.add(place); } }
  const ranked = rest.filter((x) => !shown.includes(x)).slice(0, 5);
  const told = [...shown, compared, ...ranked].flatMap((x) => (x ? [x.story, ...x.also] : []));

  // Stories that connected publishers are reporting too come before those known only from cited entries.
  const running = desk.leading.filter((s) => !told.some((c) => reportOn([c], s)));
  const direct = new Set(running.filter((s) => reportsOn(desk.clusters, s.events).length));
  const ongoing = [...running.filter((s) => direct.has(s)), ...running.filter((s) => !direct.has(s))].slice(0, 9);
  const lead = !first && ongoing[0] ? developingCard(ongoing[0]) : undefined;
  const developing = (first ? ongoing : ongoing.slice(1)).slice(0, 6);

  const { list: inNews } = newsPlaces(desk, new Set([...told.map((c) => c.id), ...ongoing.flatMap((s) => s.events.map((e) => e.id))]));

  const top = <p className="masthead-line">{mastheadLine}</p>;
  const slides = await Promise.all(shown.map(async (x, i) => {
    const card = clusterCard(x.story, x.also), sources = oneEach(x.story).length;
    return { key: x.story.id, title: card.title, content: <div className="wrap"><LeadStory top={top} card={card} priority={i === 0} marker={continues(desk, x.story) ? <Developing /> : undefined} context={x === first ? contexts[at] : await contextFor(desk, x.story)} compare={sources > 1 ? { href: `${card.href}#coverage`, sources } : undefined} /></div> };
  }));

  return (
    <div className="home">
      <h1 className="sr">Worldview, today&rsquo;s news</h1>
      <div className="hero ocean">
        {slides.length > 1
          ? <Rotator label="Top stories" slides={slides} />
          : slides[0]?.content ?? (
            <div className="wrap">
              {lead ? <LeadStory top={top} card={lead} marker={<Developing />} />
                : <div className="lead-text">{top}<Unavailable source="Current news" url="https://en.wikipedia.org/wiki/Portal:Current_events" reason={desk.eventsError}>Neither the publisher feeds nor the Current Events portal answered. History, country pages and data still work.</Unavailable></div>}
            </div>
          )}
      </div>

      {(ranked.length > 0 || desk.news.state !== "fresh") && (
        <div className="wrap strip-top">
          {desk.news.state !== "fresh" && <Notice title={desk.news.checkedAt ? "This news may be out of date." : "Publishers’ feeds are not available."}>{desk.news.checkedAt ? <>Most publishers were last read <Moment iso={desk.news.checkedAt} />. Newer reports may be missing.</> : "Only entries from Wikipedia’s Current Events portal are listed for now."}</Notice>}
          {ranked.length > 0 && <ol className="secondary" aria-label="More top stories">{ranked.map(({ story, also }) => <li key={story.id}><StoryCard card={{ ...clusterCard(story, also), summary: "" }} heading="h2" /></li>)}</ol>}
        </div>
      )}

      {developing.length > 0 && (
        <div className="ocean stripe"><div className="wrap">
          <Section title="Developing stories" more={{ href: "/live#developing", label: "All ongoing stories" }}>
            <Globe places={places} stories={developing.map((s) => ({ key: s.slug, href: `/developing/${encodeURIComponent(s.slug)}`, title: s.label, update: splitHeadline(s.events[0]!.text).title, date: s.latest, dateLabel: formatDate(s.latest).replace(/ \d{4}$/, ""), iso3: developingCard(s).countries[0] }))} />
          </Section>
        </div></div>
      )}

      {compared && (
        <div className="sun stripe"><div className="wrap">
          <Section id="compare" title="One story, several newsrooms" more={{ href: "/live?kind=major", label: "More stories with several sources" }}>
            <Comparison story={compared.story} />
          </Section>
        </div></div>
      )}

      {inNews.length > 0 && (
        <div className="stripe"><div className="wrap">
          <Section title="Around the world this week" more={{ href: "/map", label: "Open the world map" }}>
            <ul className="world">
              {inNews.slice(0, 6).map((p) => (
                <li key={p.iso3}>
                  <Picture alt="" country={p.iso3} ratio="16 / 10" sizes="(max-width: 760px) 100vw, 400px" />
                  <p className="where"><Link href={`/country/${p.iso3.toLowerCase()}`}>{p.name}</Link><span>{p.count} {p.count === 1 ? "story" : "stories"}</span></p>
                  {p.headline && <><h3 className="headline"><Link href={p.headline.href}>{p.headline.title}</Link></h3><p className="meta">{p.headline.source}</p></>}
                </li>
              ))}
            </ul>
          </Section>
        </div></div>
      )}

      <div className="mist stripe"><div className="wrap">
        <Section title="In numbers" more={{ href: "/economy", label: "All US economic measures" }}>
          <UsChart indicator={getUsIndicator("us-inflation")!} range={10} height={360} big />
        </Section>
      </div></div>
    </div>
  );
}
