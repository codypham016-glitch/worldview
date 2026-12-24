import "server-only";
import { explainers, type Explainer } from "@/content/explainers";
import { getHub } from "@/content/hubs";
import { profiles, type Profile } from "@/content/profiles";
import { timelines } from "@/content/timelines";
import type { HubSlug, Timeline } from "@/content/types";
import type { CardData } from "./card";
import { classify, countriesIn, hubScores, hubsForCategory } from "./classify";
import { clusterArticles, prominence, rankClusters, type StoryCluster } from "./cluster";
import { developingStories, leadingStories, type CurrentEvent, type DevelopingStory } from "./current-events";
import { getNews } from "./public-data";
import { shared } from "./shared";
import { imageFor, type ImageInfo } from "./snapshot";
import { cleanIntro, excerpt, fitsNews, phraseRegex, tokens } from "./text";
import { getArticles, getRecentEvents, type LiveArticle } from "./wikipedia";

/* ---------- Places and subjects ---------- */

export const eventText = (e: CurrentEvent) => `${e.topics.map((t) => t.label).join(". ")}. ${e.text}`;
export const eventCountries = (e: CurrentEvent) => countriesIn(eventText(e));

/** Countries of a story, led by the one that most of its entries name. */
export function storyCountries(events: CurrentEvent[]): string[] {
  const counts = new Map<string, number>();
  for (const e of events) for (const iso of eventCountries(e)) counts.set(iso, (counts.get(iso) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([iso]) => iso);
}

/** Portal sections decide the subject where they can. Keywords add the finer subtopics. */
export function eventClass(e: CurrentEvent) {
  const known = hubsForCategory(e.category);
  const text = eventText(e);
  if (/^(Sports?|Arts and culture)$/i.test(e.category)) return { hubs: [] as HubSlug[], subtopics: [] as string[] };
  if (/^Science/i.test(e.category)) {
    // One portal section covers both hubs, so the words decide between them.
    const score = hubScores(text);
    const of = (h: HubSlug) => score.get(h) ?? 0;
    return classify(text, [of("technology") > of("science") ? "technology" : of("science") === 0 && of("business") > 0 ? "business" : "science"]);
  }
  return classify(text, known);
}

/* ---------- Cards ---------- */

export const eventHref = (e: CurrentEvent) => `/event/${e.date}/${e.id}`;

/** Uses the first sentence as the headline when it is short enough to read as one. Nothing is said twice. */
export function splitHeadline(text: string): { title: string; summary: string } {
  const first = text.match(/^.{25,170}?[.!?]["”]?(?=\s+[A-Z“"])/)?.[0];
  if (first && first.length <= 165 && !/\b(U\.S|Mr|Mrs|Dr|St|Gen|Sen|Rep|Gov|No|vs)\.$/.test(first)) return { title: first.replace(/\.$/, ""), summary: text.slice(first.length).trim() };
  return { title: excerpt(text, 260).replace(/\.$/, ""), summary: "" };
}

/** An entry that opens with a short sentence supplies its own headline. A longer one is titled with the story it belongs to. */
function entryHeadline(text: string, topic?: string): Pick<CardData, "title" | "summary" | "topic"> {
  const own = splitHeadline(text);
  if (!topic) return own;
  return own.title.length <= 150 && !own.title.endsWith("…") ? { ...own, topic } : { title: topic, summary: text };
}
const plainTitle = (article: string) => article.replace(/ \([^)]*\)$/, "");

export function eventCard(e: CurrentEvent): CardData {
  const topic = topicArticle(e);
  return {
    key: `event:${e.date}:${e.id}`, href: eventHref(e), ...entryHeadline(e.text, topic && plainTitle(topic)),
    hubs: eventClass(e).hubs, category: e.category, countries: eventCountries(e), publisher: e.sources[0]!.publisher, viaWikipedia: true, reports: e.sources.length, date: e.date,
  };
}

/** Subjects that at least half of a group's reports share, so one publisher's label cannot decide for all. */
export const clusterHubs = (c: StoryCluster): HubSlug[] => {
  const counts = new Map<HubSlug, number>();
  for (const a of c.articles) for (const h of a.hubs) counts.set(h, (counts.get(h) ?? 0) + 1);
  return [...counts.entries()].filter(([, n]) => n * 2 >= c.articles.length).sort((a, b) => b[1] - a[1]).map(([h]) => h);
};

