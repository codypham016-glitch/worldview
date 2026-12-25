import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { Moment as Point } from "@/lib/story-timeline";
import { Moment } from "./time";
import { Section } from "./ui";

const LABEL: Record<Point["kind"], string | undefined> = { first: "First report", report: undefined, figure: "New figure", change: "Report changed", correction: "Correction", entry: undefined };

function Row({ point: p }: { point: Point }) {
  return (
    <li>
      <div className="when">{p.at.length > 10 ? <Moment iso={p.at} /> : <time dateTime={p.at}>{formatDate(p.at)}</time>}{LABEL[p.kind] && <strong>{LABEL[p.kind]}</strong>}</div>
      <div>
        {p.kind === "entry" ? <p><Link href={p.href}>{p.title}</Link></p> : <p className="headline"><a href={p.href}>{p.title}</a></p>}
        {p.figure && <p>{p.figure}</p>}
        {p.change && <dl><div><dt>Before</dt><dd>{p.change.from}</dd></div><div><dt>After</dt><dd>{p.change.to}</dd></div></dl>}
        <p className="small muted">{p.kind === "entry" ? `Wikipedia, citing ${p.by}` : p.by}</p>
      </div>
    </li>
  );
}

const SHOWN = 8;
/** The developments of a story in order. One dated line is not a timeline, so it takes two. */
export function StoryTimeline({ points, more }: { points: Point[]; more?: { href: string; label: string } }) {
  if (points.length < 2) return null;
  const early = points.length > SHOWN + 1 ? points.slice(0, points.length - SHOWN) : [], shown = points.slice(early.length);
  return (
    <Section id="timeline" title="Timeline" more={more}>
      {early.length > 0 && <details><summary>{early.length} earlier developments</summary><ol className="moments">{early.map((p) => <Row key={p.key} point={p} />)}</ol></details>}
      <ol className="moments">{shown.map((p) => <Row key={p.key} point={p} />)}</ol>
    </Section>
  );
}
