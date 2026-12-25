"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { geoContains, geoDistance, geoOrthographic, geoPath, type GeoProjection } from "d3-geo";
import { isoOf, loadShapes, type Place, type Shapes } from "./geo";

export interface GlobeStory { key: string; href: string; title: string; update: string; date: string; dateLabel: string; iso3?: string }

const SUN = "#ffd05a", RAD = Math.PI / 180;

/** The world picture as raw pixels, read once per visit. */
let world: Promise<ImageData> | undefined;
const loadWorld = () => (world ??= new Promise<ImageData>((done, fail) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    done(g.getImageData(0, 0, c.width, c.height));
  };
  img.onerror = () => { world = undefined; fail(new Error("The satellite picture did not load.")); };
  img.src = "/earth/world.webp";
}));

/** Wraps the flat picture around a sphere seen from one side, `n` pixels wide. */
function wrap(tex: ImageData, n: number, spin: [number, number]): ImageData {
  const out = new ImageData(n, n), px = new Uint32Array(out.data.buffer), src = new Uint32Array(tex.data.buffer);
  const { width: tw, height: th } = tex, r = n / 2, lat0 = -spin[1] * RAD, s0 = Math.sin(lat0), c0 = Math.cos(lat0), turn = -spin[0] / 360 + 0.5;
  for (let j = 0, i = 0; j < n; j++) {
    const y = (r - j - 0.5) / r;
    for (let k = 0; k < n; k++, i++) {
      const x = (k + 0.5 - r) / r, d = x * x + y * y;
      if (d >= 1) continue;
      const z = Math.sqrt(1 - d), lat = Math.asin(y * c0 + z * s0), lon = Math.atan2(x, z * c0 - y * s0);
      let u = lon / (2 * Math.PI) + turn; u -= Math.floor(u);
      const p = src[Math.min(th - 1, ((0.5 - lat / Math.PI) * th) | 0) * tw + Math.min(tw - 1, (u * tw) | 0)]!;
      // The edge falls into shade, as a lit ball does.
      const lit = 0.42 + 0.58 * Math.sqrt(z);
      px[i] = (255 << 24) | (((p >> 16) & 255) * lit) << 16 | (((p >> 8) & 255) * lit) << 8 | ((p & 255) * lit);
    }
  }
  return out;
}

/**
 * The stories still running, on a globe made of satellite pictures. It turns to whichever story the reader points at, and never by itself.
 * The list beside it holds the same information, so the canvas is hidden from screen readers.
 */
