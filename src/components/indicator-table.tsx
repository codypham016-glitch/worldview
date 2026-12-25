import Link from "next/link";
import type { UsIndicator } from "@/content/indicators";
import { formatDate, formatValue, type AnyFormat } from "@/lib/format";
import { getUsSeries } from "@/lib/public-data";
import { Unavailable } from "./ui";
import { ReadingNote } from "./time";

const W = 180, H = 40;
/** The shape of a series at a glance. The exact figures stand beside it. */
export function Spark({ points }: { points: [number, number][] }) {
  if (points.length < 2) return null;
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const at = ([x, y]: [number, number]) => [((x - x0) / (x1 - x0 || 1)) * (W - 8) + 2, H - 4 - ((y - y0) / (y1 - y0 || 1)) * (H - 8)] as const;
  const [ex, ey] = at(points.at(-1)!);
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path d={points.map((p, i) => { const [x, y] = at(p); return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; }).join("")} fill="none" stroke="var(--c1)" strokeWidth="1.75" strokeLinejoin="round" />
      <circle cx={ex} cy={ey} r="3" fill="var(--c1)" />
    </svg>
  );
}

function change(now: number, then: number, format: AnyFormat): string {
  const d = now - then;
  if (Math.abs(d) < 0.05 && format === "percent") return "Unchanged";
  const size = format === "percent" ? `${Math.abs(d).toFixed(1)} points` : formatValue(Math.abs(d), format);
  return `${d > 0 ? "Up" : "Down"} ${size}`;
}

/** Official US measures side by side: newest value, the same month a year earlier, and ten years of direction. */
export async function IndicatorTable({ indicators }: { indicators: UsIndicator[] }) {
  const all = await Promise.all(indicators.map(async (i) => ({ i, res: await getUsSeries(i.slug) })));
  const up = all.flatMap(({ i, res }) => (res.ok && res.data.observations.length > 1 ? [{ i, obs: res.data.observations, at: res.fetchedAt, saved: res.data.saved }] : []));
  if (!up.length) return <Unavailable source="FRED, which supplies these figures," url="https://fred.stlouisfed.org/" reason={all.flatMap(({ res }) => (res.ok ? [] : [res.reason]))[0]} />;
  return (
    <>
      <div className="table-wrap folds">
        <table className="big-table">
          <thead><tr><th scope="col">Measure</th><th scope="col">Latest</th><th scope="col">A year earlier</th><th scope="col">Change</th><th scope="col">Past ten years</th></tr></thead>
          <tbody>
            {up.map(({ i, obs }) => {
              const [date, value] = obs.at(-1)!;
              const yearAgo = `${Number(date.slice(0, 4)) - 1}${date.slice(4)}`;
              const before = obs.find(([d]) => d === yearAgo);
              const from = `${Number(date.slice(0, 4)) - 10}${date.slice(4)}`;
              return (
                <tr key={i.slug}>
                  <th scope="row"><Link href={`/economy#${i.slug}`}>{i.name}</Link><span className="small muted" style={{ display: "block", font: "400 var(--fs-15)/1.45 var(--sans)", marginTop: "var(--sp-4)" }}>{i.unit[0]!.toUpperCase() + i.unit.slice(1)}</span></th>
                  <td className="nowrap"><span className="value">{formatValue(value, i.format)}</span><span className="small muted" style={{ display: "block" }}>{formatDate(date.slice(0, 7))}</span></td>
                  <td data-label="A year earlier:" className="nowrap">{before ? formatValue(before[1], i.format) : "Not published"}</td>
                  <td data-label="Change:" className="nowrap">{before ? change(value, before[1], i.format) : ""}</td>
                  <td><Spark points={obs.filter(([d]) => d >= from).map(([d, v]) => [Date.parse(d), v])} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="source">Official statistics read through <a href="https://fred.stlouisfed.org/">FRED</a>. <ReadingNote iso={up.map((x) => x.at).sort()[0]!} saved={up.some((x) => x.saved)} source="FRED" />. Each line has its own scale.{up.length < all.length ? ` ${all.length - up.length} of ${all.length} measures did not load.` : ""}</p>
    </>
  );
}
