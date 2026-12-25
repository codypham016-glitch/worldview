import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ModelTable } from "@/components/data-parts";
import { FollowButton, SaveButton } from "@/components/keep-buttons";
import { Picture } from "@/components/media";
import { Aside, Facts, isLogo, LinkList, Notice, PageHead, ProfileGrid, Section, StoryList, timelineLink, WikiText } from "@/components/ui";
import { explainers } from "@/content/explainers";
import { getHub } from "@/content/hubs";
import { models, papers } from "@/content/library";
import { groups, MEMBERSHIPS_CHECKED } from "@/content/memberships";
import { profileChecks } from "@/content/profile-checks";
import { getProfile, profiles, profileTypeLabel, type Profile } from "@/content/profiles";
import { allEvents, timelines } from "@/content/timelines";
import { countriesIn } from "@/lib/classify";
import { formatDate, plural } from "@/lib/format";
import { matchText } from "@/lib/search";
import { articleFor, countryName, factsFor, getCountry, imageFor, revisionUrl, site } from "@/lib/snapshot";
import { clusterCard, clustersNaming, eventCard, eventText, getDesk } from "@/lib/stories";
import { Moment } from "@/components/time";

export const revalidate = 900;
export const dynamicParams = false;
export const generateStaticParams = () => profiles.map((p) => ({ slug: p.slug }));
type Params = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = getProfile((await params).slug);
  return p ? { title: p.name, description: p.why } : {};
}

/** Closest profiles: same industry first, then shared topics. */
function connections(p: Profile) {
  const together = new Set(timelines.flatMap((t) => (t.profiles.includes(p.slug) ? t.profiles : [])).concat(allEvents.flatMap((e) => (e.people?.includes(p.slug) ? e.people : []))));
  return profiles.filter((x) => x !== p).map((x) => ({ x, s: x.tags.filter((t) => p.tags.includes(t)).length + (p.industry && x.industry === p.industry ? 3 : 0) + (together.has(x.slug) ? 2 : 0) + (x.type === p.type ? 0.5 : 0) }))
    .filter((r) => r.s >= 1.5).sort((a, b) => b.s - a.s).slice(0, 6).map((r) => r.x);
}