export function clusterCard(c: StoryCluster): CardData {
  const countries = [...new Set(c.articles.flatMap((a) => a.countries))];
  return {
    key: `story:${c.id}`, href: `/story/${c.id}`, title: c.lead.title, summary: c.lead.summary, hubs: clusterHubs(c).slice(0, 2), countries,
    publisher: c.lead.publisher, reports: c.articles.length, date: c.lead.published, updated: c.latest > c.lead.published ? c.latest : c.lead.updated,
    kind: c.lead.category === "Original reporting" ? undefined : c.lead.category, image: c.articles.find((a) => a.photo)?.photo,
  };
}

export function developingCard(s: DevelopingStory): CardData {
  const latest = s.events[0]!;
  return {
    key: `developing:${s.slug}`, href: `/developing/${s.slug}`, ...entryHeadline(latest.text, s.label), hubs: eventClass(latest).hubs, category: s.category,
    countries: storyCountries(s.events).slice(0, 4), publisher: latest.sources[0]!.publisher, viaWikipedia: true, reports: s.reports, date: latest.date,
    entries: s.events.length, first: s.first,
  };
}

const words = new WeakMap<StoryCluster, { title: string[]; more: string[] }>();
const wordsOf = (c: StoryCluster) => { let w = words.get(c); if (!w) { w = { title: [...new Set(tokens(c.lead.title))], more: tokens(c.lead.summary) }; words.set(c, w); } return w; };
interface Entry { words: Set<string>; places: string[]; date: string }
const entryOf = (e: CurrentEvent): Entry => ({ words: new Set(tokens(eventText(e))), places: eventCountries(e), date: e.date });

/**
 * How well a publisher's report matches one cited entry, or 0. It must name the same country, come from the same days and
 * share most of its distinctive words with that one entry, so that a headline is never attached to a different event.
 */
function matches(c: StoryCluster, e: Entry): number {
  if (c.lead.category !== "Original reporting" || Math.abs(Date.parse(c.latest.slice(0, 10)) - Date.parse(e.date)) > 2 * 86_400_000) return 0;
  if (!c.lead.countries.some((iso) => e.places.includes(iso))) return 0;
  const { title, more } = wordsOf(c);
  const inTitle = title.filter((w) => e.words.has(w)).length;
  const inSummary = new Set(more.filter((w) => e.words.has(w))).size;
  return inTitle < 3 || inTitle / title.length < 0.4 || inTitle + inSummary < 6 ? 0 : inTitle / title.length + inSummary / 10 + c.publishers.length / 10;
}

/** Publishers' own reports on any entry of a story, newest first. */
export function reportsOn(clusters: StoryCluster[], events: CurrentEvent[]): StoryCluster[] {
  const entries = events.map(entryOf);
  return clusters.filter((c) => entries.some((e) => matches(c, e) > 0)).sort((a, b) => b.latest.localeCompare(a.latest));
}

/** The best publisher's report on the newest entry of a story. */
export function reportOn(clusters: StoryCluster[], s: DevelopingStory): StoryCluster | undefined {
  const entries = s.events.filter((e) => e.date >= s.latest).map(entryOf);
  let best: { c: StoryCluster; score: number } | undefined;
  for (const c of clusters) for (const e of entries) { const score = matches(c, e); if (score > (best?.score ?? 0)) best = { c, score }; }
  return best?.c;
}

/** Cited entries that a connected publisher has also reported. Lists show the publisher's report instead. */
function reportedEntries(events: CurrentEvent[], clusters: StoryCluster[]): Set<string> {
  const oldest = clusters.map((c) => c.latest).sort()[0]?.slice(0, 10) ?? "9999";
  return new Set(events.filter((e) => e.date >= oldest).filter((e) => { const entry = entryOf(e); return clusters.some((c) => matches(c, entry) > 0); }).map((e) => e.id));
}

/* ---------- File photographs for grouped reports ---------- */

/** An article's lead picture, unless it is too old to stand beside news. */
export const newsImage = (i?: ImageInfo) => (i && fitsNews(i) ? i : undefined);
const usable = (i?: ImageInfo) => Boolean(i && !/\.(svg|gif)|logo|seal|flag|emblem|coat_of_arms|signature|map/i.test(i.src) && i.width / i.height > 0.55);

