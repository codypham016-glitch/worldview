import Link from "next/link";
import { publishers } from "@/content/sources";
import type { StoryCluster } from "@/lib/cluster";
import { agencyOf, compareCoverage, type Comparison as Compared, type Discrepancy } from "@/lib/compare";
import { plural } from "@/lib/format";
import { Time } from "./time";

const basedIn = (id: string) => publishers.find((p) => p.id === id)?.based;

/** The lead report first, then reports that open differently from it, then the rest. */
function chosen({ reports }: Compared, story: StoryCluster, limit: number) {
  const lead = reports.find((r) => r.article.publisherId === story.lead.publisherId) ?? reports[0];
  if (!lead) return [];
  const picked = [lead], rest = reports.filter((r) => r !== lead);
  for (const r of rest) if (picked.length < limit && !picked.some((p) => p.emphasis === r.emphasis)) picked.push(r);
  for (const r of rest) if (picked.length < limit && !picked.includes(r)) picked.push(r);
  return picked;
}

const ASKED: Record<Discrepancy["measure"], string> = { killed: "Reports give different numbers of people killed", injured: "Reports give different numbers of people injured" };

/** What the times of the reports say about figures that differ. Nothing is claimed when they say nothing. */
export function countOrder(d: Discrepancy): string {
  const newest = (r: Discrepancy["rows"][number]) => r.articles.map((a) => a.published).sort().at(-1)!;
  const oldest = (r: Discrepancy["rows"][number]) => r.articles.map((a) => a.published).sort()[0]!;
  const rising = d.rows.every((r, i) => i === 0 || oldest(r) > newest(d.rows[i - 1]!));
  return rising ? "Each higher figure comes from a later report, so the count may have risen." : "The later reports do not consistently give the higher figure, so time alone does not explain the difference.";
}

/** Figures that do not match, each with who gave it and when. It never says which one is right. */
export function Differ({ items, heading: H = "h3" }: { items: Discrepancy[]; heading?: "h3" | "h4" }) {
  return (
    <div className="differ stack">
      {items.map((d) => (
        <div key={d.measure}>
          <H>{ASKED[d.measure]}</H>
          <ul>
            {d.rows.map((r) => (
              <li key={r.count.value}>
                <b>{r.count.value.toLocaleString("en-US")}</b>
                <span>{r.articles.map((a, i) => <span key={a.id}>{i > 0 && ", "}<a href={a.url}>{a.publisher}</a>, <Time iso={a.published} /></span>)}</span>
              </li>
            ))}
          </ul>
          <p className="small">{countOrder(d)}</p>
        </div>
      ))}
    </div>
  );
}

/** How far the reports can be counted as separate confirmation. */
export function independence({ publishers: n, independent, shared }: Compared): string {
  if (n < 2) return "One publisher has reported this so far.";
  if (independent === n) return `${n} publishers. No two of them credit the same news agency or carry the same text in their feeds.`;
  return `${n} publishers, but some rest on the same agency text or credit (${shared.join(", ")}), so this counts as ${plural(independent, "separate report")}.`;
}

/** Says so when every report comes from the same country, since the comparison is then narrower than it looks. */
export function oneCountry({ reports }: Compared) {
  const places = new Set(reports.map((r) => basedIn(r.article.publisherId)));
  return reports.length > 1 && places.size === 1 ? ` All of them are based in the ${[...places][0]}.`.replace(/the (?!United)/, "") : "";
}

/**
 * The same event as different publishers put it, side by side. This is the one raised panel on a page.
 * Labels on emphasis and figures come from fixed rules in lib/compare.
 */
export function Comparison({ story, title, limit = 4, heading = "h3", link, facing }: { story: StoryCluster;
  /** Two reports only, set large. */
  facing?: boolean; title?: boolean; limit?: number; heading?: "h3" | "h4"; link?: boolean }) {
  const c = compareCoverage(story);
  const shown = chosen(c, story, facing ? 2 : limit);
  const H = heading;
  const left = c.reports.length - shown.length;
  return (
    <div className={facing ? "panel facing" : "panel"}>
      {title && <div className="compare-head"><H className="headline"><Link href={`/story/${story.id}`}>{story.lead.title}</Link></H></div>}
      <ul className="versions" style={{ "--n": shown.length } as React.CSSProperties}>
        {shown.map(({ article: a, emphasis, agency }) => (
          <li key={a.id}>
            <p className="who">{a.publisher}{basedIn(a.publisherId) && <span>{basedIn(a.publisherId)}</span>}</p>
            {title ? <h4 className="headline"><a href={a.url}>{a.title}</a></h4> : <H className="headline"><a href={a.url}>{a.title}</a></H>}
            <div className="meta">{c.varied && <span className="how">{emphasis}</span>}<Time iso={a.published} />{agency && <span>Text credited to {agency}</span>}</div>
          </li>
        ))}
      </ul>
      {c.differ.length > 0 && <Differ items={c.differ} heading={title ? "h4" : "h3"} />}
      <div className="compare-foot">
        <p>{independence(c)}{oneCountry(c)}</p>
        {link && <Link href={`/story/${story.id}`}>{left > 0 ? `See all ${c.reports.length} reports` : "Read the reports in full"}</Link>}
      </div>
    </div>
  );
}

/** Reports in full: who, when, headline and summary. */
export function CoverageRows({ articles, summaries, comparison, heading: H = "h3" }: { articles: StoryCluster["articles"]; summaries?: boolean;
  /** Adds what each headline leads with, when the publishers do not all lead the same way. */
  comparison?: Compared; heading?: "h3" | "h4" }) {
  return (
    <ul className="coverage">
      {articles.map((a) => {
        const agency = agencyOf(a), how = comparison?.varied && comparison.reports.find((r) => r.article === a)?.emphasis;
        return (
          <li key={a.id}>
            <div className="who">{a.publisher}<Time iso={a.published} />{a.category !== "Original reporting" && <span>{a.category}</span>}{how && <span>{how}</span>}</div>
            <div><H className="headline"><a href={a.url}>{a.title}</a></H>{summaries && a.summary && <p>{a.summary}</p>}{summaries && (agency ? <p className="small">Text credited to {agency}</p> : a.author && <p className="small">By {a.author}</p>)}{summaries && a.saved && <p className="small">No longer in the publisher’s feed. Shown from Worldview’s record of its headline.</p>}</div>
          </li>
        );
      })}
    </ul>
  );
}