export default async function ProfilePage({ params }: Params) {
  const p = getProfile((await params).slug);
  if (!p) notFound();
  const desk = await getDesk();
  const check = profileChecks[p.slug];
  const article = articleFor(p.wiki);
  const image = imageFor(p.wiki);
  const facts = factsFor(p.slug);
  const entries = desk.events.filter((e) => e.articles.includes(article?.title ?? p.wiki) || e.articles.includes(p.wiki) || matchText(eventText(e), p.name) > 0);
  const news = [...clustersNaming(desk.clusters, p).slice(0, 6).map((c) => clusterCard(c)), ...entries.slice(0, 6).map(eventCard)].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const milestones = allEvents.filter((e) => e.people?.includes(p.slug)).sort((a, b) => a.date.localeCompare(b.date));
  const history = timelines.filter((t) => t.profiles.includes(p.slug));
  const guides = explainers.filter((x) => x.profiles.includes(p.slug));
  const mine = models.filter((m) => m.profile === p.slug);
  const surname = p.name.split(" ").at(-1)!;
  const read = p.type === "person" ? papers.filter((x) => new RegExp(`\\b${surname}\\b`).test(x.authors)) : [];
  const group = groups.find((g) => g.profile === p.slug);
  const places = countriesIn(facts.filter(([k]) => /headquarters|birthplace|office/i.test(k)).map(([, v]) => v).join(". ")).slice(0, 3).flatMap((iso) => getCountry(iso) ?? []);
  const person = p.type === "person", emblem = isLogo(p.type, image);
  return (
    <div className={`wrap${person ? " portrait" : ""}`}>
      <PageHead title={p.name} intro={p.why} crumbs={[["People and organizations", "/profiles"]]}
        actions={<><FollowButton item={{ kind: "profile", id: p.slug, title: p.name, href: `/profiles/${p.slug}` }} /><SaveButton item={{ key: `profile:${p.slug}`, href: `/profiles/${p.slug}`, title: p.name, type: profileTypeLabel[p.type] }} /></>}
        art={<Picture image={image} alt={person ? `Portrait of ${p.name}` : image?.caption ?? p.name} hub={p.hubs[0]} caption priority contain={emblem} />}
        updated={<>{profileTypeLabel[p.type]}. Facts as of {formatDate(site.retrieved)}. {check ? <>Summary compared by AI with <a href={check.source.url}>{check.source.title}</a> on {formatDate(check.on)}.{check.open && ` Not settled by it: ${check.open}.`}</> : "Summary not yet compared with an original source."}</>} />
      <div className="split">
        <div>
          <Section title="Background">{article ? <WikiText article={article} retrieved={site.retrieved} paragraphs={4} /> : <p>No background text is stored yet.</p>}</Section>
          {p.historical ? null : <Section title="In the news">{news.length ? <StoryList cards={news} /> : <Notice title={`No recent report mentions ${p.name}.`}>{desk.eventsError ? `Publishers' current headlines were searched. The Current Events portal did not respond: ${desk.eventsError}.` : <>Publishers&rsquo; current headlines and cited entries from the past four weeks were searched{desk.eventsAt && <>, last checked <Moment iso={desk.eventsAt} /></>}.</>}</Notice>}</Section>}
          {milestones.length > 0 && <Section title="Important milestones"><ol className="years">{milestones.map((e) => <li key={`${e.timeline.slug}/${e.slug}`}><span className="when">{e.date.slice(0, 4)}</span><div><h3><Link href={`/history/${e.timeline.slug}/${e.slug}`}>{e.title}</Link></h3><p>{e.summary}</p></div></li>)}</ol></Section>}
          {mine.length > 0 && <Section title="AI models" more={{ href: "/research/models", label: "Full directory" }}><ModelTable models={mine} /></Section>}
          {group && <Section reference title="Members" intro={`${plural(group.members.length, "country", "countries")}, checked ${formatDate(MEMBERSHIPS_CHECKED)}.`}><p className="inline-links">{group.members.filter((iso) => getCountry(iso)).map((iso) => <Link key={iso} href={`/country/${iso.toLowerCase()}`}>{countryName(iso)}</Link>)}</p>{group.note && <p className="small muted" style={{ marginTop: "var(--sp-12)" }}>{group.note}</p>}</Section>}
          <Section reference title="Connected profiles"><ProfileGrid items={connections(p)} cols={2} /></Section>
        </div>
        <aside className="stack-lg">
          {facts.length > 0 && <Aside title="Key facts"><Facts rows={facts} />{article && <p className="small muted" style={{ marginTop: "var(--sp-12)" }}>From <a href={revisionUrl(article)}>Wikipedia</a>, revision read {formatDate(site.retrieved)}.</p>}</Aside>}
          <Aside title="Original sources"><LinkList items={[...(p.official ? [{ href: p.official, title: "Official site", note: new URL(p.official).hostname.replace(/^www\./, "") }] : []), ...read.map((x) => ({ href: x.url, title: x.title, note: `${x.venue}, ${x.year}` })), ...(article ? [{ href: revisionUrl(article), title: `Wikipedia: ${article.title}`, note: "Reference work with its own citations" }] : [])]} /></Aside>
          {history.length > 0 && <Aside title="History"><LinkList items={history.map(timelineLink)} /></Aside>}
          {guides.length > 0 && <Aside title="Explainers"><LinkList items={guides.map((x) => ({ href: `/research/explainers/${x.slug}`, title: x.title, note: x.question }))} /></Aside>}
          <Aside title="Subjects and places"><LinkList items={[...p.hubs.map((h) => ({ href: `/explore/${h}`, title: getHub(h)!.name })), ...places.map((c) => ({ href: `/country/${c.iso3.toLowerCase()}`, title: c.name }))]} /></Aside>
        </aside>
      </div>
    </div>
  );
}
