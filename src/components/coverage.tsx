import type { StoryCluster } from "@/lib/cluster";
import { publishers } from "@/content/sources";
import { Time } from "./time";

/** One report per publisher, newest first, reporting before opinion. */
export function oneEach(c: StoryCluster) {
  const seen = new Set<string>();
  return c.articles.filter((a) => a.category !== "Opinion" && !seen.has(a.publisherId) && seen.add(a.publisherId));
}

/** The same event in each publisher's own headline, lined up so the wording can be compared. */
export function CoverageRows({ articles, summaries, heading: H = "h3" }: { articles: StoryCluster["articles"]; summaries?: boolean; heading?: "h3" | "h4" }) {
  return (
    <ul className="coverage">
      {articles.map((a) => {
        const about = publishers.find((p) => p.id === a.publisherId);
        return (
          <li key={a.id}>
            <div className="who">{a.publisher}<span>{a.category === "Original reporting" ? about && `Based in ${about.based}` : a.category}</span></div>
            <div><H className="headline"><a href={a.url}>{a.title}</a></H>{summaries && a.summary && <p>{a.summary}</p>}{summaries && a.author && <p className="small">By {a.author}</p>}</div>
            <Time iso={a.published} />
          </li>
        );
      })}
    </ul>
  );
}
