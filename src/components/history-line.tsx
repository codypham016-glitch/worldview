import Link from "next/link";
import type { ReactNode } from "react";
import type { Timeline, TimelineEvent } from "@/content/types";

export interface HistoryPoint { year: string; title: string; href: string }

/** Turning points spread over the whole timeline, always with the first and the latest one. */
export function pointsOf(t: Timeline, count = 5, except?: TimelineEvent): HistoryPoint[] {
  const all = t.events.filter((e) => e.turning && e !== except);
  const source = all.length >= count ? all : t.events.filter((e) => e !== except);
  const picked = source.length <= count ? source : Array.from({ length: count }, (_, i) => source[Math.round((i * (source.length - 1)) / (count - 1))]!);
  return picked.map((e) => ({ year: e.date.slice(0, 4), title: e.title, href: `/history/${t.slug}/${e.slug}` }));
}

/** Dated events in order, ending at the present or marking the event the page is about. Spacing shows order, not elapsed time. */
export function HistoryLine({ points, now, current }: { points: HistoryPoint[]; now?: ReactNode; current?: string }) {
  return (
    <ol className="hline">
      {points.map((p) => <li key={p.href} className={p.href === current ? "now" : undefined}><span className="y">{p.year}</span>{p.href === current ? <p aria-current="true">{p.title}</p> : <Link href={p.href}>{p.title}</Link>}</li>)}
      {now && <li className="now"><span className="y">Today</span>{now}</li>}
    </ol>
  );
}
