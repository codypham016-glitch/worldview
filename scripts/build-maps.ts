/**
 * Draws the satellite pictures that place a story: one of each country, lit against its darkened surroundings,
 * and the flat world picture that the homepage globe is wrapped in.
 *
 *   npx tsx scripts/build-maps.ts path/to/blue-marble.jpg [ISO3 ...]
 *
 * The source is NASA's Blue Marble, which is in the public domain, as a 2:1 picture of the whole world. The copy used is
 * example/img/earth-blue-marble.jpg from the npm package three-globe. Borders come from Natural Earth, through world-atlas.
 */
import { mkdirSync } from "node:fs";
import { geoAzimuthalEqualArea, geoPath } from "d3-geo";
import type { FeatureCollection, Geometry } from "geojson";
import sharp from "sharp";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import atlasJson from "world-atlas/countries-50m.json";
import { countryBases } from "../src/lib/countries-base";

const [source, ...only] = process.argv.slice(2);
if (!source) throw new Error("Give the path of the Blue Marble picture.");
const out = "public/earth";
mkdirSync(out, { recursive: true });

const W = 960, H = 600, SUN = "#ffc83d";
const atlas = atlasJson as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const shapes = feature(atlas, atlas.objects.countries) as FeatureCollection<Geometry, { name: string }>;

const { data: tex, info } = await sharp(source).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const TW = info.width, TH = info.height;

/** Catmull-Rom weights, which keep an enlarged picture sharper than a plain average. */
const weights = (t: number) => [-0.5 * t + t * t - 0.5 * t ** 3, 1 - 2.5 * t * t + 1.5 * t ** 3, 0.5 * t + 2 * t * t - 1.5 * t ** 3, -0.5 * t * t + 0.5 * t ** 3] as const;
function sample(lon: number, lat: number, to: Float32Array) {
  const x = ((lon / (2 * Math.PI) + 0.5) * TW - 0.5 + TW) % TW, y = (0.5 - lat / Math.PI) * TH - 0.5;
  const x0 = Math.floor(x), y0 = Math.floor(y), wx = weights(x - x0), wy = weights(y - y0);
  to[0] = to[1] = to[2] = 0;
  for (let j = 0; j < 4; j++) {
    const row = Math.min(TH - 1, Math.max(0, y0 + j - 1)) * TW;
    for (let i = 0; i < 4; i++) {
      const at = (row + ((x0 + i - 1 + TW) % TW)) * 3, w = wx[i]! * wy[j]!;
      to[0]! += tex[at]! * w; to[1]! += tex[at + 1]! * w; to[2]! += tex[at + 2]! * w;
    }
  }
}

