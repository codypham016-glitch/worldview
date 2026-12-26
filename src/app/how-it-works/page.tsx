import type { Metadata } from "next";
import Link from "next/link";
import { Moment } from "@/components/time";
import { LinkList, OnPage, PageHead, Section } from "@/components/ui";
import { checks } from "@/content/checks";
import { allEvents } from "@/content/timelines";
import { formatDate } from "@/lib/format";
import { getNews } from "@/lib/public-data";
import { countriesRetrieved } from "@/lib/snapshot";

export const metadata: Metadata = { title: "How it works", description: "How Worldview finds and groups stories, compares coverage, chooses pictures, and records corrections." };
export const revalidate = 900;

/** The method, told once. Other pages carry short labels and leave the explaining to this one. */
export default async function HowItWorks() {
  const news = await getNews();
  return (
    <div className="wrap">
      <PageHead title="How it works" intro="Worldview does not claim to be neutral or always right. It can show you where each claim comes from and how it was put together." />
      <OnPage items={[["stories", "Stories"], ["compare", "Comparison"], ["pictures", "Pictures"], ["history", "History and data"], ["countries", "Countries"], ["corrections", "Corrections"], ["privacy", "Saved pages"]]} />
      <div className="prose">
        <h2 id="stories">How stories are found and grouped</h2>
        <p>News comes first from the feeds of the publishers <Link href="/sources#feeds">listed under Sources</Link>, in their own words and linked to their own pages. They are chosen for offering a public feed, reporting under their own name, and widening the range of countries covered. Ownership is stated beside each, and Worldview gives no bias ratings.</p>
        <p>Wikipedia&rsquo;s Current Events portal, where volunteers list notable events and cite a published report for each, is used to find events and to link them into longer stories. Its entries are marked &ldquo;Wikipedia, citing&rdquo; and the name of the report&rsquo;s publisher. In lists, an entry gives way to a connected publisher&rsquo;s report on the same event when one is found. Entries without a citation are never shown.</p>
        <p>Nothing on the site is a finding of its own. It shows what publishers report, and does not check it.</p>
        <p>Entries filed under the same topic become one developing story. Its page shows every entry in date order with the publishers behind it. The homepage favors stories with more reports and more publishers, and drops any story with no new entry for five days. If only part of the four weeks could be read, the live page says so. Stories are ordered by the number of publishers and reports, never by an editor or a payment.</p>
        <p>A topic that gathers several narrower stories, such as a regional crisis, is listed as a wider situation and never leads the site. Its page points to the separate stories inside it. The live feed marks a report “New event” when more than one publisher first reported it within the last 24 hours, and “Developing” when it adds to a story already being followed.</p>
        <p>Headlines from publishers&rsquo; own feeds are grouped when they share enough unusual words and appeared within a few days of each other. Reports that name different countries need a closer match, and digests that cover several events are never grouped. This is automatic, so two reports on one event can be missed and unrelated ones occasionally joined.</p>
        <h3>Summaries</h3>
        <p>Worldview does not write or generate news summaries. What a story page says happened is the publisher&rsquo;s own short feed text, with its name beside it. When a feed gives no summary, the page says so.</p>
        <h3>Where reports differ</h3>
        <p>When publishers give different numbers of people killed or injured, the story page lists every figure with its publisher and time, and does not say which is right. When a newer report changes the count of the dead, the headline with the newest figure is shown and the earlier figure is named beside it. Stories without such a difference carry no note.</p>
        <h3>Subjects and countries</h3>
        <p>Reports are matched to subjects and countries by the words they contain. A mistake here puts a report in the wrong place but never changes its text or source.</p>
        <h3>Opinion</h3>
        <p>Commentary is kept apart from reporting on story pages, and is never counted as a report.</p>
        <h2 id="compare">How coverage is compared</h2>
        <p>The comparison reads only the headline and short summary in each publisher&rsquo;s feed. Fixed rules on wording label what a headline puts first, such as a death toll, an accusation or a question. The label appears only when headlines differ, and it can be wrong. When publishers give different numbers of people killed or injured, each number is shown with its publisher and time. Worldview does not say which is right.</p>
        <p>If each higher number comes from a later report, the page says so, because the count may simply have risen. If not, time alone does not explain the difference.</p>
        <p>Reports that credit the same news agency, or whose text is nearly identical, count as one report and not as separate confirmation. An agency story that a publisher does not credit in its feed can still be missed. &ldquo;2 independent sources&rdquo; means that no two of them credit the same agency or carry the same text in their feeds.</p>
        <p>Each story page says first what stands behind it: how many separate reports, whether they share one source, when the first appeared and when the feeds were last checked. &ldquo;2 separate reports&rdquo; is a count, not a check. Nobody at Worldview has verified them, so open the originals before relying on a detail. A single report is best treated as preliminary. Many reports do not make a claim more reliable when they share a source.</p>
        <h2 id="pictures">How pictures are chosen</h2>
        <p>The page of a news story shows a photograph only when the publisher released it with that report and lets others reuse it. Today only NASA does. In lists, a story whose headline names a well-known person or institution may show an older photograph of them, always marked &ldquo;File photo&rdquo;. It is not a picture of the event. Other stories show their country from orbit, made from NASA&rsquo;s Blue Marble, or no picture at all. No photograph is used twice in one list, and every one is credited on <Link href="/sources/images">Image credits</Link>. Subject, history and profile pages use licensed pictures from Wikimedia Commons, each with its credit.</p>
        <h2 id="history">History, profiles and data</h2>
        <p>Background on people, countries and events comes from Wikipedia. Each passage links to the exact version that was read. Timelines, explainers and paper summaries were drafted with AI assistance from public sources, and have not been reviewed by subject experts.</p>
        <h3>What has been checked</h3>
        <p>{Object.keys(checks).length} of {allEvents.length} timeline events have been compared with an original source, such as a court opinion, a central bank statement or the paper itself. AI made the comparison, reading the source and looking for the date and main facts. Each event lists that source first. Profile summaries were compared in the same way. For papers, titles, authors, years and journals were compared with the published record, and findings with the abstract where one was available. Explainers and the overview passages of timelines have been compared only in part. A comparison catches wrong dates and figures. It does not replace an expert, so open the source before relying on a detail.</p>
        <p>Mistakes found this way are fixed and <Link href="/corrections">listed</Link>. Publishers must meet <Link href="/sources#standard">a standard</Link> to be included.</p>
        <p>Each part of a story&rsquo;s briefing uses whole sentences from publishers&rsquo; own summaries, or an entry with its sources. A part with nothing behind it is left out.</p>
        <p>A story&rsquo;s timeline lists its first report, later reports that add something, changed figures and corrections, in order of publication.</p>
        <p>Charts and studies are matched by the subject of the headline. They give background and do not confirm the report.</p>
        <p>Charts show figures as the source published them. Missing years are left out, never estimated. Each chart has a table with its exact values.</p>
        <p>Polling averages are not shown. If they are added, each poll will name its pollster, field dates and sample size.</p>
        <p>Explainers, papers and timelines are meant for readers new to a subject. A single new study is evidence, not a settled answer, and preprints have not been peer reviewed. The history timelines begin with the five launch subjects and are not a complete history of the world. The AI model directory is maintained by hand and favors models that changed what was possible. It is not a ranking. Each entry links to the developer&rsquo;s own paper or announcement, so its claims are the developer&rsquo;s.</p>
        <h2 id="countries">Countries, maps and elections</h2>
        <p>&ldquo;Most covered this week&rdquo; counts the stories that name each country over seven days, from connected publishers and Current Events entries. English-language publishers cover some places far more than others, so it measures attention and not importance. A quiet country page says more about the sources than about the country.</p>
        <p>Country background is the first sentences of the Wikipedia articles it links to, as they stood on {formatDate(countriesRetrieved)}. Leaders were read on the same day, and can change at any time. Group memberships are checked by hand and cover the UN and 12 major groups.</p>
        <p>Country profiles cover the UN members, its two observer states, and Kosovo and Taiwan. Map borders follow Natural Earth. Neither is a position on any dispute.</p>
        <p>World figures are totals for population and GDP, and averages for the rest. Money is in current US dollars and is not adjusted for inflation.</p>
        <h2 id="corrections">Corrections and changes</h2>
        <p>{news.recordingSince ? <>A scheduled job reads every feed and compares it with a saved record that began <Moment iso={news.recordingSince} />. A change made and undone between two runs is missed. The record was last saved <Moment iso={news.recordedAt!} />.</> : <>A scheduled job is set up to read every feed and compare it with a saved record. No record could be read just now, so changes are not being shown.</>} It keeps headlines, links, times and casualty counts for seven days, and not publishers&rsquo; summaries.</p>
        <p>When a publisher rewords a headline, changes a number of people killed or injured, or marks a report as corrected, the earlier version is kept for 90 days on the story and on the <Link href="/corrections">corrections page</Link>. Changes inside the full article cannot be seen. Factual corrections to Worldview&rsquo;s own text are listed on the same page.</p>
        <p>If a feed stops answering, its earlier headlines stay available with their original times. News that was last read more than three hours ago carries a notice.</p>
        <p>A changed figure is often an update and not an error. Publishers also try several headlines, so a new one does not mean the first was wrong. Changes to punctuation or capital letters are left out.</p>
        <h2 id="privacy">What you save and follow</h2>
        <p>Your list is stored in this browser, not on a Worldview account. To show the latest stories, the Following page asks Worldview for each item on the list. Worldview does not save those requests, though its hosting service may log them as it does any page visit. The list will not appear on your other devices.</p>
      </div>
      <Section title="More"><LinkList items={[{ href: "/sources", title: "Sources and methods", note: "Every publisher and data source, with its status now" }, { href: "/corrections", title: "Corrections and changes" }]} /></Section>
    </div>
  );
}
