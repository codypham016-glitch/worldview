import Link from "next/link";
import type { Timeline } from "@/content/types";
import { plural } from "@/lib/format";

/** The part of a year that has passed, so that two events in one year do not fall on one spot. */
const yearOf = (date: string) => Number(date.slice(0, 4)) + (date.length >= 7 ? (Number(date.slice(5, 7)) - 1) / 12 : 0);

/**
 * Every timeline on one scale of years, oldest first. Each light is a real event, and the line runs from the first one to today.
 * The dots repeat what each timeline page lists, so they are hidden from screen readers and the link says the years and the count.
 */
export function Ages({ timelines, today }: { timelines: Timeline[]; today: string }) {
  const list = [...timelines].sort((a, b) => a.events[0]!.date.localeCompare(b.events[0]!.date));
  const end = yearOf(today), first = yearOf(list[0]!.events[0]!.date), start = Math.floor(first / 25) * 25;
  const at = (year: number) => `${(((year - start) / (end - start)) * 100).toFixed(2)}%`;
  const marks = Array.from({ length: Math.floor((end - start) / 25) + 1 }, (_, i) => start + i * 25).filter((y) => end - y > 6);
  return (
    <section className="ages ocean" aria-label="All timelines on one scale">
      <div className="scale-years" aria-hidden="true">{marks.map((y) => <span key={y} style={{ left: at(y) }}>{y}</span>)}</div>
      <ol>
        {list.map((t) => (
          <li key={t.slug}>
            <Link href={`/history/${t.slug}`}>{t.title}<span className="sr">, {t.events[0]!.date.slice(0, 4)} to {t.events.at(-1)!.date.slice(0, 4)}, {plural(t.events.length, "event")}</span></Link>
            <div className="track" aria-hidden="true" style={{ "--from": at(yearOf(t.events[0]!.date)) } as React.CSSProperties}>{t.events.map((e) => <i key={e.slug} className={e.turning ? "turn" : undefined} title={`${e.date.slice(0, 4)}: ${e.title}`} style={{ left: at(yearOf(e.date)) }} />)}</div>
          </li>
        ))}
      </ol>
      <p className="key"><i /><span>Turning point</span><i /><span>Other event</span></p>
    </section>
  );
}