/** Proper names in a headline written in sentence case. Headlines In Title Case give no clue and return nothing. */
export function namesIn(headline: string): string[] {
  const words = headline.split(/\s+/);
  if (words.length > 4 && words.filter((w) => /^\p{Lu}/u.test(w)).length / words.length > 0.6) return [];
  const runs = headline.match(/\p{Lu}[\p{L}'’.-]*(?:\s+(?:(?:of|the|de|da|al|bin|van|von)\s+)?\p{Lu}[\p{L}'’.-]*)+/gu) ?? [];
  const clean = (n: string) => n.replace(/['’]s?$/, "").replace(/[.,]$/, "");
  return [...new Set(runs.flatMap((r) => { const rest = r.split(/\s+/).slice(1).join(" "); return [clean(r), ...(/\s/.test(rest) ? [clean(rest)] : [])]; }))];
}

/** A page is about the person or place in the report only if its introduction shares the report's own terms, not just the name. */
const sameSubject = (name: string, about: string, report: string) => {
  const own = new Set(tokens(name)), words = new Set(tokens(about));
  return new Set(tokens(report).filter((w) => w.length > 3 && !own.has(w) && words.has(w))).size >= 2;
};

/** Cards for grouped reports, each with a licensed file photograph of someone or something its headline names, when one exists. */
export async function clusterCards(clusters: StoryCluster[], developing: DevelopingStory[] = []): Promise<CardData[]> {
  const rows = clusters.map((c) => {
    const text = c.articles.map((a) => `${a.title} ${a.summary}`).join(" ");
    const profile = profilesFor(c.lead.title).find((p) => usable(imageFor(p.wiki)));
    const story = developing.find((s) => reportOn([c], s));
    return { c, text, profile, story, names: profile ? [] : namesIn(c.lead.title) };
  });
  const titles = [...new Set(rows.flatMap((r) => [...(r.story ? [r.story.article] : []), ...r.names]))].slice(0, 20).sort();
  const live = titles.length ? await getArticles(titles.join("|")) : new Map<string, LiveArticle>();
  return rows.map(({ c, text, profile, story, names }) => {
    const card = clusterCard(c);
    if (card.image) return card;
    const event = story && live.get(story.article);
    if (event?.image && usable(event.image) && fitsNews(event.image)) return { ...card, image: event.image };
    if (profile) return { ...card, image: imageFor(profile.wiki), pictured: profile.name };
    const found = names.map((n) => ({ n, a: live.get(n) })).find(({ n, a }) => a && usable(a.image) && sameSubject(n, `${a.description ?? ""} ${a.intro}`, text))?.a;
    return found ? { ...card, image: found.image, pictured: found.title.replace(/ \([^)]*\)$/, "") } : card;
  });
}

/** Adds the licensed lead image of each story's own Wikipedia article, unless it is too old to stand beside news. */
export async function withImages(cards: { card: CardData; article?: string }[]): Promise<CardData[]> {
  const titles = [...new Set(cards.flatMap((c) => (c.article ? [c.article] : [])))].sort();
  const articles = titles.length ? await getArticles(titles.slice(0, 20).join("|")) : new Map();
  return cards.map(({ card, article }) => { const image: ImageInfo | undefined = article ? articles.get(article)?.image : undefined; return { ...card, image: newsImage(image) }; });
}
export const topicArticle = (e: CurrentEvent) => [...e.topics].reverse().find((t) => t.article)?.article;

/* ---------- The news desk: everything current, assembled at most once a minute ---------- */

export const getDesk = shared(60, async () => {
  const [events, news] = await Promise.all([getRecentEvents(), getNews()]);
  const list = events.ok ? events.data : [];
  const today = new Date().toISOString().slice(0, 10);
  const developing = developingStories(list);
  const clusters = rankClusters(clusterArticles(news.articles));
  return {
    events: list, eventsAt: events.ok ? events.fetchedAt : undefined, eventsError: events.ok ? undefined : events.reason,
    /** Set when some of the four weeks could not be read, so lists built from them may have gaps. */
    eventsIncomplete: events.ok ? events.incomplete : undefined,
    /** Entries that a connected publisher has reported too. */
    reported: reportedEntries(list, clusters),
    news, clusters, developing, leading: leadingStories(developing, today, 9), today,
    latestDay: list[0]?.date,
  };
});
export type Desk = Awaited<ReturnType<typeof getDesk>>;

