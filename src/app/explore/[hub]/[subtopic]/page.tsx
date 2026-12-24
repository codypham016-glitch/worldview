import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ElectionCalendar, PaperCard } from "@/components/data-parts";
import { FollowButton } from "@/components/keep-buttons";
import { Picture } from "@/components/media";
import { Aside, ImageCreditsLink, LinkList, Notice, PageHead, ProfileGrid, Section, StoryCard, StoryList, timelineLink, WikiText } from "@/components/ui";
import { explainers } from "@/content/explainers";
import { allSubtopics, getHub } from "@/content/hubs";
import { papers } from "@/content/library";
import { profiles } from "@/content/profiles";
import { timelines } from "@/content/timelines";
import { plural } from "@/lib/format";
import { articleFor, imageFor, site } from "@/lib/snapshot";
import { currentCards, getDesk } from "@/lib/stories";

export const revalidate = 900;
export const dynamicParams = false;
export const generateStaticParams = () => allSubtopics.map((t) => ({ hub: t.hub.slug, subtopic: t.slug }));
type Params = { params: Promise<{ hub: string; subtopic: string }> };
const find = async (params: Params["params"]) => { const { hub: h, subtopic } = await params; const hub = getHub(h); return { hub, topic: hub?.subtopics.find((t) => t.slug === subtopic) }; };
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { topic } = await find(params);
  return topic ? { title: topic.name, description: topic.intro } : {};
}

export default async function SubtopicPage({ params }: Params) {
  const { hub, topic } = await find(params);
  if (!hub || !topic) notFound();
  const desk = await getDesk();
  const cards = currentCards(desk, (x) => x.subtopics.includes(topic.slug) && x.hubs.includes(hub.slug), 8);
  const [first, ...rest] = [...cards.filter((c) => c.image), ...cards.filter((c) => !c.image)];
  const article = articleFor(topic.wiki);
  const people = profiles.filter((p) => p.tags.includes(topic.slug));
  const history = timelines.filter((t) => t.hub === hub.slug && t.subtopics.includes(topic.slug));
  const past = history.length ? history : timelines.filter((t) => t.subtopics.includes(topic.slug));
  const read = papers.filter((p) => p.tags.includes(topic.slug));
  const slugs = new Set(people.map((p) => p.slug));
  const guides = explainers.filter((x) => past.some((t) => t.slug === x.timeline) || (x.hub === hub.slug && x.profiles.filter((p) => slugs.has(p)).length > 1));
  const image = imageFor(topic.wiki);

  return (
    <div className="wrap">
      <PageHead title={topic.name} intro={topic.intro} crumbs={[["Explore", "/explore"], [hub.short, `/explore/${hub.slug}`]]}
        actions={<FollowButton item={{ kind: "subtopic", id: topic.slug, title: topic.name, href: `/explore/${hub.slug}/${topic.slug}` }} />}
        art={<Picture image={image} alt={image?.caption ?? topic.name} hub={hub.slug} caption priority />} />
      <div className="split">
        <div>
          <Section title="In the news">
            {first ? <div className="stack-lg">{first.image ? <StoryCard card={first} variant="feature" ratio="16 / 9" /> : <StoryCard card={first} variant="text" />}{rest.length > 0 && <StoryList cards={rest} variant={rest.some((c) => c.image) ? "row" : "text"} />}</div> : <Notice title="Nothing recent was found.">Connected sources have listed no report that mentions this topic in the past four weeks. <Link href={`/live?subject=${hub.slug}`}>See all {hub.short} news</Link></Notice>}
          </Section>
          {topic.slug === "elections" && <Section title="Upcoming elections" more={{ href: "/elections", label: "Results and maps" }}><ElectionCalendar limit={10} compact /></Section>}
          {article && <Section title="Background"><WikiText article={article} retrieved={site.retrieved} paragraphs={3} /></Section>}
          {read.length > 0 && <Section title="Key research" more={{ href: "/research/papers", label: "All papers" }}><ul className="list">{read.map((p) => <li key={p.slug}><PaperCard paper={p} /></li>)}</ul></Section>}
          {people.length > 0 && <Section title="People and organizations"><ProfileGrid items={people} cols={2} /><ImageCreditsLink /></Section>}
        </div>
        <aside className="stack-lg">
          {past.length > 0 && <Aside title="History"><LinkList items={past.map(timelineLink)} /></Aside>}
          {guides.length > 0 && <Aside title="Explainers"><LinkList items={guides.map((x) => ({ href: `/research/explainers/${x.slug}`, title: x.title, note: x.question }))} /></Aside>}
          <Aside title={`More in ${hub.short}`}><LinkList items={hub.subtopics.filter((t) => t !== topic).map((t) => ({ href: `/explore/${hub.slug}/${t.slug}`, title: t.name }))} /></Aside>
          <Aside title="Original sources"><LinkList items={hub.references.slice(0, 4).map((r) => ({ href: r.url, title: r.name, note: r.note }))} /></Aside>
          <p className="small muted">{plural(topic.keywords.length, "search term")} match news to this topic, so some items may be loosely related.</p>
        </aside>
      </div>
    </div>
  );
}
