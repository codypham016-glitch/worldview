import type { Article } from "@/lib/feeds";
import { agencyOf, type Comparison } from "@/lib/compare";
import { supportOf } from "@/lib/support";
import { plural } from "@/lib/format";
import { oneCountry } from "./coverage";
import { Moment } from "./time";

/** What stands behind a news story, before the reader reads it: how many separate reports, when, and from where. */
export function Support({ articles, first, compared, readAt }: { /** Each newsroom's latest report. */ articles: Article[]; /** The earliest report of all, which may be older than any of those. */ first?: Article; compared: Comparison; /** When each publisher's feed was last read, by publisher id. */ readAt: Record<string, string | undefined> }) {
  const { title, note } = supportOf(articles, compared);
  const read = articles.flatMap((a) => (!a.saved && readAt[a.publisherId]) || []).sort()[0];
  const saved = articles.filter((a) => a.saved).length;
  const agency = first && agencyOf(first);
  return (
    <div className="support">
      <h3>{title}</h3>
      <p>{note}{compared.differ.length > 0 && <> <a href="#differ">Their figures differ.</a></>}{oneCountry(compared)}</p>
      {first && (
        <dl>
          <div><dt>First report here</dt><dd><a href={first.url}>{first.publisher}</a>{agency && `, crediting ${agency}`}, <Moment iso={first.published} /></dd></div>
          {read && <div><dt>Feeds last checked</dt><dd><Moment iso={read} /></dd></div>}
          {saved > 0 && <div><dt>Saved copies</dt><dd>{saved === articles.length ? "Every headline here is" : `${plural(saved, "headline")} of ${articles.length} ${saved === 1 ? "is" : "are"}`} a saved copy, no longer in the publisher’s feed</dd></div>}
        </dl>
      )}
    </div>
  );
}