/** Countries named in the past seven days, counting each story once: publishers' reports first, then cited entries that no connected publisher has reported. */
export function countriesInNews(desk: Pick<Desk, "clusters" | "events" | "today" | "reported">) {
  const from = new Date(Date.parse(desk.today) - 6 * 86_400_000).toISOString().slice(0, 10);
  const counts = new Map<string, number>();
  const add = (list: Iterable<string>) => { for (const iso of new Set(list)) counts.set(iso, (counts.get(iso) ?? 0) + 1); };
  for (const c of desk.clusters) if (c.latest >= from) add(c.articles.flatMap((a) => a.countries));
  for (const e of desk.events) if (e.date >= from && !desk.reported.has(e.id)) add(eventCountries(e));
  return [...counts.entries()].map(([iso3, count]) => ({ iso3, count })).sort((a, b) => b.count - a.count || a.iso3.localeCompare(b.iso3));
}

/**
 * Order for a subject's own page. A publisher's business feed also carries local items, so reports that
 * mention the subject's topics come before reports that are only filed under it.
 */
function byTopic(clusters: StoryCluster[], hub: HubSlug): StoryCluster[] {
  const topics = new Set(getHub(hub)!.subtopics.map((t) => t.slug));
  const now = Date.now();
  const score = (c: StoryCluster) => prominence(c, now) * (0.15 + Math.min(3, new Set(c.articles.flatMap((a) => a.subtopics).filter((t) => topics.has(t))).size)) * (c.lead.category === "Official statement" ? 0.7 : 1);
  return clusters.map((c) => ({ c, s: score(c) })).sort((a, b) => b.s - a.s).map((x) => x.c);
}

/** Current cards for a hub, a country or a subtopic: grouped reports first, then cited entries. */
export function currentCards(desk: Desk, match: (x: { hubs: HubSlug[]; countries: string[]; subtopics: string[]; category?: string }) => boolean, limit: number, skip: Set<string> = new Set(), subject?: HubSlug): CardData[] {
  const out: CardData[] = [];
  const addReports = (clusters: StoryCluster[]) => {
    for (const c of clusters) {
      if (out.length >= limit) break;
      if (skip.has(c.id) || !match({ hubs: clusterHubs(c), countries: c.lead.countries, subtopics: c.lead.subtopics })) continue;
      out.push(clusterCard(c));
      skip.add(c.id);
    }
  };
  // On a subject's page, reports that mention its topics come first and cited entries second. Reports that only share
  // a publisher's section, such as a local item in a health feed, fill what is left.
  const topics = new Set(subject ? getHub(subject)!.subtopics.map((t) => t.slug) : []);
  const onTopic = (c: StoryCluster) => !subject || c.articles.some((a) => a.subtopics.some((t) => topics.has(t)));
  const ordered = subject ? byTopic(desk.clusters, subject) : desk.clusters;
  addReports(ordered.filter(onTopic));
  for (const e of desk.events) {
    if (out.length >= limit) break;
    if (skip.has(e.id) || desk.reported.has(e.id)) continue;
    const topic = topicArticle(e) ?? e.id;
    if (skip.has(topic) || !match({ ...eventClass(e), countries: eventCountries(e), category: e.category })) continue;
    out.push(eventCard(e));
    skip.add(e.id).add(topic);
  }
  addReports(ordered.filter((c) => !onTopic(c)));
  return out;
}

/** Adds pictures to mixed cards: a file photograph for grouped reports, the story's own image for cited entries. */
export async function pictured(desk: Desk, cards: CardData[]): Promise<CardData[]> {
  const clusters = cards.flatMap((c) => desk.clusters.find((x) => c.key === `story:${x.id}`) ?? []);
  const entries = cards.flatMap((card) => { const e = desk.events.find((x) => card.key === `event:${x.date}:${x.id}`); return e ? [{ card, article: topicArticle(e) ?? e.articles[0] }] : []; });
  const done = new Map([...(await clusterCards(clusters, desk.developing)), ...(await withImages(entries))].map((c) => [c.key, c]));
  return cards.map((c) => done.get(c.key) ?? c);
}

/* ---------- Connections ---------- */

