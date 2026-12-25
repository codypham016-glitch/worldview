import { publishers } from "@/content/sources";
import type { Change } from "@/lib/record";
import { Time } from "./time";

const nameOf = (id: string) => publishers.find((p) => p.id === id)?.name ?? "The publisher";
const VERB: Record<Change["kind"], string> = { headline: "reworded its headline", count: "changed a figure", correction: "marked its report as corrected" };

/** What a publisher's feed said before and after. It records the difference and does not guess the reason. */
export function ChangeList({ changes, heading: H = "h3" }: { changes: Change[]; heading?: "h2" | "h3" }) {
  return (
    <ol className="list changes">
      {changes.map((c) => (
        <li key={`${c.articleId}${c.kind}${c.at}${c.to}`}>
          <H>{nameOf(c.publisherId)} {VERB[c.kind]}</H>
          <dl><div><dt>Before</dt><dd>{c.from}</dd></div><div><dt>After</dt><dd>{c.to}</dd></div></dl>
          <p className="small muted">Noticed <Time iso={c.at} />. First published <Time iso={c.published} />. <a href={c.url}>{c.kind === "count" ? c.headline : "Open the report"}</a></p>
        </li>
      ))}
    </ol>
  );
}
