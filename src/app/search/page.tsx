import type { Metadata } from "next";
import Link from "next/link";
import { CountryChart } from "@/components/data-parts";
import { SearchBox } from "@/components/search-box";
import { StudyList } from "@/components/studies";
import { MAIN_SEARCH, RESULT_LABELS, SECTIONS } from "@/content/promise";
import { findStudies } from "@/lib/studies";
import { Aside, Facts, LinkList, Notice, PageHead, Section, StoryList } from "@/components/ui";
import { getIndicator } from "@/content/indicators";
import { getTimeline } from "@/content/timelines";
import { formatDate, listOf, plural } from "@/lib/format";
import { matchText, parseQuery, searchLibrary } from "@/lib/search";
import { countriesRetrieved, getCountry } from "@/lib/snapshot";
import { clusterCard, eventCard, eventText, getDesk } from "@/lib/stories";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const read = async (p: Props["searchParams"]) => { const q = (await p).q; return ((Array.isArray(q) ? q[0] : q) ?? "").slice(0, 160).trim(); };
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = await read(searchParams);
  return { title: q ? `Search: ${q}` : "Search", robots: { index: false } };
}
const idOf = (group: string) => group.toLowerCase().replace(/\s+/g, "-");
const EXAMPLES = ["What is happening in Taiwan?", "History of the Federal Reserve", "How has AI developed since 2010?", "Japan", "Major developments in neuroscience", "European Union"];