const byWiki = new Map(profiles.map((p) => [p.wiki, p]));
/** Single surnames and short names match too much ordinary text. */
const matchable = profiles.filter((p) => !p.historical && (p.name.includes(" ") || p.name.length > 5 || /^[A-Z]{3,}$/.test(p.name))).map((p) => ({ p, re: phraseRegex([p.name, p.wiki.replace(/ \([^)]*\)$/, "")], "") }));

/** Grouped reports that name a profile. A name that is also an ordinary word, such as Apple, counts only within its own subjects. */
export function clustersNaming(clusters: StoryCluster[], p: Profile): StoryCluster[] {
  const re = phraseRegex([p.name, plainTitle(p.wiki)], ""), distinct = matchable.some((m) => m.p === p);
  return clusters.filter((c) => c.articles.some((a) => re.test(`${a.title}. ${a.summary}`) && (distinct || a.hubs.some((h) => p.hubs.includes(h)))));
}

export function profilesFor(text: string, articles: string[] = []): Profile[] {
  const found = new Map<string, Profile>();
  for (const a of articles) { const p = byWiki.get(a); if (p) found.set(p.slug, p); }
  for (const { p, re } of matchable) if (re.test(text)) found.set(p.slug, p);
  return [...found.values()];
}

/** Drops the parts that only say who is speaking, as in "according to the United Nations" or "UN warns that". */
export const withoutSources = (text: string) => text
  .replace(/\b(according to|citing)\s+(the\s+)?[^,.;:]+/gi, "")
  .replace(/(^|[.;:]\s+)(the\s+)?[A-Z][\w’'&-]*(\s+[\w’'&-]+){0,4}?\s+(says?|said|warns?|warned|reports?|reported|estimates?|estimated)\b/g, "$1");

/** History worth reading alongside a story, chosen by the terms, people and institutions it is about. */
export function timelinesFor(text: string): Timeline[] {
  const about = withoutSources(text);
  const slugs = new Set(profilesFor(about).map((p) => p.slug));
  return timelines
    .map((t) => {
      const named = phraseRegex([t.title, t.wiki]).test(about) ? 3 : 0;
      return { t, score: named + t.profiles.filter((p) => slugs.has(p)).length };
    })
    .filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map((x) => x.t);
}
export const explainersFor = (hubs: HubSlug[], related: Profile[]): Explainer[] => {
  const slugs = new Set(related.map((p) => p.slug));
  return explainers.filter((x) => x.profiles.some((p) => slugs.has(p)) || (x.timeline && hubs.includes(x.hub) && related.some((p) => p.tags.length && x.profiles.includes(p.slug)))).slice(0, 2);
};

export function relatedDeveloping(desk: Desk, articles: string[], except?: string): DevelopingStory[] {
  const mine = new Set(articles);
  return desk.developing
    .filter((s) => s.article !== except)
    .map((s) => ({ s, shared: new Set([s.article, ...s.parents, ...s.events.flatMap((e) => e.articles)].filter((a) => mine.has(a))).size + (mine.has(s.article) ? 3 : 0) }))
    .filter((x) => x.shared > 0).sort((a, b) => b.shared - a.shared || b.s.latest.localeCompare(a.s.latest)).slice(0, 5).map((x) => x.s);
}

/**
 * The timeline a story continues. Only the headline counts, because the text of a story names many things it is not
 * about, and showing the wrong history would mislead.
 */
export function historyOf(title: string, hubs: HubSlug[], subtopics: string[]): Timeline | undefined {
  const t = timelinesFor(title)[0];
  return t && hubs.includes(t.hub) && subtopics.includes(t.subtopics[0]!) ? t : undefined;
}