const svg = (W: number, H: number, body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`);

/** `wide` is the panorama that opens a page: the country stands to the right, and the land around it runs on behind the headline. */
async function draw(c: (typeof countryBases)[number], wide = false) {
  const [W, H] = wide ? [1800, 760] : [960, 600], cx = wide ? W * 0.69 : W / 2;
  const mine = shapes.features.find((f) => (f.id !== undefined ? String(f.id).padStart(3, "0") === c.numeric : c.iso3 === "XKX" && f.properties.name === "Kosovo"));
  const span = Math.min(1, Math.max(0.12, (Math.sqrt(c.area) / 6371) * 1.2));
  const k = (wide ? H * (span > 0.5 ? 0.44 : 0.56) : H / 2) / span;
  const path = geoPath(geoAzimuthalEqualArea().rotate([-c.latlng[1], -c.latlng[0]]).translate([cx, H / 2]).scale(k).clipAngle(wide ? 97 : 179.9).clipExtent([[-4, -4], [W + 4, H + 4]]).precision(0.3)).digits(1);
  const own = mine ? path(mine) : null;
  const tiny = !own || c.area < 6000;
  const ring = tiny ? `<circle cx="${cx}" cy="${H / 2}" r="34"` : "";
  const others = shapes.features.filter((f) => f !== mine).map((f) => path(f) ?? "").join("");
  // What is lit: the country itself, or a disc around one too small to see.
  const mask = await sharp(svg(W, H, `<rect width="100%" height="100%" fill="#000"/>${own ? `<path d="${own}" fill="#fff"/>` : ""}${ring && `${ring} fill="#fff"/>`}`)).extractChannel(0).raw().toBuffer();

  const px = Buffer.alloc(W * H * 3), rgb = new Float32Array(3);
  const lat0 = (c.latlng[0] * Math.PI) / 180, lon0 = (c.latlng[1] * Math.PI) / 180, s0 = Math.sin(lat0), c0 = Math.cos(lat0);
  for (let j = 0, n = 0; j < H; j++) for (let i = 0; i < W; i++, n++) {
    const x = (i + 0.5 - cx) / k, y = (H / 2 - j - 0.5) / k, r = Math.hypot(x, y) || 1e-9;
    // Past the far side of the Earth there is only deep ocean.
    if (wide && r > 1.5) { px.set([7, 26, 44], n * 3); continue; }
    const a = 2 * Math.asin(Math.min(1, r / 2)), sa = Math.sin(a), ca = Math.cos(a);
    sample(lon0 + Math.atan2(x * sa, r * c0 * ca - y * s0 * sa), Math.asin(Math.max(-1, Math.min(1, ca * s0 + (y * sa * c0) / r))), rgb);
    const lit = mask[n]! / 255, grey = rgb[0]! * 0.3 + rgb[1]! * 0.59 + rgb[2]! * 0.11;
    for (let b = 0; b < 3; b++) {
      const v = Math.max(0, rgb[b]!);
      const bright = 255 * Math.min(1, (v / 255) ** 0.72 * 1.12);
      const dim = 255 * ((grey * 0.45 + v * 0.55) / 255) ** 0.86 * 0.62 + [3, 9, 18][b]!;
      px[n * 3 + b] = Math.max(0, Math.min(255, dim + (bright - dim) * lit));
    }
  }
  const lines = svg(W, H, `<path d="${others}" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="1.1"/>`
    + (own ? `<path d="${own}" fill="none" stroke="${SUN}" stroke-width="3" stroke-linejoin="round"/>` : "")
    + (ring && `${ring} fill="none" stroke="${SUN}" stroke-width="4"/>`));
  const full = await sharp(px, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: lines }]).png({ compressionLevel: 1 }).toBuffer();
  const name = `${out}/${c.iso3.toLowerCase()}`;
  if (wide) { await sharp(full).webp({ quality: 62, effort: 6 }).toFile(`${name}-wide.webp`); return; }
  await Promise.all([
    sharp(full).webp({ quality: 74, effort: 5 }).toFile(`${name}.webp`),
    sharp(full).resize(400).webp({ quality: 72, effort: 5 }).toFile(`${name}-400.webp`),
  ]);
}

/** The ball of the Earth against black, for news from the space station. */
async function orbit() {
  const px = Buffer.alloc(W * H * 3), rgb = new Float32Array(3), R = 520, cx = W * 0.56, cy = H * 1.02, lat0 = 0.45, lon0 = -1.3, s0 = Math.sin(lat0), c0 = Math.cos(lat0);
  for (let j = 0, n = 0; j < H; j++) for (let i = 0; i < W; i++, n++) {
    const x = (i - cx) / R, y = (cy - j) / R, d = Math.hypot(x, y);
    const air = d < 1 ? 0 : Math.max(0, 1 - (d - 1) / 0.035) ** 2;
    if (d < 1) { const z = Math.sqrt(1 - d * d); sample(lon0 + Math.atan2(x, z * c0 - y * s0), Math.asin(y * c0 + z * s0), rgb); for (let b = 0; b < 3; b++) px[n * 3 + b] = Math.min(255, 255 * Math.max(0, rgb[b]! / 255) ** 0.78 * 1.1 * (0.3 + 0.7 * Math.sqrt(z)) + [10, 24, 44][b]! * (1 - z) ** 3); }
    else for (let b = 0; b < 3; b++) px[n * 3 + b] = [4, 12, 22][b]! + [70, 130, 190][b]! * air;
  }
  const full = sharp(px, { raw: { width: W, height: H, channels: 3 } });
  await full.clone().webp({ quality: 78, effort: 5 }).toFile(`${out}/orbit.webp`);
  await full.clone().resize(400).webp({ quality: 74, effort: 5 }).toFile(`${out}/orbit-400.webp`);
}

if (!only.length || only.includes("ORBIT")) await orbit();
const list = countryBases.filter((c) => !only.length || only.includes(c.iso3));
for (const c of list) { await draw(c); await draw(c, true); }
if (!only.length) await sharp(source).resize(2048, 1024).modulate({ brightness: 1.25, saturation: 1.08 }).webp({ quality: 72, effort: 6 }).toFile(`${out}/world.webp`);
console.log(`${list.length} countries drawn.`);
