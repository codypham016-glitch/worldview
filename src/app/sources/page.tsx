import type { ReactNode } from "react";
import type { Metadata } from "next";
import { LinkList, OnPage, PageHead, Section } from "@/components/ui";
import { dataProviders, notConnected, publishers, sourceStandard } from "@/content/sources";
import { formatDate, plural } from "@/lib/format";
import { getAllUsSeries, getExecutiveOrders, getMedicalResearch, getNews, getPreprints, getRecentBills } from "@/lib/public-data";
import { countriesRetrieved, indicatorData, site } from "@/lib/snapshot";
import { getDesk } from "@/lib/stories";
import { Moment } from "@/components/time";

export const metadata: Metadata = { title: "Sources and methods", description: "Where Worldview's information comes from, what is updated when, and what is missing." };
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
      <PageHead title="Sources and methods" intro="Every publisher and data source in use, when each was last read, and what is missing." />
      <OnPage items={[["standard", "Standard"], ["feeds", "Publishers"], ["data", "Data"], ["labels", "Labels"], ["missing", "Not connected"], ["limits", "Limits"]]} />
      <Section id="standard" title="What a publisher needs to be included" intro={`A reliable publisher can still be wrong, so this is a standard for sources and not a promise about each report. A corrections policy has been read for ${publishers.filter((p) => p.corrections).length} of ${publishers.length} publishers so far. The others stay listed while theirs are looked for.`}>
        <dl className="terms">{sourceStandard.map(([name, what]) => <div key={name}><dt>{name}</dt><dd>{what}</dd></div>)}</dl>
      </Section>
      <Section id="feeds" title="Publishers with connected feeds" intro={news.checkedAt ? <>Each feed is read again after 10 minutes, when the site is visited, and by a scheduled job. Most were last read by <Moment iso={news.checkedAt} />.</> : "No feed has responded yet."}>
        <div className="table-wrap folds" tabIndex={0} role="region" aria-label="Publisher feeds">
          <table>
            <thead><tr><th scope="col">Publisher</th><th scope="col">Based in</th><th scope="col">Type</th><th scope="col">About</th><th scope="col">Corrections</th><th scope="col">Status</th></tr></thead>
            <tbody>{publishers.map((p) => { const s = news.status.filter((x) => x.publisherId === p.id); const up = s.filter((x) => x.ok); const read = up.flatMap((x) => (x.fetchedAt ? [x.fetchedAt] : [])).sort()[0]; const old = s.flatMap((x) => (x.fetchedAt ? [x.fetchedAt] : [])).sort().at(-1); return <tr key={p.id}><th scope="row"><a href={p.home}>{p.name}</a></th><td data-label="Based in:">{p.based}</td><td data-label="Type:">{p.category}</td><td style={{ minWidth: 240 }}>{p.about}{p.terms && <> <a href={p.terms.url}>{p.terms.note}</a>.</>}</td><td data-label="Corrections:">{p.corrections ? <a href={p.corrections.url}>{p.corrections.note}</a> : "Policy not read yet"}</td><td data-label="Status:">{up.length ? <>{up.some((x) => x.state === "stale") ? "Showing an older copy" : "Responding"}, {plural(up.reduce((n, x) => n + x.items, 0), "item")}, read <Moment iso={read!} />{up.length < s.length && `. ${s.length - up.length} of ${s.length} feeds not responding`}</> : <>Not responding. {s[0]?.reason}{old && <>. Last read <Moment iso={old} /></>}</>}</td></tr>; })}</tbody>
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
          <div><dt>Opinion</dt><dd>Someone&rsquo;s argument. It is kept apart from reporting on story pages.</dd></div><div><dt>AI-assisted</dt><dd>Drafted with AI from public sources and not reviewed by a subject expert. This applies to explainers, timelines and paper summaries. Each says at the top what has been compared with an original source. Nothing is generated while you browse.</dd></div>
        </dl>
      </Section>
      <Section id="missing" title="Not connected, and why"><dl className="terms">{notConnected.map((n) => <div key={n.name}><dt>{n.name}</dt><dd>{n.why}</dd></div>)}</dl></Section>
      <div className="prose">
        <h2 id="limits">Known limits</h2>
        <ul><li>Every connected feed is in English. {publishers.filter((p) => p.based === "United States").length} of {publishers.length} publishers are based in the United States and {publishers.filter((p) => p.region === "Europe").length} cover the world from Europe. Sub-Saharan Africa, East Asia, South Asia and the Pacific have no connected publisher of their own.</li><li>A long list of publishers does not mean many independent confirmations. Several may repeat one agency report.</li><li>Country memberships and leaders are checked by hand or snapshot and can be out of date.</li><li>Small events and slow changes are easy to miss in any news list.</li></ul>
      </div>
      <Section reference title="More"><LinkList items={[{ href: "/how-it-works", title: "How it works" }, { href: "/sources/images", title: "Image credits" }, { href: "/about", title: "About and roadmap" }]} /></Section>
    </div>
  );
}