export interface StoryContext { title: string; text: string; href: string; label: string; source?: { name: string; url: string } }
const sentences = (text: string, max: number) => {
  let out = "";
  for (const s of text.split(/(?<=[.!?])\s+(?=[A-Z“"])/)) { if (out && out.length + s.length > max) break; out += `${out ? " " : ""}${s}`; }
  return out;
};
/**
 * A short account of why a report matters, taken from something already written and sourced: the site's own timeline or
 * profile, or the opening of the Wikipedia article on the longer story. Returns nothing when none of them fits.
 */
export async function contextFor(desk: Desk, c: StoryCluster): Promise<StoryContext | undefined> {
  const t = historyOf(c.lead.title, clusterHubs(c), c.lead.subtopics);
  if (t) return { title: "Why it matters", text: t.summary, href: `/history/${t.slug}`, label: `Timeline: ${t.title}` };
  const s = desk.developing.find((x) => reportOn([c], x));
  if (s) {
    const article = (await getArticles(s.article)).get(s.article);
    const about = article && sentences(cleanIntro(article.intro).split(/\n+/)[0]!, 300);
    if (about && about.length <= 420) return { title: "The wider story", text: about, href: `/developing/${encodeURIComponent(s.slug)}`, label: `${s.events.length} updates: ${s.label}`, source: { name: "Wikipedia", url: article.url } };
  }
  const p = profilesFor(c.lead.title)[0];
  if (p) return { title: `Why ${p.name} matters`, text: p.why, href: `/profiles/${p.slug}`, label: `Profile: ${p.name}` };
  // Otherwise, what the first person, place or thing named in the headline is.
  const names = namesIn(c.lead.title).slice(0, 4).sort();
  if (!names.length) return undefined;
  const found = await getArticles(names.join("|"));
  const report = c.articles.map((a) => `${a.title} ${a.summary}`).join(" ");
  const about = names.map((n) => ({ n, a: found.get(n) })).find(({ n, a }) => a && sameSubject(n, `${a.description ?? ""} ${a.intro}`, report))?.a;
  const text = about && sentences(cleanIntro(about.intro).split(/\n+/)[0]!, 340);
  return text && text.length <= 420 ? { title: `Background: ${about!.title}`, text, href: `/search?q=${encodeURIComponent(about!.title)}`, label: `More on Worldview about ${about!.title}`, source: { name: "Wikipedia", url: about!.url } } : undefined;
}

/** Whether a grouped report opens something new or adds to a story that is already being followed. */
export const continues = (desk: Desk, c: StoryCluster): DevelopingStory | undefined => {
  const running = desk.developing.filter((s) => s.days > 1 && reportOn([c], s));
  return running.find((s) => !s.broad) ?? running[0];
};

/** The official US series a headline is about, so that a report on inflation carries the inflation figures. */
export function seriesInNews(c: StoryCluster): string | undefined {
  const t = c.lead.title;
  if (!c.lead.countries.includes("USA") && !/\b(the Fed|Federal Reserve)\b/.test(t)) return undefined;
  return /\binflation|consumer prices?\b/i.test(t) ? "us-inflation" : /\b(interest rates?|rate (cut|hike)|the Fed\b|Federal Reserve)/i.test(t) ? "us-interest-rate" : /\b(unemployment|jobless|jobs report)\b/i.test(t) ? "us-unemployment"
    : /\btrade (deficit|gap|balance)\b/i.test(t) ? "us-trade-balance" : /\b(housing starts|homebuild\w+)\b/i.test(t) ? "us-housing" : /\b(national|federal) debt\b/i.test(t) ? "us-debt" : undefined;
}

/** A current report that belongs to a timeline. */
export function currentFor(desk: Desk, t: Timeline): { href: string; title: string } | undefined {
  const fits = (title: string, hubs: HubSlug[], subtopics: string[]) => historyOf(title, hubs, subtopics) === t;
  const c = desk.clusters.slice(0, 80).find((x) => x.lead.category === "Original reporting" && fits(x.lead.title, clusterHubs(x), x.lead.subtopics));
  if (c) return { href: `/story/${c.id}`, title: c.lead.title };
  const s = desk.leading.find((x) => { const { hubs, subtopics } = eventClass(x.events[0]!); return fits(x.label, hubs, subtopics); });
  return s && { href: `/developing/${encodeURIComponent(s.slug)}`, title: s.label };
}

/** Words that signal a claim is attributed or contested rather than established. */
export const CONTESTED = /\b(accus\w+|alleg\w+|claim(?:s|ed)?|den(?:y|ies|ied)|disput\w+|reportedly|unconfirmed|suspected|purported\w*|unclear|unverified|conflicting)\b/i;
/** Words that signal the entry repeats one side's account, however many publishers carry it. */
export const ATTRIBUTED = /\b(says?|said|states? that|stated|according to|attributed to|describe[sd]?|reports? that|insists?|warns? that|blames?|calls? it)\b/i;

