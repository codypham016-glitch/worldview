import { geoAzimuthalEqualArea, geoGraticule, geoPath, type GeoPath } from "d3-geo";
import type { FeatureCollection, Geometry, Polygon } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import atlasJson from "world-atlas/countries-50m.json";
import { countryBases } from "@/lib/countries-base";

export const dynamic = "force-static";
export const generateStaticParams = () => countryBases.map((c) => ({ iso: c.iso3.toLowerCase() }));
export const dynamicParams = false;

const atlas = atlasJson as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const shapes = feature(atlas, atlas.objects.countries) as FeatureCollection<Geometry, { name: string }>;
const W = 640, H = 400;

const byNumeric = new Map(countryBases.map((c) => [c.numeric, c.name]));
const nameOf = (f: Shape) => byNumeric.get(String(f.id).padStart(3, "0")) ?? f.properties.name;
const escape = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
type Shape = (typeof shapes.features)[number];

/** The biggest piece of a country, so that a label does not land in the sea between islands. */
function mainPiece(f: Shape, path: GeoPath): Geometry {
  if (f.geometry.type !== "MultiPolygon") return f.geometry;
  const parts = f.geometry.coordinates.map((coordinates): Polygon => ({ type: "Polygon", coordinates }));
  return parts.reduce((a, b) => (path.area(b) > path.area(a) ? b : a));
}

/** A small map that shows where a country is and what surrounds it. Used when a story has no photograph released with it.
 * The country is drawn in the text color on the site's second surface. Shown small, as in a list, the map drops its names. */
export async function GET(_: Request, { params }: { params: Promise<{ iso: string }> }) {
  const { iso } = await params;
  const c = countryBases.find((x) => x.iso3.toLowerCase() === iso);
  if (!c) return new Response("Not found", { status: 404 });
  const mine = shapes.features.find((f) => (f.id !== undefined ? String(f.id).padStart(3, "0") === c.numeric : c.iso3 === "XKX" && f.properties.name === "Kosovo"));
  // The frame is wide enough to show the neighbors, which is what makes a place recognizable.
  const span = Math.min(1, Math.max(0.2, (Math.sqrt(c.area) / 6371) * 1.75));
  const projection = geoAzimuthalEqualArea().rotate([-c.latlng[1], -c.latlng[0]]).translate([W / 2, H / 2]).scale(H / 2 / span).clipExtent([[-2, -2], [W + 2, H + 2]]).precision(0.5);
  const path = geoPath(projection).digits(0);
  const near = shapes.features.filter((f) => f !== mine && f.properties.name !== "Antarctica" && path(f));
  const own = mine ? path(mine) : null;
  const tiny = !own || c.area < 6000;
  const step = span < 0.4 ? 5 : 10;
  const grid = path(geoGraticule().step([step, step])());

  /** Where a name fits inside its country and inside the frame, or nothing. */
  const place = (f: Shape, name: string, size: number) => {
    const piece = mainPiece(f, path);
    const [x, y] = path.centroid(piece), [[x0, y0], [x1, y1]] = path.bounds(piece);
    const width = name.length * size * 0.56;
    return width < (x1 - x0) * 0.92 && size * 1.6 < y1 - y0 && x - width / 2 > 10 && x + width / 2 < W - 10 && y > 18 && y < H - 12 ? { x: Math.round(x), y: Math.round(y + size / 3) } : undefined;
  };
  const inside = mine && !tiny ? place(mine, c.name, 20) : undefined;
  const [, [right]] = mine && own ? path.bounds(mainPiece(mine, path)) : [[0, 0], [W / 2, 0]];
  const own20 = c.name.length * 11.5;
  const beside = Math.round(Math.min(W - 14 - own20, Math.max(right!, W / 2 + (tiny ? 24 : 0)) + 12));
  const at = inside ?? { x: beside + own20 / 2, y: H / 2 + 7 };
  const title = `<text x="${Math.round(at.x)}" y="${at.y}" class="own">${escape(c.name)}</text>`;
  // The country's own name comes first. A neighbor's name gives way where the two would touch.
  const labels = near.flatMap((f) => {
    const name = nameOf(f), spot = place(f, name, 14);
    const clash = spot && Math.abs(spot.y - at.y) < 24 && Math.abs(spot.x - at.x) < own20 / 2 + name.length * 4 + 6;
    return spot && !clash ? [`<text x="${spot.x}" y="${spot.y}">${escape(name)}</text>`] : [];
  }).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><title>Map locating ${escape(c.name)}</title>`
    + `<style>text{font:500 14px "IBM Plex Sans","Helvetica Neue",Arial,sans-serif;fill:#4a4a4a;text-anchor:middle;paint-order:stroke;stroke:#dcd8cf;stroke-width:3px;stroke-linejoin:round}.own{font-size:20px;font-weight:600;fill:${inside ? "#fff" : "#1a1a1a"};stroke:${inside ? "#1a1a1a" : "#f2efe9"};stroke-width:4px}@media(max-width:260px){text{display:none}}</style>`
    + `<rect width="${W}" height="${H}" fill="#f2efe9"/><path d="${grid}" fill="none" stroke="#1a1a1a" stroke-opacity=".07"/><path d="${near.map((f) => path(f)).join("")}" fill="#dcd8cf" stroke="#f2efe9"/>`
    + (own ? `<path d="${own}" fill="#1a1a1a"/>` : "")
    + (tiny ? `<circle cx="${W / 2}" cy="${H / 2}" r="22" fill="none" stroke="#1a1a1a" stroke-width="3"/><circle cx="${W / 2}" cy="${H / 2}" r="5" fill="#1a1a1a"/>` : "")
    + `${labels}${title}</svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=604800" } });
}
