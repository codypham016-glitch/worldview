import type { ReactNode } from "react";
import type { Metadata } from "next";
import { LinkList, OnPage, PageHead, Section } from "@/components/ui";
import { dataProviders, notConnected, publishers } from "@/content/sources";
import { formatDate, plural } from "@/lib/format";
import { getAllUsSeries, getExecutiveOrders, getMedicalResearch, getNews, getPreprints, getRecentBills } from "@/lib/public-data";
import { countriesRetrieved, indicatorData, site } from "@/lib/snapshot";
import { getDesk } from "@/lib/stories";
import { Moment } from "@/components/time";

export const metadata: Metadata = { title: "Sources and methods", description: "Where Worldview's information comes from, how stories are grouped, what is updated when, and what the site cannot do." };
export const revalidate = 900;

export default async function SourcesPage() {
  const [news, desk, us, orders, bills, medical, preprints] = await Promise.all([getNews(), getDesk(), getAllUsSeries(), getExecutiveOrders(), getRecentBills(), getMedicalResearch(), getPreprints("technology")]);
  const usDown = us.filter((s) => !s.result.ok || s.result.data.saved);
  const usCopy = us.flatMap((s) => (s.result.ok && s.result.data.saved ? [s.result.fetchedAt] : [])).sort()[0];
  const state = (r: { ok: boolean; reason?: string; fetchedAt?: string }) => (r.ok ? <>Responding{r.fetchedAt && <>, checked <Moment iso={r.fetchedAt} /></>}</> : `Not responding. ${r.reason ?? ""}`);
  const live: Record<string, ReactNode> = {
    "Wikipedia Current Events portal": desk.eventsAt ? <>Responding, checked <Moment iso={desk.eventsAt} /></> : `Not responding. ${desk.eventsError ?? ""}`,
    "Wikipedia articles": `Snapshot of ${formatDate(site.retrieved)}. Countries ${formatDate(countriesRetrieved)}`, "Wikimedia Commons": `Credits recorded ${formatDate(site.retrieved)}`,
    "World Bank, World Development Indicators": `Snapshot of ${formatDate(indicatorData.retrieved)}, through ${indicatorData.via}`,
    "FRED, Federal Reserve Bank of St. Louis": usDown.length ? <>{us.length - usDown.length} of {us.length} series responding{usCopy && <>. {usDown.length === us.length ? "All" : "The rest"} show the copy saved <Moment iso={usCopy} /></>}</> : `All ${us.length} series responding`,
    "Federal Register": state(orders), "Congress.gov": state(bills), arXiv: state(preprints), PubMed: state(medical), "Natural Earth and US Census Bureau": "Bundled",
  };
  return (
    <div className="wrap">
      <PageHead title="Sources and methods" intro="Worldview does not claim to be neutral or always right. It can show you where each claim comes from, how it was put together and where the gaps are." />
      <OnPage items={[["stories", "Stories"], ["compare", "Comparison"], ["pictures", "Pictures"], ["feeds", "Publishers"], ["data", "Data"], ["labels", "Labels"], ["history", "History"], ["corrections", "Corrections"], ["missing", "Not connected"], ["limits", "Limits"]]} />
      <div className="prose">
        <h2 id="stories">How stories are found and grouped</h2>
        <p>News comes first from the feeds of the publishers listed below, in their own words and linked to their own pages. They are chosen for offering a public feed, reporting under their own name, and widening the range of countries covered. Ownership is stated beside each, and Worldview gives no bias ratings.</p>
        <p>Wikipedia&rsquo;s Current Events portal, where volunteers list notable events and cite a published report for each, is used to find events and to link them into longer stories. Its entries are marked &ldquo;Wikipedia, citing&rdquo; and the name of the report&rsquo;s publisher. In lists, an entry gives way to a connected publisher&rsquo;s report on the same event when one is found. Entries without a citation are never shown.</p>
        <p>Nothing on the site is a finding of its own. &ldquo;Known&rdquo; means that separate publishers report it, not that Worldview has checked it.</p>
        <p>Entries filed under the same topic become one developing story. Its page shows every entry in date order with the publishers behind it. The homepage favors stories with more reports and more publishers, and drops any story with no new entry for five days. If only part of the four weeks could be read, the live page says so. No editor picks them, and no payment affects them.</p>
        <p>A topic that gathers several narrower stories, such as a regional crisis, is listed as a wider situation and never leads the site. Its page points to the separate stories inside it. The live feed marks a report “New event” when more than one publisher first reported it within the last 24 hours, and “Update to” when it adds to a story already being followed.</p>
        <p>Headlines from publishers&rsquo; own feeds are grouped when they share enough unusual words and appeared within a few days of each other. Reports that name different countries need a closer match, and digests that cover several events are never grouped. This is automatic, so two reports on one event can be missed and unrelated ones occasionally joined.</p>
        <h3>Summaries</h3>
        <p>Worldview does not write or generate news summaries. What a story page says happened is the publisher&rsquo;s own short feed text, with its name beside it. When a feed gives no summary, the page says so.</p>
        <h3>What is known, and what remains uncertain</h3>
        <p>On story pages, &ldquo;What is known&rdquo; lists entries that cite at least two publishers and do not rest on what one side says. &ldquo;What remains uncertain&rdquo; lists entries that use words such as says, accused, denied or reportedly. Where a story has only publishers&rsquo; headlines and summaries, the same rules are applied to those words. They are mechanical, and do not judge whether a claim is true.</p>
        <h3>Subjects and countries</h3>
        <p>Reports are matched to subjects and countries by the words they contain. A mistake here puts a report in the wrong place but never changes its text or source.</p>
        <h2 id="compare">How coverage is compared</h2>
        <p>The comparison reads only the headline and short summary in each publisher&rsquo;s feed. Fixed rules on wording label what a headline puts first, such as a death toll, an accusation or a question. The label appears only when headlines differ, and it can be wrong. When publishers give different numbers of people killed or injured, each number is shown with its publisher and time. Worldview does not say which is right.</p>
        <p>If the times of the reports show each higher number coming later, the page says the count may have risen. If they do not, it says the timing does not explain the difference.</p>
        <p>Reports that credit the same news agency, or whose text is nearly identical, count as one report and not as separate confirmation. An agency story that a publisher does not credit in its feed can still be missed.</p>
        <h2 id="pictures">How pictures are chosen</h2>
        <p>A news story shows a photograph only when the publisher released it with that report and lets others reuse it. Today only NASA does. Every other story shows a map of the place or no picture at all, because an archive photo beside current news can mislead. Subject, history and profile pages use licensed pictures from Wikimedia Commons, each with its credit.</p>
      </div>
      <Section id="feeds" title="Publishers with connected feeds" intro={news.checkedAt ? <>Each feed is read again after 10 minutes, when the site is visited, and by a scheduled job. Most were last read by <Moment iso={news.checkedAt} />.</> : "No feed has responded yet."}>
        <div className="table-wrap folds" tabIndex={0} role="region" aria-label="Publisher feeds">
          <table>
            <thead><tr><th scope="col">Publisher</th><th scope="col">Based in</th><th scope="col">Type</th><th scope="col">About</th><th scope="col">Status</th></tr></thead>
            <tbody>{publishers.map((p) => { const s = news.status.filter((x) => x.publisherId === p.id); const up = s.filter((x) => x.ok); const read = up.flatMap((x) => (x.fetchedAt ? [x.fetchedAt] : [])).sort()[0]; const old = s.flatMap((x) => (x.fetchedAt ? [x.fetchedAt] : [])).sort().at(-1); return <tr key={p.id}><th scope="row"><a href={p.home}>{p.name}</a></th><td data-label="Based in:">{p.based}</td><td data-label="Type:">{p.category}</td><td style={{ minWidth: 240 }}>{p.about}{p.terms && <> <a href={p.terms.url}>{p.terms.note}</a>.</>}</td><td data-label="Status:">{up.length ? <>{up.some((x) => x.state === "stale") ? "Showing an older copy" : "Responding"}, {plural(up.reduce((n, x) => n + x.items, 0), "item")}, read <Moment iso={read!} />{up.length < s.length && `. ${s.length - up.length} of ${s.length} feeds not responding`}</> : <>Not responding. {s[0]?.reason}{old && <>. Last read <Moment iso={old} /></>}</>}</td></tr>; })}</tbody>
          </table>
        </div>
        <p className="source">Only headlines, short summaries, dates and links are used. Articles and photographs stay with their publishers. The one exception is NASA, which allows its own photographs to be reused with credit.</p>
      </Section>
      <Section id="data" title="Data and reference sources">
        <div className="table-wrap folds" tabIndex={0} role="region" aria-label="Data sources">
          <table>
            <thead><tr><th scope="col">Source</th><th scope="col">Used for</th><th scope="col">Updates</th><th scope="col">Terms</th><th scope="col">Now</th></tr></thead>
            <tbody>{dataProviders.map((d) => <tr key={d.name}><th scope="row"><a href={d.url}>{d.name}</a></th><td>{d.use}</td><td data-label="Updates:">{d.update}</td><td data-label="Terms:">{d.license}</td><td data-label={live[d.name] && "Now:"}>{live[d.name]}</td></tr>)}</tbody>
          </table>
        </div>
      </Section>
      <Section id="labels" title="What the labels mean">
        <dl className="terms">
          <div><dt>Original reporting</dt><dd>News gathered by a publisher&rsquo;s own journalists.</dd></div><div><dt>Official statement</dt><dd>Released by a government or public body. It is authoritative about that body&rsquo;s position, which can be partial.</dd></div>
          <div><dt>Academic research</dt><dd>Work by researchers. Pages say whether it was peer reviewed.</dd></div><div><dt>Institutional report</dt><dd>Published by an organization such as the World Bank.</dd></div>
          <div><dt>Opinion</dt><dd>Someone&rsquo;s argument. It is kept apart from reporting on story pages.</dd></div><div><dt>AI-assisted</dt><dd>Drafted with AI from public sources. This applies to explainers, timelines and paper summaries. Nothing is generated while you browse.</dd></div>
        </dl>
      </Section>
      <div className="prose">
        <h2 id="history">History, profiles and data</h2>
        <p>Background on people, countries and events comes from Wikipedia. Each passage links to the exact version that was read. Timelines, explainers and paper summaries were drafted with AI assistance from public sources, and have not been reviewed by subject experts. Check the linked sources before relying on a detail.</p>
        <p>Charts show figures as the source published them. Missing years are left out, never estimated. Each chart has a table with its exact values.</p>
        <p>Polling averages are not shown. If they are added, each poll will name its pollster, field dates and sample size.</p>
        <h2 id="corrections">Corrections and changes</h2>
        <p>{news.recordingSince ? <>A scheduled job reads every feed about four times an hour and compares it with a saved record that began <Moment iso={news.recordingSince} />. The record was last saved <Moment iso={news.recordedAt!} />.</> : <>A scheduled job is set up to read every feed about four times an hour and compare it with a saved record. No record could be read just now, so changes are not being shown.</>} It keeps headlines, links, times and casualty counts for seven days, and not publishers&rsquo; summaries.</p>
        <p>When a publisher rewords a headline, changes a number of people killed or injured, or marks a report as corrected, the earlier version is kept for 90 days on the story and on the <a href="/corrections">corrections page</a>. Changes inside the full article cannot be seen. Factual corrections to Worldview&rsquo;s own text are listed on the same page.</p>
        <p>If a feed stops answering, its earlier headlines stay available with their original times. News that was last read more than three hours ago carries a notice.</p>
      </div>
      <Section id="missing" title="Not connected, and why"><dl className="terms">{notConnected.map((n) => <div key={n.name}><dt>{n.name}</dt><dd>{n.why}</dd></div>)}</dl></Section>
      <div className="prose">
        <h2 id="limits">Known limits</h2>
        <ul><li>Every connected feed is in English. {publishers.filter((p) => p.based === "United States").length} of {publishers.length} publishers are based in the United States and {publishers.filter((p) => p.region === "Europe").length} cover the world from Europe. Sub-Saharan Africa, East Asia, South Asia and the Pacific have no connected publisher of their own.</li><li>A long list of publishers does not mean many independent confirmations. Several may repeat one agency report.</li><li>Country memberships and leaders are checked by hand or snapshot and can be out of date.</li><li>Small events and slow changes are easy to miss in any news list.</li></ul>
      </div>
      <Section title="More"><LinkList items={[{ href: "/sources/images", title: "Image credits" }, { href: "/about", title: "About and roadmap" }]} /></Section>
    </div>
  );
}
