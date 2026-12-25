import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SaveButton } from "@/components/keep-buttons";
import { Connections, EntrySources, EntryText, LiveBackground, StoryHistory, StoryTop } from "@/components/story-parts";
import { Aside, Facts, PageHead, Section, Unavailable } from "@/components/ui";
import { storySlug } from "@/lib/current-events";
import { formatDate, plural } from "@/lib/format";
import { ATTRIBUTED, CONTESTED, eventCard, eventClass, eventCountries, eventText, explainersFor, getDesk, historyOf, newsImage, profilesFor, relatedDeveloping, timelinesFor, topicArticle } from "@/lib/stories";
import { getHub } from "@/content/hubs";
import { countryName } from "@/lib/snapshot";
import { excerpt } from "@/lib/text";
import { getArticles, getEventsOn, portalUrl } from "@/lib/wikipedia";

export const revalidate = 900;
type Params = { params: Promise<{ date: string; id: string }> };
async function find(params: Params["params"]) {
  const { date, id } = await params;
  if (!/^20\d\d-[01]\d-[0-3]\d$/.test(date) || Number.isNaN(Date.parse(date))) notFound();
  const day = await getEventsOn(date);
  return { date, day, event: day.ok ? day.data.find((e) => e.id === id) : undefined };
}
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { event, date } = await find(params);
  return event ? { title: eventCard(event).title, description: excerpt(event.text, 155) } : { title: `Reports from ${formatDate(date)}` };
}

export default async function EventPage({ params }: Params) {
  const { event, day, date } = await find(params);
  if (!day.ok) return <div className="wrap"><PageHead title={`Reports from ${formatDate(date)}`} crumbs={[["Live", "/live"]]} /><Unavailable source="Wikipedia's Current Events portal" url={portalUrl(date)} reason={day.reason} /></div>;
  if (!event) {
    return (
      <div className="wrap">
        <PageHead title="This entry has changed" crumbs={[["Live", "/live"]]} intro={<>Volunteers edit the Current Events portal, and this entry has been reworded or removed since the link was made. <Link href={`/live?date=${date}`}>See everything from {formatDate(date)}</Link> or <a href={portalUrl(date)}>open the source page</a>.</>} />
      </div>
    );
  }
  const desk = await getDesk();
  const topic = topicArticle(event);
  const main = topic ?? event.articles[0];
  const background = main ? (await getArticles(main)).get(main) : undefined;
  const card = eventCard(event);
  const image = newsImage(background?.image);
  const countries = eventCountries(event);
  const { hubs, subtopics } = eventClass(event);
  const text = eventText(event);
  const people = profilesFor(text, event.articles);
  const siblings = topic ? desk.events.filter((e) => e.id !== event.id && e.topics.some((t) => t.article === topic)).length : 0;
  const publishers = new Set(event.sources.map((s) => s.publisher)).size;

  return (
    <div className="wrap">
      <StoryTop
        crumbs={[["Live feed", "/live"], [formatDate(date), `/live?date=${date}`], ...(hubs[0] ? [[getHub(hubs[0])!.name, `/explore/${hubs[0]}`] as [string, string]] : [])]}
        title={card.title}
        meta={<>
          <span>Wikipedia entry, citing <strong>{[...new Set(event.sources.map((x) => x.publisher))].join(", ")}</strong></span>
          <span>{formatDate(date)}</span>
          {countries.length > 0 && <span>{countries.slice(0, 3).map(countryName).join(", ")}</span>}
        </>}
        actions={<>{topic && siblings > 0 && <Link className="btn" href={`/developing/${storySlug(topic)}`}>All {siblings + 1} updates on this story</Link>}<SaveButton item={{ key: card.key, href: card.href, title: card.title, type: "News entry" }} /></>}
        picture={{ image, alt: image?.caption ?? background?.title ?? "", hub: hubs[0], country: countries[0] }}
      />
      <div className="split">
        <div>
          <Section title="What happened">
            <p className="report-text reading"><EntryText event={event} /></p>
            <div style={{ marginTop: "var(--sp-16)" }}><EntrySources event={event} /></div>
          </Section>
          <Section title="What is known, and how well">
            <p className="reading">{publishers > 1 ? `The entry cites ${plural(publishers, "publisher")}.` : "The entry rests on one report, so treat details as preliminary until others confirm them."}{CONTESTED.test(event.text) ? " It contains accusations, denials or unconfirmed claims." : ATTRIBUTED.test(event.text) ? " It repeats what one side says." : ""} Read the originals before relying on it.</p>
            <ul className="links" style={{ marginTop: "var(--sp-24)", maxWidth: 680 }}>{event.sources.map((s) => <li key={s.url}><a className="go" href={s.url}><strong>{s.publisher}</strong><span>{new URL(s.url).hostname.replace(/^www\./, "")}</span></a></li>)}</ul>
          </Section>
          <StoryHistory timeline={historyOf(card.title, hubs, subtopics)} title={card.title} />
          {background && <Section title={topic ? "Background to the wider story" : `Background: ${background.title}`}><LiveBackground article={background} /></Section>}
        </div>
        <Connections people={people} countries={countries} developing={relatedDeveloping(desk, event.articles, topic)} timelines={timelinesFor(text)} explainers={explainersFor(hubs, people)}>
          <Aside title="About this entry"><Facts rows={[["Date", formatDate(date)], ["Section", event.category], ["Publishers", String(publishers)], ["Listed by", <a key="p" href={portalUrl(date)}>Wikipedia Current Events</a>]]} /></Aside>
        </Connections>
      </div>
    </div>
  );
}
