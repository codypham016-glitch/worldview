"use client";
import { useRef, useState } from "react";
import type { Format } from "@/content/indicators";
import { formatValue } from "@/lib/format";

type Series = Record<string, [number, number][]>;
interface Props { initial: Series; indicators: { slug: string; name: string; format: Format; definition: string }[]; places: { iso: string; name: string }[] }

function change(format: Format, then: number, now: number) {
  if (format === "percent") { const d = now - then; return Math.abs(d) < 0.05 ? "Unchanged" : `${d > 0 ? "Up" : "Down"} ${Math.abs(d).toFixed(1)} points`; }
  if (then <= 0) return "";
  const r = now / then;
  return r >= 2 ? `${r.toFixed(1)} times as large` : `${r >= 1 ? "Up" : "Down"} ${Math.abs((r - 1) * 100).toFixed(0)}%`;
}

/** Any two years for one place, line by line. The bars share one scale within a row. */
export function ThenAndNow({ initial, indicators, places }: Props) {
  const cache = useRef(new Map<string, Series>([["USA", initial]]));
  const [{ iso, data }, setPlace] = useState({ iso: "USA", data: initial });
  const [picked, setPicked] = useState("USA");
  // The last choice wins, even when an earlier request answers after it.
  const wanted = useRef("USA");
  const [state, setState] = useState<"ready" | "loading" | "failed">("ready");
  const [a, setA] = useState(2006);
  const [b, setB] = useState<number | "latest">("latest");

  async function choose(next: string) {
    setPicked(next);
    wanted.current = next;
    const known = cache.current.get(next);
    if (known) { setPlace({ iso: next, data: known }); setState("ready"); return; }
    setState("loading");
    try {
      const res = await fetch(`/api/series?place=${next}`);
      if (!res.ok) throw new Error(String(res.status));
      const got = (await res.json()) as Series;
      cache.current.set(next, got);
      if (wanted.current !== next) return;
      setPlace({ iso: next, data: got });
      setState("ready");
    } catch { if (wanted.current === next) setState("failed"); }
  }

  const years = [...new Set(indicators.flatMap((i) => (data[i.slug] ?? []).map((p) => p[0])))].sort((x, y) => y - x);
  const [from, to] = b === "latest" || a <= b ? [a, b] : [b, a];
  const year = (id: string, label: string, value: number | "latest", set: (n: number | "latest") => void, latest = false) => (
    <div className="field"><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={(e) => set(e.target.value === "latest" ? "latest" : Number(e.target.value))}>{latest && <option value="latest">Latest available</option>}{value !== "latest" && !years.includes(value) && <option value={value}>{value}</option>}{years.map((y) => <option key={y} value={y}>{y}</option>)}</select></div>
  );
  const shown = places.find((p) => p.iso === iso)!.name;
  return (
    <>
      <div className="filters">
        <div className="field"><label htmlFor="tn-place">Place</label><select id="tn-place" value={picked} onChange={(e) => void choose(e.target.value)}>{places.map((p) => <option key={p.iso} value={p.iso}>{p.name}</option>)}</select></div>
        {year("tn-a", "Then", a, (n) => setA(n as number))}{year("tn-b", "Now", b, setB, true)}
      </div>
      <p className="muted" role="status">{state === "loading" ? "Loading figures." : state === "failed" ? `The figures could not be loaded, so ${shown} is still shown. Choose the place again to retry.` : `${shown}, ${from} and ${to === "latest" ? "the latest year with data" : to}`}</p>
      <div className="table-wrap folds" style={{ marginTop: "var(--sp-16)" }}>
        <table className="big-table compare">
          <thead><tr><th scope="col">Measure</th><th scope="col">{from}</th><th scope="col">{to === "latest" ? "Latest" : to}</th><th scope="col">Change</th></tr></thead>
          <tbody>
            {indicators.map((i) => {
              const s = data[i.slug] ?? [], then = s.find((p) => p[0] === from)?.[1], late = to === "latest" ? s.at(-1) : s.find((p) => p[0] === to), now = late?.[1];
              const max = Math.max(Math.abs(then ?? 0), Math.abs(now ?? 0)) || 1;
              const cell = (y: number | string, v: number | undefined, later: boolean) => (
                <td data-label={`${y}:`}>{v === undefined ? <span className="muted">No data</span> : <><span className={later ? "value" : "value muted"}>{formatValue(v, i.format)}</span>{later && to === "latest" && <span className="small muted"> {y}</span>}<i aria-hidden="true" className={later ? "later" : ""} style={{ width: `${(Math.abs(v) / max) * 88}%` }} /></>}</td>
              );
              return <tr key={i.slug}><th scope="row">{i.name}<span className="sub">{i.definition}</span></th>{cell(from, then, false)}{cell(late?.[0] ?? "Latest", now, true)}<td>{then !== undefined && now !== undefined ? change(i.format, then, now) : ""}</td></tr>;
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
