"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { geoEqualEarth, geoPath } from "d3-geo";
import { formatValue, type AnyFormat } from "@/lib/format";
import { isoOf, loadShapes, type Place, type Shapes } from "./geo";

export interface MapLayer {
  id: string;
  label: string;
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
const REGIONS: { id: string; label: string; box: [w: number, s: number, e: number, n: number] }[] = [
  { id: "world", label: "World", box: [-169, -55, 180, 78] },
  { id: "africa", label: "Africa", box: [-19, -36, 53, 38] },
  { id: "americas", label: "Americas", box: [-130, -55, -34, 62] },
  { id: "asia", label: "Asia", box: [34, -9, 146, 56] },
  { id: "europe", label: "Europe", box: [-23, 34, 46, 70] },
  { id: "oceania", label: "Oceania", box: [111, -47, 180, 6] },
];
const W = 960, H = 500;
const FILL = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)", "var(--s6)"];

export function WorldMap({ layers, places, initial, compact }: { layers: MapLayer[]; places: Place[]; initial?: string; compact?: boolean }) {
  const [shapes, setShapes] = useState<Shapes>();
  const [error, setError] = useState(false);
  const [layerId, setLayer] = useState(initial && layers.some((l) => l.id === initial) ? initial : layers[0]!.id);
  const [regionId, setRegion] = useState("world");
  const router = useRouter();
  const [goTo, setGoTo] = useState("");
  const [tip, setTip] = useState<{ iso: string; x: number; y: number }>();
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => { loadShapes("countries-110m", "countries").then(setShapes, () => setError(true)); }, []);

  const layer = layers.find((l) => l.id === layerId)!;
  const region = REGIONS.find((r) => r.id === regionId)!;
  const byIso = useMemo(() => new Map(places.map((p) => [p.iso3, p])), [places]);
  const drawn = useMemo(() => {
    if (!shapes) return undefined;
    const byNumeric = new Map(places.map((p) => [p.numeric, p.iso3]));
    const [w, s, e, n] = region.box;
    const edge: [number, number][] = [];
    for (let i = 0; i <= 12; i++) { const lon = w + ((e - w) * i) / 12, lat = s + ((n - s) * i) / 12; edge.push([lon, s], [lon, n], [w, lat], [e, lat]); }
    const projection = geoEqualEarth().rotate([-(w + e) / 2, 0]).fitExtent([[8, 8], [W - 8, H - 8]], { type: "MultiPoint", coordinates: edge }).clipExtent([[-20, -20], [W + 20, H + 20]]);
    const path = geoPath(projection).digits(1);
    const land = shapes.features.filter((f) => f.properties.name !== "Antarctica").map((f, i) => ({ key: `${f.id ?? f.properties.name}-${i}`, iso: isoOf(f, byNumeric), d: path(f) ?? "" })).filter((f) => f.d);
    const have = new Set(shapes.features.map((f) => isoOf(f, byNumeric)));
    const dots = places.filter((p) => !have.has(p.iso3)).flatMap((p) => { const at = projection([p.at[1], p.at[0]]); return at && at[0] > 0 && at[0] < W && at[1] > 0 && at[1] < H ? [{ iso: p.iso3, at }] : []; });
    return { land, dots };
  }, [shapes, places, region]);

  const bin = (v: number) => layer.cuts.filter((c) => v >= c).length;
  const top = FILL.length - layer.cuts.length - 1;
  const fill = (iso?: string) => { const v = iso ? layer.values[iso] : undefined; return v === undefined ? "var(--nodata)" : FILL[bin(v) + top]!; };
  const say = (v: number | undefined) => (v === undefined ? "No data" : layer.noun ? `${formatValue(v, layer.format)} ${v === 1 ? layer.noun[0] : layer.noun[1]}` : formatValue(v, layer.format));
  const mark = (iso: string) => ({
    onClick: () => router.push(`/country/${iso.toLowerCase()}`),
    onPointerMove: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = stage.current!.getBoundingClientRect();
      setTip({ iso, x: e.clientX - r.left, y: e.clientY - r.top });
    },
    onPointerLeave: () => setTip(undefined),
  });
  const ranked = Object.entries(layer.values).filter(([iso]) => byIso.has(iso)).sort((a, b) => b[1] - a[1]);
  const tipRight = tip && tip.x > (stage.current?.clientWidth ?? W) * 0.6;

  return (
    <div>
      {(layers.length > 1 || !compact) && (
        <div className="filters">
          <div className="field"><label htmlFor="map-layer">Show</label><select id="map-layer" value={layerId} onChange={(e) => setLayer(e.target.value)}>{layers.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></div>
          <div className="field"><label htmlFor="map-region">Region</label><select id="map-region" value={regionId} onChange={(e) => setRegion(e.target.value)}>{REGIONS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></div>
          <form className="field go-country" onSubmit={(e) => { e.preventDefault(); if (goTo) router.push(`/country/${goTo.toLowerCase()}`); }}>
            <label htmlFor="map-country">Go to a country</label>
            <span style={{ display: "flex", gap: 8 }}>
              <select id="map-country" value={goTo} onChange={(e) => setGoTo(e.target.value)}><option value="">Choose</option>{places.map((p) => <option key={p.iso3} value={p.iso3}>{p.name}</option>)}</select>
              <button className="btn quiet" type="submit">Open</button>
            </span>
          </form>
        </div>
      )}
      <div className="map-stage" ref={stage}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`World map: ${layer.label}. The table below lists the same values, with a link to each country.`}>
          {drawn?.land.map((f) => f.iso ? <path key={f.key} className="land on" d={f.d} fill={fill(f.iso)} {...mark(f.iso)} /> : <path key={f.key} className="land" d={f.d} fill="var(--nodata)" />)}
          {drawn?.dots.map(({ iso, at }) => <g key={iso} className="on" {...mark(iso)}><circle cx={at[0]} cy={at[1]} r="11" fill="transparent" /><circle className="pt" cx={at[0]} cy={at[1]} r="4.5" fill={fill(iso)} /></g>)}
          {!drawn && <text x={W / 2} y={H / 2} textAnchor="middle" fill="var(--ink-2)">{error ? "The map outlines did not load. The table below has every value." : "Loading map"}</text>}
        </svg>
        {tip && <div className="tip" style={{ top: Math.max(4, tip.y - 58), ...(tipRight ? { right: `calc(100% - ${tip.x - 14}px)` } : { left: tip.x + 14 }) }}><b>{byIso.get(tip.iso)!.name}</b><br /><span>{say(layer.values[tip.iso])}</span></div>}
      </div>
      <div className="map-foot">
        <div className="measure">
          <p>{layer.about} {layer.date}. Source: <a href={layer.source.url}>{layer.source.name}</a>. Small countries appear as dots. Borders follow Natural Earth and take no position on disputes.</p>
        </div>
        <ul className="scale" aria-label="Color scale">
          {[undefined, ...layer.cuts].map((c, i) => <li key={i}><i style={{ "--k": FILL[i + top] } as React.CSSProperties} /><span>{c === undefined ? `Under ${formatValue(layer.cuts[0]!, layer.format, true)}` : `${formatValue(c, layer.format, true)}${i === layer.cuts.length ? "+" : ""}`}</span></li>)}
          <li style={{ marginLeft: 12 }}><i style={{ "--k": "var(--nodata)" } as React.CSSProperties} /><span>{layer.noun ? "None" : "No data"}</span></li>
        </ul>
      </div>
      <details style={{ marginTop: 12 }}>
        <summary>View as a table</summary>
        <div className="table-wrap tall" tabIndex={0} role="region" aria-label={`${layer.label}, table`}>
          <table><thead><tr><th scope="col">Country</th><th scope="col" className="num">{layer.label}</th></tr></thead><tbody>{ranked.map(([iso, v]) => <tr key={iso}><th scope="row"><a href={`/country/${iso.toLowerCase()}`}>{byIso.get(iso)!.name}</a></th><td className="num">{say(v)}</td></tr>)}</tbody></table>
        </div>
      </details>
    </div>
  );
}
