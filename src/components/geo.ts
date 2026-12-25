"use client";
import type { FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";

type Props = { name: string };
export type Shapes = FeatureCollection<Geometry, Props>;
const cache = new Map<string, Promise<Shapes>>();

/** Outlines are fetched once and shared by every map on the page. */
export function loadShapes(file: "countries-110m" | "us-states", object: "countries" | "states"): Promise<Shapes> {
  const hit = cache.get(file);
  if (hit) return hit;
  const load = fetch(`/geo/${file}.json`)
    .then((r) => { if (!r.ok) throw new Error(`Map outlines: ${r.status}`); return r.json() as Promise<Topology<Record<string, GeometryCollection<Props>>>>; })
    .then((t) => feature(t, t.objects[object]!) as Shapes);
  load.catch(() => cache.delete(file));
  cache.set(file, load);
  return load;
}
export interface Place { iso3: string; numeric: string; name: string; at: [lat: number, lng: number]; region: string }
/** Natural Earth gives Kosovo no numeric code. */
export const isoOf = (f: { id?: string | number; properties: Props }, byNumeric: Map<string, string>) => (f.id !== undefined ? byNumeric.get(String(f.id).padStart(3, "0")) : f.properties.name === "Kosovo" ? "XKX" : undefined);
