"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { geoEqualEarth, geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { formatValue, type AnyFormat } from "@/lib/format";
import { Icon } from "./icons";
import { Time } from "./time";
import { isoOf, loadShapes, type Place, type Shapes } from "./geo";

export interface MapLayer {
  id: string;
  label: string;
  /** The question the layer answers. */
  title: string;
  /** What the colors stand for. */
  about: string;
  source: { name: string; url: string };
  date: string;
  /** Lower edges of the second and later classes. */
  cuts: number[];
  format: AnyFormat;
  noun?: [one: string, many: string];
  values: Record<string, number>;
}
export interface Development { title: string; href: string; source: string; date: string }
const REGIONS: { id: string; label: string; box: [w: number, s: number, e: number, n: number] }[] = [
  { id: "world", label: "World", box: [-169, -55, 180, 78] },
  { id: "africa", label: "Africa", box: [-19, -36, 53, 38] },
  { id: "americas", label: "Americas", box: [-130, -55, -34, 62] },
  { id: "asia", label: "Asia", box: [34, -9, 146, 56] },
  { id: "europe", label: "Europe", box: [-23, 34, 46, 70] },
  { id: "oceania", label: "Oceania", box: [111, -47, 180, 6] },
];
const W = 960, H = 500, GLOBE = 560;
const FILL = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)", "var(--s6)"];

/**
 * A map of one measure at a time. As an atlas it can also be a globe, and picking a country opens what is known about it
 * beside the map. Without one, picking a country goes to its page.
 */
