"use client";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { formatDate, formatTicks, formatValue, type AnyFormat } from "@/lib/format";

export interface ChartSeries { name: string; points: [x: number, y: number][] }
export interface LineChartProps {
  title: string;
  unit: string;
  series: ChartSeries[];
  format: AnyFormat;
  /** "year": x is a calendar year. "date": x is a timestamp in milliseconds. */
  x: "year" | "date";
  zero?: boolean;
  /** Shows the newest value of the first series as a headline figure. */
  headline?: boolean;
  /** Sets that figure larger than the chart's title. */
  big?: boolean;
  why?: ReactNode;
  source: ReactNode;
  defaultRange?: number;
  height?: number;
  heading?: "h2" | "h3";
}

const YEAR = 31_557_600_000;
const COLORS = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)"];
const RANGES = [1, 5, 10, 20, 50];

function niceTicks(min: number, max: number, count: number): number[] {
  const span = max - min || Math.abs(max) || 1;
  const raw = span / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => span / s <= count)!;
  const start = Math.floor(min / step) * step;
  const out: number[] = [];
  for (let v = start; v < max + step * 0.999; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

export function LineChart({ title, unit, series, format, x, zero, headline, big, why, source, defaultRange, height = 300, heading: H = "h3" }: LineChartProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(620);
  const [range, setRange] = useState<number | null>(defaultRange ?? null);
  const [at, setAt] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(260, Math.round(e!.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const all = useMemo(() => [...new Set(series.flatMap((s) => s.points.map((p) => p[0])))].sort((a, b) => a - b), [series]);
  const last = all.at(-1) ?? 0;
  const years = (n: number) => (x === "year" ? n : n * YEAR);
  const usable = RANGES.filter((r) => all.filter((v) => v >= last - years(r)).length >= 4 && last - (all[0] ?? 0) > years(r));
  const active = range && usable.includes(range) ? range : null;
  const from = active ? last - years(active) - (x === "date" ? 86_400_000 : 0) : -Infinity;
  const xs = all.filter((v) => v >= from);
  const shown = series.map((s, i) => ({ ...s, color: COLORS[i % COLORS.length]!, points: s.points.filter((p) => p[0] >= from) }));
  const values = shown.flatMap((s) => s.points.map((p) => p[1]));
  if (!values.length) return null;

  let lo = Math.min(...values), hi = Math.max(...values);
  if (zero) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
  const yTicks = niceTicks(lo, hi, 5);
  lo = yTicks[0]!; hi = yTicks.at(-1)!;
  const many = shown.length > 1;
  const wide = width > 520;
  const yLabels = formatTicks(yTicks, format);
  const tickW = Math.max(...yLabels.map((t) => t.length)) * 8 + 12;
  const m = { t: 14, r: many && wide ? 124 : 16, b: 28, l: Math.max(34, tickW) };
  const W = width, Hh = height;
  const x0 = xs[0]!, x1 = xs.at(-1)!;
  const px = (v: number) => m.l + (x1 === x0 ? 0.5 : (v - x0) / (x1 - x0)) * (W - m.l - m.r);
  const py = (v: number) => m.t + (1 - (v - lo) / (hi - lo || 1)) * (Hh - m.t - m.b);

  const label = (v: number) => {
    if (x === "year") return String(v);
    const d = new Date(v).toISOString();
    return formatDate(d.slice(0, 7));
  };
  const yearOf = (v: number) => (x === "year" ? v : 1970 + v / YEAR);
  const xTicks = (() => {
    const a = yearOf(x0), b = yearOf(x1);
    if (x === "date" && b - a <= 2.2) {
      const n = Math.min(4, xs.length);
      return Array.from({ length: n }, (_, i) => xs[Math.round((i * (xs.length - 1)) / (n - 1 || 1))]!).map((v) => ({ v, text: label(v) }));
    }
    const step = [1, 2, 5, 10, 20, 25, 50].find((s) => (b - a) / s <= (wide ? 8 : 4)) ?? 50;
    const out = [];
    for (let y = Math.ceil(a / step) * step; y <= b + 0.001; y += step) out.push({ v: x === "year" ? y : Date.UTC(y, 0, 1), text: String(y) });
    return out.filter((t) => t.v >= x0 && t.v <= x1);
  })();

  // Names at the line ends, nudged apart when lines finish close together.
  const ends = shown.flatMap((s) => { const p = s.points.at(-1); return p ? [{ s, p, y: py(p[1]) }] : []; }).sort((a, b) => a.y - b.y);
  ends.forEach((e, i) => { if (i && e.y < ends[i - 1]!.y + 16) e.y = ends[i - 1]!.y + 16; });

  const nearest = (clientX: number) => {
    const rect = box.current!.getBoundingClientRect();
    const target = ((clientX - rect.left) / rect.width) * W;
    let best = 0;
    xs.forEach((v, i) => { if (Math.abs(px(v) - target) < Math.abs(px(xs[best]!) - target)) best = i; });
    setAt(best);
  };
  const key = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : e.key === "Home" ? -xs.length : e.key === "End" ? xs.length : 0;
    if (e.key === "Escape") return setAt(null);
    if (!step) return;
    e.preventDefault();
    setAt((i) => Math.min(xs.length - 1, Math.max(0, (i ?? xs.length - 1) + (i === null && step === -1 ? 0 : step))));
  };
  const hover = at !== null && at < xs.length ? xs[at]! : null;
  const rows = hover === null ? [] : shown.flatMap((s) => { const p = s.points.find((q) => q[0] === hover); return p ? [{ s, v: p[1] }] : []; });
  const newest = series[0]!.points.at(-1)!, before = series[0]!.points.at(-2);
  const path = (points: [number, number][]) => points.map((p, i) => `${i ? "L" : "M"}${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`).join("");

  return (
    <figure className={big ? "chart big" : "chart"} aria-labelledby={`${id}-t`}>
      <div className="chart-head">
        <H id={`${id}-t`}>{title}</H>
        <p>{unit}</p>
        {headline && <><p className="figure-now">{formatValue(newest[1], format)}</p><p>{label(newest[0])}{before && `, ${formatValue(newest[1], format) === formatValue(before[1], format) ? "little changed" : newest[1] > before[1] ? "up" : "down"} from ${formatValue(before[1], format)} in ${label(before[0])}`}</p></>}
      </div>
      {usable.length > 0 && (
        <div className="ranges" role="group" aria-label="Time range">
          {usable.map((r) => <button key={r} type="button" aria-label={`${r}Y, ${r === 1 ? "one year" : `${r} years`}`} aria-pressed={active === r} onClick={() => { setRange(r); setAt(null); }}>{r}Y</button>)}
          <button type="button" aria-pressed={active === null} onClick={() => { setRange(null); setAt(null); }}>All</button>
        </div>
      )}
      {many && <ul className="legend">{shown.map((s) => <li key={s.name}><i style={{ "--k": s.color } as React.CSSProperties} />{s.name}</li>)}</ul>}
      <div
        className="plot" ref={box} tabIndex={0} role="group"
        aria-label={`${title}, line chart from ${label(x0)} to ${label(x1)}. Left and right arrow keys read each value.`}
        onPointerMove={(e) => nearest(e.clientX)} onPointerDown={(e) => nearest(e.clientX)} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={key}
      >
        <svg viewBox={`0 0 ${W} ${Hh}`} aria-hidden="true">
          {yTicks.map((t, i) => (
            <g key={t}>
              <line x1={m.l} x2={W - m.r} y1={py(t)} y2={py(t)} stroke={t === 0 && lo < 0 ? "var(--axis)" : "var(--grid)"} />
              <text x={m.l - 8} y={py(t) + 4} textAnchor="end">{yLabels[i]}</text>
            </g>
          ))}
          {xTicks.map((t, i) => <text key={t.text} x={px(t.v)} y={Hh - 6} textAnchor={i === 0 && px(t.v) < m.l + 20 ? "start" : px(t.v) > W - 24 ? "end" : "middle"}>{t.text}</text>)}
          {hover !== null && <line x1={px(hover)} x2={px(hover)} y1={m.t} y2={Hh - m.b} stroke="var(--axis)" />}
          {shown.map((s) => <path key={s.name} d={path(s.points)} fill="none" stroke={s.color} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />)}
          {ends.map(({ s, p }) => <circle key={s.name} cx={px(p[0])} cy={py(p[1])} r="4.5" fill={s.color} stroke="var(--bg)" strokeWidth="2" />)}
          {many && wide && ends.map(({ s, p, y }) => <text key={s.name} className="end" x={px(p[0]) + 10} y={y + 4}>{s.name.length > 14 ? `${s.name.slice(0, 13)}…` : s.name}</text>)}
          {rows.map(({ s, v }) => <circle key={s.name} cx={px(hover!)} cy={py(v)} r="5" fill={s.color} stroke="var(--bg)" strokeWidth="2" />)}
        </svg>
        {hover !== null && rows.length > 0 && (
          <div className="tip" style={{ top: 8, ...(px(hover) > W / 2 ? { right: W - px(hover) + 12 } : { left: px(hover) + 12 }) }}>
            <span>{label(hover)}</span>
            {rows.map(({ s, v }) => <div className="r" key={s.name}>{many && <i style={{ "--k": s.color } as React.CSSProperties} />}<b>{formatValue(v, format)}</b>{many && <span>{s.name}</span>}</div>)}
          </div>
        )}
        <span className="sr" aria-live="polite">{hover !== null ? `${label(hover)}: ${rows.map((r) => `${many ? `${r.s.name} ` : ""}${formatValue(r.v, format)}`).join(", ")}` : ""}</span>
      </div>
      {why && <p className="why">{why}</p>}
      <details>
        <summary>View data table</summary>
        <div className="table-wrap tall" tabIndex={0} role="region" aria-label={`${title}, table`}>
          <table>
            <thead><tr><th scope="col">{x === "year" ? "Year" : "Month"}</th>{shown.map((s) => <th scope="col" className="num" key={s.name}>{s.name}</th>)}</tr></thead>
            <tbody>{[...xs].reverse().map((v) => <tr key={v}><th scope="row">{label(v)}</th>{shown.map((s) => { const p = s.points.find((q) => q[0] === v); return <td className="num" key={s.name}>{p ? formatValue(p[1], format) : "No data"}</td>; })}</tr>)}</tbody>
          </table>
        </div>
      </details>
      <figcaption className="source">{source}</figcaption>
    </figure>
  );
}