export function Globe({ stories, places }: { stories: GlobeStory[]; places: Place[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const turnTo = useRef<(iso?: string) => void>(() => {});
  const router = useRouter();
  const names = new Map(places.map((p) => [p.iso3, p.name]));

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const byNumeric = new Map(places.map((p) => [p.numeric, p.iso3])), info = new Map(places.map((p) => [p.iso3, p]));
    const pins = [...new Set(stories.flatMap((s) => s.iso3 ?? []))].flatMap((iso) => info.get(iso) ?? []);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ball = document.createElement("canvas"), ballCtx = ball.getContext("2d")!;
    let shapes: Shapes | undefined, tex: ImageData | undefined;
    let size = 0, dpr = 1, frame = 0, stop = false, focus = pins[0]?.iso3;
    const facing = (p: Place): [number, number] => [-p.at[1], -Math.max(-40, Math.min(40, p.at[0]))];
    let spin: [number, number] = pins[0] ? facing(pins[0]) : [-20, -20];
    const projection: GeoProjection = geoOrthographic().clipAngle(90).precision(0.4);
    const path = geoPath(projection, ctx);

    const draw = (moving = false) => {
      if (!size) return;
      const c = size / 2, R = size / 2 - 6;
      projection.translate([c, c]).scale(R).rotate([spin[0], spin[1]]);
      ctx.clearRect(0, 0, size, size);
      ctx.beginPath(); ctx.arc(c, c, R, 0, 7); ctx.fillStyle = "#0f2f4d"; ctx.fill();
      if (tex) {
        // Half as fine while it turns, so that it stays smooth on slower devices.
        const n = Math.round(R * 2 * (moving ? 0.6 : dpr));
        ball.width = ball.height = n;
        ballCtx.putImageData(wrap(tex, n, spin), 0, 0);
        ctx.drawImage(ball, c - R, c - R, R * 2, R * 2);
      }
      for (const f of shapes?.features ?? []) {
        const mine = isoOf(f, byNumeric) === focus;
        ctx.beginPath(); path(f);
        if (mine) { ctx.fillStyle = "rgba(255,208,90,.28)"; ctx.fill(); }
        ctx.strokeStyle = mine ? SUN : "rgba(255,255,255,.26)"; ctx.lineWidth = mine ? 2 : 0.6; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(c, c, R + 1, 0, 7); ctx.strokeStyle = "#6fa3c9"; ctx.lineWidth = 1.5; ctx.stroke();
      const seen = (p: Place) => (geoDistance([p.at[1], p.at[0]], [-spin[0], -spin[1]]) < 1.4 ? projection([p.at[1], p.at[0]]) : null);
      for (const p of pins) {
        const at = seen(p);
        if (!at || p.iso3 === focus) continue;
        ctx.beginPath(); ctx.arc(at[0], at[1], 6, 0, 7); ctx.fillStyle = SUN; ctx.fill(); ctx.strokeStyle = "#071a2c"; ctx.lineWidth = 2; ctx.stroke();
      }
      const p = focus ? info.get(focus) : undefined, at = p && seen(p);
      if (p && at) {
        ctx.font = `600 15px "IBM Plex Sans Variable", sans-serif`;
        const w = ctx.measureText(p.name).width + 24, x = Math.max(2, Math.min(size - w - 2, at[0] - w / 2)), y = Math.max(2, at[1] - 52);
        ctx.beginPath(); ctx.moveTo(at[0], at[1]); ctx.lineTo(at[0], y + 30); ctx.strokeStyle = SUN; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(at[0], at[1], 5, 0, 7); ctx.fillStyle = SUN; ctx.fill();
        ctx.fillRect(x, y, w, 32);
        ctx.fillStyle = "#14283a"; ctx.textBaseline = "middle"; ctx.fillText(p.name, x + 12, y + 17);
      }
    };
    const glide = (target: [number, number]) => {
      cancelAnimationFrame(frame);
      if (calm) { spin = target; draw(); return; }
      const from = spin, start = performance.now(), turn = ((((target[0] - from[0]) % 360) + 540) % 360) - 180;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / 700), e = 1 - (1 - t) ** 3;
        spin = [from[0] + turn * e, from[1] + (target[1] - from[1]) * e];
        draw(t < 1);
        if (t < 1 && !stop) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    turnTo.current = (iso) => { const p = iso ? info.get(iso) : undefined; if (p && p.iso3 !== focus) { focus = p.iso3; glide(facing(p)); } };

    const ro = new ResizeObserver(([e]) => {
      size = e!.contentRect.width; dpr = Math.min(2, devicePixelRatio || 1);
      el.width = el.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    });
    ro.observe(el);
    // The picture is only fetched once the globe is about to come into view.
    const near = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      near.disconnect();
      loadShapes("countries-110m", "countries").then((s) => { if (!stop) { shapes = s; draw(); } }, () => {});
      loadWorld().then((t) => { if (!stop) { tex = t; draw(); } }, () => {});
    }, { rootMargin: "600px" });
    near.observe(el);

    let drag: { x: number; y: number; from: [number, number]; moved: boolean } | undefined;
    const under = (e: PointerEvent) => {
      const at = projection.invert?.([e.offsetX, e.offsetY]);
      if (!at || Math.hypot(e.offsetX - size / 2, e.offsetY - size / 2) > projection.scale()) return undefined;
      const f = shapes?.features.find((x) => geoContains(x, at));
      return f && isoOf(f, byNumeric);
    };
    const down = (e: PointerEvent) => { cancelAnimationFrame(frame); drag = { x: e.clientX, y: e.clientY, from: spin, moved: false }; el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.hypot(dx, dy) > 4) drag.moved = true;
        spin = [drag.from[0] + dx * 0.32, Math.max(-65, Math.min(65, drag.from[1] - dy * 0.32))];
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => draw(true));
      } else if (e.pointerType === "mouse") {
        const iso = under(e);
        if (iso && iso !== focus) { focus = iso; draw(); }
      }
    };
    const up = (e: PointerEvent) => {
      const click = drag && !drag.moved;
      drag = undefined;
      cancelAnimationFrame(frame); draw();
      const iso = click ? under(e) : undefined;
      if (iso) router.push(`/country/${iso.toLowerCase()}`);
    };
    const cancel = () => { drag = undefined; draw(); };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", cancel);
    return () => {
      stop = true; cancelAnimationFrame(frame); ro.disconnect(); near.disconnect();
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", cancel);
    };
  }, [stories, places, router]);

  return (
    <div className="globe">
      <canvas ref={canvas} aria-hidden="true" />
      <ol>
        {stories.map((s) => (
          <li key={s.key} onPointerEnter={() => turnTo.current(s.iso3)}>
            <h3 className="headline"><Link href={s.href} onFocus={() => turnTo.current(s.iso3)}>{s.title}</Link></h3>
            <p className="at">{s.iso3 && names.has(s.iso3) && <Link href={`/country/${s.iso3.toLowerCase()}`}>{names.get(s.iso3)}</Link>}<time dateTime={s.date}>{s.dateLabel}</time></p>
            <p className="dek">{s.update}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