export function WorldMap({ layers, places, initial, heading: Title = "h2", atlas, head }: { layers: MapLayer[]; places: Place[]; initial?: string; heading?: "h2" | "h3"; atlas?: Record<string, Development[]>;
  /** The title of the page, set above the tools of the atlas. */
  head?: ReactNode }) {
  const [shapes, setShapes] = useState<Shapes>();
  const [error, setError] = useState(false);
  const [layerId, setLayer] = useState(initial && layers.some((l) => l.id === initial) ? initial : layers[0]!.id);
  const [regionId, setRegion] = useState("world");
  const router = useRouter();
  const [goTo, setGoTo] = useState("");
  const [globe, setGlobe] = useState(Boolean(atlas));
  const [picked, setPicked] = useState<string>();
  const [turn, setTurn] = useState<[lon: number, lat: number]>();
  const drag = useRef<{ x: number; y: number; from: [number, number]; moved: boolean }>(undefined);
  const [tip, setTip] = useState<{ iso: string; x: number; y: number }>();
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => { loadShapes("countries-110m", "countries").then(setShapes, () => setError(true)); }, []);

  const layer = layers.find((l) => l.id === layerId)!;
  const region = REGIONS.find((r) => r.id === regionId)!;
  const byIso = useMemo(() => new Map(places.map((p) => [p.iso3, p])), [places]);
  const first = Object.entries(layer.values).filter(([iso]) => byIso.has(iso)).sort((a, b) => b[1] - a[1])[0]?.[0];
  const selected = atlas ? picked ?? first : undefined;
  const start = selected ? byIso.get(selected) : undefined;
  const [lon, lat] = turn ?? (start ? [start.at[1], start.at[0] * 0.6] : [10, 15]);
  const face = (iso: string) => { const p = byIso.get(iso)!; setTurn([p.at[1], Math.max(-50, Math.min(50, p.at[0]))]); };
  const pick = (iso: string) => { setPicked(iso); face(iso); };
  const width = globe ? GLOBE : W, height = globe ? GLOBE : H;
  const drawn = useMemo(() => {
    if (!shapes) return undefined;
    const byNumeric = new Map(places.map((p) => [p.numeric, p.iso3]));
    const [w, s, e, n] = region.box;
    const edge: [number, number][] = [];
    for (let i = 0; i <= 12; i++) { const lon = w + ((e - w) * i) / 12, lat = s + ((n - s) * i) / 12; edge.push([lon, s], [lon, n], [w, lat], [e, lat]); }
    const projection = globe ? geoOrthographic().rotate([-lon, -lat]).scale(GLOBE / 2 - 6).translate([GLOBE / 2, GLOBE / 2]).clipAngle(90) : geoEqualEarth().rotate([-(w + e) / 2, 0]).fitExtent([[8, 8], [W - 8, H - 8]], { type: "MultiPoint", coordinates: edge }).clipExtent([[-20, -20], [W + 20, H + 20]]);
    const path = geoPath(projection).digits(1);
    const land = shapes.features.filter((f) => globe || f.properties.name !== "Antarctica").map((f, i) => ({ key: `${f.id ?? f.properties.name}-${i}`, iso: isoOf(f, byNumeric), d: path(f) ?? "" })).filter((f) => f.d);
    const have = new Set(shapes.features.map((f) => isoOf(f, byNumeric)));
    const dots = places.filter((p) => !have.has(p.iso3)).flatMap((p) => { const at = projection([p.at[1], p.at[0]]); return at && (globe ? geoDistance([p.at[1], p.at[0]], [lon, lat]) < 1.5 : at[0] > 0 && at[0] < W && at[1] > 0 && at[1] < H) ? [{ iso: p.iso3, at }] : []; });
    return { land, dots, lines: globe ? path(geoGraticule10()) ?? "" : "" };
  }, [shapes, places, region, globe, lon, lat]);

  const bin = (v: number) => layer.cuts.filter((c) => v >= c).length;
  const top = FILL.length - layer.cuts.length - 1;
  // Zero mentions is a real value. A missing statistic is not, so it is hatched.
  const empty = layer.noun ? "var(--nodata)" : "url(#no-data)";
  const fill = (iso?: string) => { const v = iso ? layer.values[iso] : undefined; return v === undefined ? empty : FILL[bin(v) + top]!; };
  const say = (v: number | undefined) => (v === undefined ? "No data" : layer.noun ? `${formatValue(v, layer.format)} ${v === 1 ? layer.noun[0] : layer.noun[1]}` : formatValue(v, layer.format));
  const mark = (iso: string) => ({
    onClick: () => { if (drag.current?.moved) return; if (atlas) setPicked(iso); else router.push(`/country/${iso.toLowerCase()}`); },
    onPointerMove: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = stage.current!.getBoundingClientRect();
      setTip({ iso, x: e.clientX - r.left, y: e.clientY - r.top });
    },
    onPointerLeave: () => setTip(undefined),
  });
  const ranked = Object.entries(layer.values).filter(([iso]) => byIso.has(iso)).sort((a, b) => b[1] - a[1]);
  const scope = regionId === "world" ? ranked : ranked.filter(([iso]) => byIso.get(iso)!.region.toLowerCase() === regionId);
  const inScope = regionId === "world" ? "in the world" : `in ${region.id === "americas" ? "the Americas" : region.label}`;
  const names = (list: typeof ranked) => list.map(([iso]) => byIso.get(iso)!.name);
  const [a, b, c] = names(scope);
  const takeaway = !scope.length ? (layer.noun ? `No story names a country ${inScope}.` : `There is no data for countries ${inScope}.`)
    : layer.noun ? scope.length < 3 ? `${[a, b].filter(Boolean).join(" and ")} ${scope.length === 1 ? "is the only country" : "are the only countries"} ${inScope} named in the news.` : `${a}, ${b} and ${c} were named most often, among ${scope.length} countries ${inScope} that appear in the news.`
    : `${a} has the highest figure ${inScope}, ${say(scope[0]![1])}, followed by ${b} and ${c}. Half of the ${scope.length} countries with data are above ${say(scope[Math.floor(scope.length / 2)]![1])}.`;
  const rank = (title: string, list: typeof ranked) => <div><h3>{title}</h3><ol>{list.map(([iso, v]) => <li key={iso}><Link href={`/country/${iso.toLowerCase()}`}>{byIso.get(iso)!.name}</Link><span>{say(v)}</span></li>)}</ol></div>;
  const findPlace = (text: string) => { const t = text.trim().toLowerCase(); return t ? places.find((p) => p.name.toLowerCase() === t) ?? places.find((p) => p.name.toLowerCase().startsWith(t)) : undefined; };
  const nudge = (by: number) => setTurn([((lon + by + 540) % 360) - 180, lat]);
  const chosen = selected ? byIso.get(selected) : undefined;
  const tipRight = tip && tip.x > (stage.current?.clientWidth ?? W) * 0.6;

  const legend = (
      <div className="map-legend">
        <p>{layer.noun ? "Stories naming the country" : layer.label}</p>
        <ul className="scale" aria-label="Color scale">
          {[undefined, ...layer.cuts].map((c, i) => <li key={i}><i style={{ "--k": FILL[i + top] } as React.CSSProperties} /><span>{c === undefined ? layer.noun && layer.cuts[0] === 2 ? "1" : `Under ${formatValue(layer.cuts[0]!, layer.format, true)}` : `${formatValue(c, layer.format, true)}${i === layer.cuts.length ? "+" : ""}`}</span></li>)}
          <li className={layer.noun ? "gap" : "gap none"}><i style={{ "--k": "var(--nodata)" } as React.CSSProperties} /><span>{layer.noun ? "None" : "No data"}</span></li>
        </ul>
      </div>
  );

  return (
    <div className={atlas ? `atlas-grid${globe ? "" : " flat"}` : undefined}>
      <div className="atlas-tools">
      {head}
      {layers.length > 1 && (
        <div className="filters">
          <div className="field"><label htmlFor="map-layer">Show</label><select id="map-layer" value={layerId} onChange={(e) => setLayer(e.target.value)}>{layers.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></div>
          <div className="field"><label htmlFor="map-region">Region</label><select id="map-region" value={regionId} onChange={(e) => { const r = REGIONS.find((x) => x.id === e.target.value)!; setRegion(r.id); setTurn(r.id === "world" ? undefined : [(r.box[0] + r.box[2]) / 2, (r.box[1] + r.box[3]) / 2]); }}>{REGIONS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></div>
          <form className="field go-country" onSubmit={(e) => { e.preventDefault(); const p = findPlace(goTo); if (p) { setGoTo(p.name); if (atlas) pick(p.iso3); else router.push(`/country/${p.iso3.toLowerCase()}`); } }}>
            <label htmlFor="map-country">Find a country</label>
            <span style={{ display: "flex", gap: "var(--sp-8)" }}>
              <input className="input" id="map-country" type="search" list="map-countries" autoComplete="off" placeholder="Country name" value={goTo} onChange={(e) => { setGoTo(e.target.value); const p = places.find((x) => x.name === e.target.value); if (p && atlas) pick(p.iso3); }} />
              <datalist id="map-countries">{places.map((p) => <option key={p.iso3} value={p.name} />)}</datalist>
              <button className="btn quiet" type="submit">Show</button>
            </span>
          </form>
        </div>
      )}
      <Title className="map-title">{layer.title}</Title>
      <p className="muted" aria-live="polite" style={{ marginBottom: "var(--sp-24)" }}>{takeaway}</p>
      {atlas && legend}
      </div>
      <div className="map-panel">
      <div>
      {atlas && (
        <div className="map-tools">
          <div className="ranges" role="group" aria-label="Shape of the map">
            <button type="button" aria-pressed={globe} onClick={() => setGlobe(true)}>Globe</button>
            <button type="button" aria-pressed={!globe} onClick={() => setGlobe(false)}>Flat map</button>
          </div>
          {globe && <div className="row"><button type="button" className="icon-btn turn-back" onClick={() => nudge(-40)}><span className="sr">Turn the globe west</span><Icon name="chevron" /></button><button type="button" className="icon-btn turn-on" onClick={() => nudge(40)}><span className="sr">Turn the globe east</span><Icon name="chevron" /></button></div>}
        </div>
      )}
      <div className={globe ? "map-stage round" : "map-stage"} ref={stage}
        onPointerDown={globe ? (e) => { drag.current = { x: e.clientX, y: e.clientY, from: [lon, lat], moved: false }; } : undefined}
        onPointerMove={globe ? (e) => {
          const d = drag.current;
          if (!d || !e.buttons) return;
          const dx = e.clientX - d.x, dy = e.clientY - d.y;
          if (!d.moved && Math.hypot(dx, dy) < 5) return;
          if (!d.moved) { d.moved = true; setTip(undefined); e.currentTarget.setPointerCapture(e.pointerId); }
          const k = 180 / (stage.current!.clientWidth || GLOBE);
          setTurn([((d.from[0] - dx * k + 540) % 360) - 180, Math.max(-60, Math.min(60, d.from[1] + dy * k))]);
        } : undefined}>
        <svg className="defs" width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}><defs><pattern id="no-data" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--nodata)" /><path d="M0 0V6" stroke="var(--hatch)" strokeWidth="1.6" /></pattern></defs></svg>
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`World map: ${layer.label}. The table below lists every value, with a link to each country.`}>
          {globe && <circle className="sea" cx={GLOBE / 2} cy={GLOBE / 2} r={GLOBE / 2 - 6} />}
          {drawn?.lines && <path className="graticule" d={drawn.lines} />}
          {drawn?.land.map((f) => f.iso ? <path key={f.key} className="land on" d={f.d} fill={fill(f.iso)} {...mark(f.iso)} /> : <path key={f.key} className="land" d={f.d} fill={empty} />)}
          {drawn?.dots.map(({ iso, at }) => <g key={iso} className="on" {...mark(iso)}><circle cx={at[0]} cy={at[1]} r="11" fill="transparent" /><circle className="pt" cx={at[0]} cy={at[1]} r="4.5" fill={fill(iso)} /></g>)}
          {chosen && drawn?.land.filter((f) => f.iso === chosen.iso3).map((f) => <path key={`${f.key}-on`} className="chosen" d={f.d} />)}
          {chosen && drawn?.dots.filter((d) => d.iso === chosen.iso3).map(({ at }) => <circle key="dot-on" className="chosen" cx={at[0]} cy={at[1]} r="7" />)}
          {!drawn && <text x={width / 2} y={height / 2} textAnchor="middle" fill="var(--text-muted)">{error ? "The map outlines did not load. The table below has every value." : "Loading map"}</text>}
        </svg>
        {tip && <div className="tip" style={{ top: Math.max(4, tip.y - 58), ...(tipRight ? { right: `calc(100% - ${tip.x - 14}px)` } : { left: tip.x + 14 }) }}><b>{byIso.get(tip.iso)!.name}</b><br /><span>{say(layer.values[tip.iso])}</span></div>}
      </div>
      {!atlas && legend}
      </div>
      <div className={atlas ? "rank with-place" : "rank"}>
        {chosen && (
          <section className="picked" aria-live="polite" aria-label="Selected country">
            <h3><Link href={`/country/${chosen.iso3.toLowerCase()}`}>{chosen.name}</Link></h3>
            <p className="value"><b>{say(layer.values[chosen.iso3])}</b> <span>{layer.noun ? "this week" : layer.label.toLowerCase()}</span></p>
            {atlas![chosen.iso3]?.length ? <ul>{atlas![chosen.iso3]!.map((d) => <li key={d.href}><Link href={d.href}>{d.title}</Link><span>{d.source}, <Time iso={d.date} /></span></li>)}</ul> : <p className="muted small">No story this week is mainly about {chosen.name}.</p>}
            <p className="actions"><Link className="btn" href={`/country/${chosen.iso3.toLowerCase()}`}>View country profile</Link></p>
          </section>
        )}
        {scope.length > 0 && rank(layer.noun ? "Named most often" : "Highest", scope.slice(0, atlas ? 5 : layer.noun ? 10 : 5))}
        {!layer.noun && !atlas && scope.length > 5 && rank("Lowest", scope.slice(5).slice(-5).reverse())}
      </div>
      </div>
      <div className="atlas-foot">
      <p className="source">{layer.about} {layer.date}. Source: <a href={layer.source.url}>{layer.source.name}</a>. Borders take no position on disputes.</p>
      <details style={{ marginTop: "var(--sp-12)" }}>
        <summary>View all {ranked.length} countries as a table</summary>
        <div className="table-wrap tall" tabIndex={0} role="region" aria-label={`${layer.label}, table`}>
          <table><thead><tr><th scope="col">Country</th><th scope="col" className="num">{layer.label}</th></tr></thead><tbody>{ranked.map(([iso, v]) => <tr key={iso}><th scope="row"><a href={`/country/${iso.toLowerCase()}`}>{byIso.get(iso)!.name}</a></th><td className="num">{say(v)}</td></tr>)}</tbody></table>
        </div>
      </details>
      </div>
    </div>
  );
}
