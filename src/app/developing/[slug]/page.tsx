import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FollowButton, SaveButton } from "@/components/keep-buttons";
import { Activity } from "@/components/hub-parts";
import { Certainty, Connections, CoverageTable, EntryList, EntryText, EntrySources, LiveBackground, StoryHistory, StoryTop } from "@/components/story-parts";
import { Aside, Facts, LinkList, Notice, OnPage, PageHead, Section, StoryList, Unavailable } from "@/components/ui";
import { countryName } from "@/lib/snapshot";
import { groupPublishers, slugToArticle } from "@/lib/current-events";
import { formatDate, plural } from "@/lib/format";
import { clusterCard, eventClass, eventText, explainersFor, getDesk, historyOf, newsImage, profilesFor, relatedDeveloping, reportsOn, storyCountries, timelinesFor } from "@/lib/stories";
import { getArticles, WINDOW_DAYS } from "@/lib/wikipedia";
import { Moment } from "@/components/time";

export const revalidate = 900;
type Params = { params: Promise<{ slug: string }> };
const read = async (params: Params["params"]) => slugToArticle(decodeURIComponent((await params).slug));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const article = await read(params);
  return { title: `${article}: updates and background`, description: `Dated reports on ${article}, compared by publisher, with background and sources.` };
}

export default async function Developing({ params }: Params) {
  const article = await read(params);
  const desk = await getDesk();
  if (desk.eventsError) return <div className="wrap"><PageHead title={article} crumbs={[["Live", "/live"]]} /><Unavailable source="Wikipedia's Current Events portal" url="https://en.wikipedia.org/wiki/Portal:Current_events" reason={desk.eventsError} /></div>;
  const filed = desk.events.filter((e) => e.topics.some((t) => t.article === article));
  const events = filed.length ? filed : desk.events.filter((e) => e.articles.includes(article));
  if (!events.length) notFound();

  const background = (await getArticles(article)).get(article);
  const text = events.map(eventText).join(" ");
  const articles = [...new Set(events.flatMap((e) => e.articles))];
  const countries = storyCountries(events);
  const people = profilesFor(text, articles);
  const hubs = [...new Set(events.flatMap((e) => eventClass(e).hubs))];
  const publishers = groupPublishers(events);
  const reports = new Set(events.flatMap((e) => e.sources.map((s) => s.url))).size;
  const direct = reportsOn(desk.clusters, events).slice(0, 5);
  const [latest] = events;
  const first = events.at(-1)!;
  const title = article.replace(/ \([^)]*\)$/, "");
  const parents = [...new Set(events.flatMap((e) => { const i = e.topics.findIndex((t) => t.article === article); return i > 0 ? e.topics.slice(0, i) : []; }).flatMap((t) => (t.article ? [t.article] : [])))];

  const timeline = historyOf(title, hubs, [...new Set(events.flatMap((e) => eventClass(e).subtopics))]);
  const about = background?.description;
  const image = newsImage(background?.image);
  const self = desk.developing.find((s) => s.article === article);
  // An umbrella topic gathers separate events, so the narrower stories inside it are offered first.
  const threads = self?.broad ? desk.developing.filter((s) => self.children.includes(s.article)).slice(0, 8) : [];

  return (
    <div className="wrap">
      <StoryTop
        crumbs={[["Live feed", "/live"], [self?.broad ? "Wider situations" : "Ongoing stories", "/live#developing"]]}
        title={title}
        standfirst={about ? about[0]!.toUpperCase() + about.slice(1) : undefined}
        meta={<>
          <span><strong>{plural(events.length, "update")}</strong> since {formatDate(first.date)}</span>
          <span>Latest {formatDate(latest!.date)}</span>
          <span>{plural(reports, "report")} from {plural(publishers.length, "publisher")}</span>
          {countries.length > 0 && <span>{countries.slice(0, 3).map(countryName).join(", ")}</span>}
        </>}
        actions={<><FollowButton item={{ kind: "story", id: article.replace(/ /g, "_"), title, href: `/developing/${encodeURIComponent(article.replace(/ /g, "_"))}` }} />
          <SaveButton item={{ key: `developing:${article}`, href: `/developing/${encodeURIComponent(article.replace(/ /g, "_"))}`, title, type: "Developing story" }} /></>}
        picture={{ image, alt: image?.caption ?? title, hub: hubs[0], country: countries[0] }}
      />
      <OnPage items={[["happened", "What happened"], ...(threads.length ? [["threads", "Stories inside it"] as [string, string]] : []), ...(background ? [["background", "Background"] as [string, string]] : []), ["known", "Known"], ["unclear", "Uncertain"], ["latest", "Updates"], ...(timeline ? [["history", "Timeline"] as [string, string]] : []), ["coverage", "Sources"]]} />
      <div className="split">
        <div>
          <Section id="happened" title="What happened most recently">
            <p className="report-text reading"><EntryText event={latest!} /></p>
            <div style={{ marginTop: "var(--sp-16)" }}><EntrySources event={latest!} /></div>
          </Section>
          {direct.length > 0 && <Section id="reports" title="From publishers directly" intro="Reports in connected publishers’ own words, matched to this story by wording, place and date."><StoryList cards={direct.map(clusterCard)} /></Section>}
          {threads.length > 0 && (
            <Section id="threads" title="Separate stories inside it" intro="This topic covers several events at once. Each of these has its own page.">
              <LinkList items={threads.map((s) => ({ href: `/developing/${encodeURIComponent(s.slug)}`, title: s.label, note: `${plural(s.events.length, "update")}, latest ${formatDate(s.latest)}` }))} />
            </Section>
          )}
          {background && <Section id="background" title="Background"><LiveBackground article={background} paragraphs={2} /></Section>}
          <Certainty events={events} />
          <Section id="latest" title="Every update" intro={`Cited entries filed under this story in the past ${WINDOW_DAYS} days, newest first.`}>
            <EntryList events={events} />
          </Section>
          <StoryHistory timeline={timeline} title={title} />
          <Section id="coverage" title="Original sources" intro="Which publishers the entries rely on. More reports do not make a claim more reliable, so open the originals.">
            <CoverageTable rows={publishers} caption={`${plural(reports, "report")} from ${plural(publishers.length, "publisher")}`} />
          </Section>
          {!background && <Notice title="No background article could be loaded.">Wikipedia did not return one just now. <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(article)}`}>Look for it on Wikipedia</a></Notice>}
        </div>
        <Connections people={people} countries={countries} developing={relatedDeveloping(desk, articles, article)} timelines={timelinesFor(text)} explainers={explainersFor(hubs, people)}>
          <Aside title="Story status">
            {events.length > 1 && <div style={{ marginBottom: "var(--sp-16)" }}><Activity events={events} latestDay={desk.latestDay!} /><p className="small muted">Entries per day over four weeks, up to {formatDate(desk.latestDay!)}</p></div>}
            <Facts rows={[
              ["First entry", <>{formatDate(first.date)}{first.date <= new Date(Date.parse(desk.today) - (WINDOW_DAYS - 2) * 86_400_000).toISOString().slice(0, 10) ? ". It may have begun earlier" : ""}</>],
              ["Latest entry", formatDate(latest!.date)],
              ["Part of", parents.length ? parents.map((p) => p.replace(/ \([^)]*\)$/, "")).join(", ") : ""], ["Checked", desk.eventsAt ? <Moment iso={desk.eventsAt} /> : ""],
            ]} />
          </Aside>
        </Connections>
      </div>
    </div>
  );
}