export default async function Search({ searchParams }: Props) {
  const q = await read(searchParams);
  if (!q) {
    return (
      <div className="wrap">
        <PageHead title="Search" intro="Stories, countries, research studies, data, history and profiles." />
        <div style={{ maxWidth: 760 }}><SearchBox label={MAIN_SEARCH.label} placeholder={MAIN_SEARCH.placeholder} /></div>
        <div className="section" style={{ paddingTop: "var(--sp-48)" }}><h2 className="column-title">Try one of these</h2><p className="inline-links stacked">{EXAMPLES.map((e) => <Link key={e} href={`/search?q=${encodeURIComponent(e)}`}>{e}</Link>)}</p></div>
      </div>
    );
  }
  const { best, groups, total } = searchLibrary(q, 6);
  const { subject, intent, from } = parseQuery(q);
  const [desk, studiesRes] = await Promise.all([getDesk(), findStudies(subject)]);
  const studies = studiesRes.ok ? studiesRes.data : [];
  const subjectText = best && best.title.toLowerCase().includes(subject.toLowerCase()) ? subject : best?.title ?? subject;
  const hit = (t: string) => Math.max(matchText(t, subject), subjectText !== subject ? matchText(t, subjectText) : 0);
  const news = [...desk.clusters.map((c) => ({ card: clusterCard(c), s: hit(c.articles.map((a) => a.title).join(". ")) })), ...desk.events.map((e) => ({ card: eventCard(e), s: hit(eventText(e)) }))]
    .filter((x) => x.s > 0).sort((a, b) => b.card.date.localeCompare(a.card.date)).slice(0, 6).map((x) => x.card);
  const country = best?.group === "Countries" ? getCountry(best.href.split("/").at(-1)!) : undefined;
  const timeline = best?.group === "Timelines" ? getTimeline(best.href.split("/").at(-1)!) : undefined;
  const newsSection = (
    <Section key="news" id="news" title={RESULT_LABELS.stories} more={country ? { href: `/live?country=${country.iso3}`, label: "All news" } : undefined}>
      {news.length ? <StoryList cards={news} /> : <Notice title="No recent report matches.">Reports from the past four weeks were searched{desk.eventsError ? ", but the news source did not respond" : ""}.</Notice>}
    </Section>
  );
  const studySection = studies.length > 0 && (
    <Section key="studies" id="studies" title={RESULT_LABELS.studies}>
      <StudyList studies={studies} />
      <p className="source">Found through <a href="https://openalex.org/">OpenAlex</a>, {SECTIONS.studiesNote}</p>
    </Section>
  );
  const kinds = groups.map((g) => ({ group: g.group, n: g.docs.filter((d) => d !== best).length })).filter((g) => g.n);
  const library = groups.map((g) => ({ ...g, docs: g.docs.filter((d) => d !== best) })).filter((g) => g.docs.length).map((g) => <Section key={g.group} id={idOf(g.group)} title={g.group}><LinkList items={g.docs.map((d) => ({ href: d.href, title: d.title, note: d.sub }))} /></Section>);
  return (
    <div className="wrap">
      <header className="page-head"><h1>Results for &ldquo;{q}&rdquo;</h1><div style={{ maxWidth: 760, marginTop: "var(--sp-24)" }}><SearchBox key={q} initial={q} label={MAIN_SEARCH.label} placeholder={MAIN_SEARCH.placeholder} /></div><p className="updated" role="status">{plural(news.length, "story", "stories")}{news.length === 6 ? " or more" : ""}, {plural(studies.length, "study", "studies")} and {plural(total, "other result")}</p></header>
      {total === 0 && news.length === 0 && studies.length === 0 ? (
        <Section title="Nothing matched"><p className="measure">Check the spelling or try a broader word. Worldview&rsquo;s library covers five subjects so far, so some topics are not in it yet.</p><p className="inline-links stacked" style={{ marginTop: "var(--sp-16)" }}>{EXAMPLES.map((e) => <Link key={e} href={`/search?q=${encodeURIComponent(e)}`}>{e}</Link>)}</p></Section>
      ) : (
        <>
        {(kinds.length > 1 || news.length > 0 || studies.length > 0) && <nav className="jump" aria-label="Types of result">{news.length > 0 && <a className="chip" href="#news">{RESULT_LABELS.stories} <span className="n">{news.length}</span></a>}{studies.length > 0 && <a className="chip" href="#studies">{RESULT_LABELS.studies} <span className="n">{studies.length}</span></a>}{kinds.map((k) => <a key={k.group} className="chip" href={`#${idOf(k.group)}`}>{k.group} <span className="n">{k.n}</span></a>)}</nav>}
        <div className="split">
          <div>
            {best && (
              <div className="story best">
                <p className="kind">Best match in {best.group.toLowerCase()}</p>
                <h2 className="headline"><Link href={best.href}>{best.title}</Link></h2>
                {best.sub && <p>{best.sub}</p>}
                {country && <><div style={{ margin: "var(--sp-16) 0" }}><Facts rows={[["Capital", listOf(country.capital)], ...country.leaders.slice(0, 2).map((l) => [l.title, l.name] as [string, string]), ["Government", country.government]]} /></div><p className="small muted">As of {formatDate(countriesRetrieved)}</p><p className="inline-links" style={{ marginTop: "var(--sp-8)" }}>{[["Government", "government"], ["Economy", "economy"], ["History", "history"], ["Statistics", "statistics"]].map(([l, id]) => <Link key={id} href={`${best.href}#${id}`}>{l}</Link>)}</p></>}
                {timeline && <ol className="agenda" style={{ marginTop: "var(--sp-24)" }}>{timeline.events.filter((e) => (from ? Number(e.date.slice(0, 4)) >= from : e.turning)).slice(0, 8).map((e) => <li key={e.slug}><span className="d">{e.date.slice(0, 4)}</span><Link href={`/history/${timeline.slug}/${e.slug}`}>{e.title}</Link></li>)}</ol>}
              </div>
            )}
            {intent === "history" || intent === "data" ? [...library, newsSection, studySection] : [newsSection, studySection, ...library]}
          </div>
          <aside className="stack-lg">
            {country && <CountryChart indicator={getIndicator("gdp")!} isos={[country.iso3]} title={`GDP of ${country.name}`} />}
            <Aside title="What was searched"><p className="small muted">Stories from the past four weeks, research studies from OpenAlex, and Worldview&rsquo;s own library of countries, profiles, timelines, papers and data.</p></Aside>
          </aside>
        </div>
        </>
      )}
    </div>
  );
}
