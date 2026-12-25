"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { formatSpan } from "@/lib/format";

export interface TimelineItem { id: string; date: string; end?: string; title: string; summary: string; href: string; turning?: boolean; topic?: { slug: string; title: string } }

const SPANS = [1, 5, 10, 20, 50, 100];
const time = (d: string) => { const [y, m, day] = d.split("-").map(Number); return y! + ((m ?? 6.5) - 1) / 12 + ((day ?? 15) - 1) / 365; };

/** Places dots on a time scale, then nudges crowded ones apart while keeping their order. */
function spread(at: number[], gap: number, width: number): number[] {
  const x = [...at];
  for (let i = 1; i < x.length; i++) x[i] = Math.max(x[i]!, x[i - 1]! + gap);
  if (x.length) x[x.length - 1] = Math.min(x.at(-1)!, width);
  for (let i = x.length - 2; i >= 0; i--) x[i] = Math.min(x[i]!, x[i + 1]! - gap);
  return x;
}

const PAGE = 12;

/** The strip already shows every event, so there the full list waits until it is asked for. */
function List({ folded, label, children }: { folded: boolean; label: string; children: ReactNode }) {
  return folded ? <details><summary>{label}</summary>{children}</details> : <>{children}</>;
}

export function TimelineExplorer({ items, topics, today, order = "asc" }: { items: TimelineItem[]; topics?: { slug: string; title: string }[]; today: string; order?: "asc" | "desc" }) {
  const [span, setSpan] = useState("all");
  const [decade, setDecade] = useState("all");
  const [topic, setTopic] = useState("all");
  const [turningOnly, setTurning] = useState(false);
  const [picked, setPicked] = useState<string>();
  const [limit, setLimit] = useState(PAGE);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e!.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const now = time(today);
  const decades = useMemo(() => [...new Set(items.map((i) => `${i.date.slice(0, 3)}0`))].sort().reverse(), [items]);
  const spans = SPANS.filter((s) => items.some((i) => time(i.end ?? i.date) >= now - s) && items.some((i) => time(i.end ?? i.date) < now - s));
  const shown = items
    .filter((i) => (span === "all" || time(i.end ?? i.date) >= now - Number(span)) && (decade === "all" || i.date.startsWith(decade.slice(0, 3))) && (topic === "all" || i.topic?.slug === topic) && (!turningOnly || i.turning))
    .sort((a, b) => (order === "asc" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));

  const chrono = [...shown].sort((a, b) => a.date.localeCompare(b.date));
  const strip = !topics && chrono.length > 2 && width >= chrono.length * 26;
  const first = chrono[0] ? time(chrono[0].date) : 0, final = chrono.length ? time(chrono.at(-1)!.date) : 1;
  const scale = (t: number) => 14 + ((t - first) / (final - first || 1)) * (width - 28);
  const spots = strip ? spread(chrono.map((c) => scale(time(c.date))), 26, width - 14) : [];
  const step = [1, 2, 5, 10, 20, 25, 50, 100].find((s) => (final - first) / s <= width / 90) ?? 100;
  const ticks: number[] = [];
  if (strip) for (let y = Math.ceil(first / step) * step; y <= final; y += step) ticks.push(y);
  const current = chrono.find((c) => c.id === picked) ?? chrono.find((c) => c.turning) ?? chrono[0];

  return (
    <div ref={box}>
      <div className="filters">
        {topics && <div className="field"><label htmlFor="tl-topic">Topic</label><select id="tl-topic" value={topic} onChange={(e) => setTopic(e.target.value)}><option value="all">All topics</option>{topics.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}</select></div>}
        <div className="field"><label htmlFor="tl-span">Period</label><select id="tl-span" value={span} onChange={(e) => { setSpan(e.target.value); setDecade("all"); }}><option value="all">All records</option>{spans.map((s) => <option key={s} value={s}>{s === 1 ? "Last year" : `Last ${s} years`}</option>)}</select></div>
        <div className="field"><label htmlFor="tl-decade">Decade</label><select id="tl-decade" value={decade} onChange={(e) => { setDecade(e.target.value); setSpan("all"); }}><option value="all">Any decade</option>{decades.map((d) => <option key={d} value={d}>{d}s</option>)}</select></div>
        <button type="button" className="btn quiet" aria-pressed={turningOnly} onClick={() => setTurning(!turningOnly)}>Turning points only</button>
      </div>
      <p className="small muted" role="status" style={{ marginBottom: "var(--sp-8)" }}>{shown.length === 0 ? "No events match. Widen the period or choose another decade." : `${shown.length} of ${items.length} events${!strip && shown.length > limit ? `, showing ${limit}` : ""}`}</p>

      {strip && current && (
        <>
          <div className="strip" role="group" aria-label="Events in time order">
            <svg viewBox={`0 0 ${width} 76`} height="76" aria-hidden="true">
              <line x1="0" x2={width} y1="54" y2="54" stroke="var(--axis)" />
              {ticks.map((y) => <g key={y}><line x1={scale(y)} x2={scale(y)} y1="50" y2="58" stroke="var(--axis)" /><text x={scale(y)} y="74" textAnchor={scale(y) < 20 ? "start" : scale(y) > width - 20 ? "end" : "middle"}>{y}</text></g>)}
              {chrono.map((c, i) => <path key={c.id} d={`M${spots[i]} 24V34L${scale(time(c.date))} 46V54`} fill="none" stroke={c === current ? "var(--text)" : "var(--text-muted)"} strokeWidth={c === current ? 2 : 1} />)}
            </svg>
            <div className="strip-dots">
              {chrono.map((c, i) => <button key={c.id} type="button" className={c.turning ? "turn" : ""} style={{ left: spots[i] }} aria-pressed={c === current} aria-label={`${c.date.slice(0, 4)}: ${c.title}`} title={`${c.date.slice(0, 4)}: ${c.title}`} onClick={() => setPicked(c.id)} />)}
            </div>
          </div>
          <div className="spot" aria-live="polite">
            <span className="muted">{formatSpan(current.date, current.end)}{current.turning ? ", turning point" : ""}</span>
            <h3>{current.title}</h3>
            <p>{current.summary}</p>
            <p><Link href={current.href}>Read about this event</Link></p>
          </div>
          <p className="small muted" style={{ margin: "var(--sp-8) 0 var(--sp-24)" }}>Larger dots are turning points. Choose a dot to read about it, or open the full list.</p>
        </>
      )}

      <List folded={strip} label={`List all ${shown.length} events`}><ol className="years">
        {shown.slice(0, strip ? undefined : limit).map((i) => (
          <li key={i.id}>
            <span className="when">{formatSpan(i.date, i.end)}</span>
            <div>
              <h3><Link href={i.href}>{i.title}</Link></h3>
              <p>{i.summary}</p>
              {i.topic && <p className="small"><Link href={`/history/${i.topic.slug}`}>{i.topic.title}</Link></p>}
              {i.turning && <p className="turn">Turning point</p>}
            </div>
          </li>
        ))}
      </ol></List>
      {!strip && shown.length > limit && <p style={{ marginTop: "var(--sp-24)" }}><button type="button" className="btn quiet" onClick={() => setLimit(limit + PAGE * 2)}>Show more events</button></p>}
    </div>
  );
}
