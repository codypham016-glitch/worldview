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

const ASKED: Record<Discrepancy["measure"], string> = { killed: "People killed", injured: "People injured" };

/** What the times of the reports say about figures that differ. Nothing is claimed when they say nothing. */
export function countOrder(d: Discrepancy): string {
  const newest = (r: Discrepancy["rows"][number]) => r.articles.map((a) => a.published).sort().at(-1)!;
  const oldest = (r: Discrepancy["rows"][number]) => r.articles.map((a) => a.published).sort()[0]!;
  const rising = d.rows.every((r, i) => i === 0 || oldest(r) > newest(d.rows[i - 1]!));
  return rising ? "Later reports give the higher figure." : "Later reports do not always give the higher figure.";
}

/** Figures that do not match, each with who gave it and when. It never says which one is right. */
export function Differ({ items }: { items: Discrepancy[] }) {
  return (
    <div className="differ stack">
      {items.map((d) => (
        <div key={d.measure}>
          <h3>{ASKED[d.measure]}</h3>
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
  if (n < 2) return "1 source.";
  if (independent === n) return `${n} independent sources.`;
  return `${n} publishers, ${plural(independent, "independent source")}. Shared text: ${shared.join(", ")}.`;
}

/** Says so when every report comes from the same country, since the comparison is then narrower than it looks. */
export function oneCountry({ reports }: Compared) {
  const places = new Set(reports.map((r) => basedIn(r.article.publisherId)));
  return reports.length > 1 && places.size === 1 ? ` All based in the ${[...places][0]}.`.replace(/the (?!United)/, "") : "";
}

/** How many publishers reported a story, in one bar, split by the country each is based in. It says nothing about their politics. */
export function CoverageBar({ reports }: { reports: Compared["reports"] }) {
  const from = new Map<string, number>();
  for (const id of new Set(reports.map((r) => r.article.publisherId))) { const at = basedIn(id) ?? "Elsewhere"; from.set(at, (from.get(at) ?? 0) + 1); }
  const parts = [...from].sort((a, b) => b[1] - a[1]);
  if (reports.length < 2) return null;
  return (
    <figure className="coverage-bar">
      <figcaption>Where the newsrooms are based</figcaption>
      <ul>{parts.map(([name, n]) => <li key={name} style={{ flexGrow: n }}><span>{name} <b>{n}</b></span></li>)}</ul>
    </figure>
  );
}

/**
 * Two newsrooms on the same event, facing each other.
 * Labels on emphasis and figures come from fixed rules in lib/compare.
 */
export function Comparison({ story }: { story: StoryCluster }) {
  const c = compareCoverage(story);
  const shown = chosen(c, story, 2);
  return (
    <div className="comparison">
      <CoverageBar reports={c.reports} />
      <ul className="versions">
        {shown.map(({ article: a, emphasis, agency }) => (
          <li key={a.id}>
            <p className="who">{a.publisher}{basedIn(a.publisherId) && <span>{basedIn(a.publisherId)}</span>}</p>
            <h3 className="headline"><a href={a.url}>{a.title}</a></h3>
            <div className="meta">{c.varied && <span className="how">{emphasis}</span>}<Time iso={a.published} />{agency && <span>Text credited to {agency}</span>}</div>
          </li>
        ))}
      </ul>
      {c.differ.length > 0 && <Differ items={c.differ} />}
      <div className="compare-foot">
        <p>{independence(c)}{oneCountry(c)}</p>
        <Link href={`/story/${story.id}`}>{c.reports.length > shown.length ? `See all ${c.reports.length} reports` : "Read the reports in full"}</Link>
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
            <div><H className="headline"><a href={a.url}>{a.title}</a></H>{summaries && a.summary && <p>{a.summary}</p>}{summaries && (agency ? <p className="small">Text credited to {agency}</p> : a.author && <p className="small">By {a.author}</p>)}{summaries && a.saved && <p className="small">No longer in the publisher’s feed.</p>}</div>
          </li>
        );
      })}
    </ul>
  );
}
