"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import { geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath, type GeoProjection } from "d3-geo";
import { isoOf, loadShapes, type Place, type Shapes } from "./geo";

export interface NewsPlace extends Place { count: number; headline?: { title: string; href: string; source: string } }

/** A darker shade means named more often, on the same scale as the world map. */
const heat = (share: number) => (share > 0.66 ? "--s6" : share > 0.33 ? "--s5" : share > 0.12 ? "--s4" : "--s3");

/**
 * Turns to whichever country the reader points at in the list. It never spins on its own.
 * The list beside it holds the same information, so the canvas is hidden from screen readers.
 */
export function Globe({ places, others, days, latest }: { places: NewsPlace[]; others: Place[]; days: number; latest: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const turnTo = useRef<(iso?: string) => void>(() => {});
  const router = useRouter();
  const all = useMemo(() => [...places, ...others], [places, others]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const counts = new Map(places.map((p) => [p.iso3, p.count]));
    const max = Math.max(1, ...counts.values());
    const byNumeric = new Map(all.map((p) => [p.numeric, p.iso3]));
    const info = new Map(all.map((p) => [p.iso3, p]));
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = places[0];
    let shapes: Shapes | undefined;
    let size = 0, frame = 0, focus = top?.iso3, stop = false;
    let spin: [number, number] = top ? [-top.at[1], -Math.max(-35, Math.min(35, top.at[0]))] : [-10, -20];
    const projection: GeoProjection = geoOrthographic().clipAngle(90).precision(0.4);
    const path = geoPath(projection, ctx);
    const grid = geoGraticule10();

    const styles = getComputedStyle(document.documentElement);
    const color = (name: string) => styles.getPropertyValue(name).trim();
    const draw = () => {
      if (!size) return;
      const sea = color("--surface"), ink = color("--text");
      const c = size / 2;
      projection.translate([c, c]).scale(size * 0.485).rotate([spin[0], spin[1]]);
      ctx.clearRect(0, 0, size, size);
      ctx.beginPath(); path({ type: "Sphere" }); ctx.fillStyle = sea; ctx.fill();
      ctx.beginPath(); path(grid); ctx.strokeStyle = color("--grid"); ctx.lineWidth = 0.7; ctx.stroke();
      for (const f of shapes?.features ?? []) {
        const iso = isoOf(f, byNumeric);
        const n = iso ? counts.get(iso) : undefined;
        ctx.beginPath(); path(f);
        ctx.fillStyle = n ? color(heat(n / max)) : color("--land");
        ctx.fill();
        ctx.strokeStyle = iso && iso === focus ? ink : sea;
        ctx.lineWidth = iso && iso === focus ? 1.8 : 0.6;
        ctx.stroke();
      }
      ctx.beginPath(); path({ type: "Sphere" }); ctx.strokeStyle = color("--text-muted"); ctx.lineWidth = 1; ctx.stroke();
      const f = focus ? info.get(focus) : undefined;
      const point = f && geoDistance([f.at[1], f.at[0]], [-spin[0], -spin[1]]) < 1.35 ? projection([f.at[1], f.at[0]]) : null;
      if (f && point) {
        const n = counts.get(f.iso3);
        const text = n ? `${f.name}, ${n} ${n === 1 ? "story" : "stories"}` : f.name;
        ctx.font = `600 14px "IBM Plex Sans Variable", sans-serif`;
        const w = ctx.measureText(text).width + 20;
        const x = Math.max(4, Math.min(size - w - 4, point[0] - w / 2)), y = Math.max(4, point[1] - 44);
        ctx.beginPath(); ctx.moveTo(point[0], point[1]); ctx.lineTo(point[0], y + 28); ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.beginPath(); ctx.arc(point[0], point[1], 3.5, 0, 7); ctx.fillStyle = ink; ctx.fill();
        ctx.beginPath(); ctx.rect(x, y, w, 28); ctx.fill();
        ctx.fillStyle = color("--bg"); ctx.textBaseline = "middle"; ctx.fillText(text, x + 10, y + 15);
      }
    };
    const glide = (target: [number, number], ms: number) => {
      cancelAnimationFrame(frame);
      if (calm) { spin = target; draw(); return; }
      const from = spin, start = performance.now();
      const turn = ((((target[0] - from[0]) % 360) + 540) % 360) - 180;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / ms), e = 1 - (1 - t) ** 3;
        spin = [from[0] + turn * e, from[1] + (target[1] - from[1]) * e];
        draw();
        if (t < 1 && !stop) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    turnTo.current = (iso) => {
      const p = iso ? info.get(iso) : top;
      if (!p) return;
      focus = p.iso3;
      glide([-p.at[1], -Math.max(-40, Math.min(40, p.at[0]))], 700);
    };

    const ro = new ResizeObserver(([e]) => {
      size = e!.contentRect.width;
      const dpr = Math.min(2, devicePixelRatio || 1);
      el.width = el.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    });
    ro.observe(el);
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    loadShapes("countries-110m", "countries").then((s) => { if (stop) return; shapes = s; draw(); turnTo.current(); }, () => {});

    let drag: { x: number; y: number; from: [number, number]; moved: boolean } | undefined;
    const under = (e: PointerEvent) => {
      const at = projection.invert?.([e.offsetX, e.offsetY]);
      const R = projection.scale();
      if (!at || Math.hypot(e.offsetX - size / 2, e.offsetY - size / 2) > R) return undefined;
      const f = shapes?.features.find((x) => geoContains(x, at));
      return f && isoOf(f, byNumeric);
    };
    const down = (e: PointerEvent) => { cancelAnimationFrame(frame); drag = { x: e.clientX, y: e.clientY, from: spin, moved: false }; el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.hypot(dx, dy) > 4) drag.moved = true;
        spin = [drag.from[0] + dx * 0.32, Math.max(-65, Math.min(65, drag.from[1] - dy * 0.32))];
        draw();
      } else if (e.pointerType === "mouse") {
        const iso = under(e);
        if (iso && iso !== focus) { focus = iso; draw(); }
      }
    };
    const up = (e: PointerEvent) => {
      const click = drag && !drag.moved;
      drag = undefined;
      const iso = click ? under(e) : undefined;
      if (iso) router.push(`/country/${iso.toLowerCase()}`);
    };
    const cancel = () => { drag = undefined; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", cancel);
    return () => {
      stop = true; cancelAnimationFrame(frame); ro.disconnect(); theme.disconnect();
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", cancel);
    };
  }, [all, places, router]);

  return (
    <div className="world">
      <canvas ref={canvas} aria-hidden="true" />
      <div>
      <p className="world-label" id="most-covered">Most covered this week</p>
      <ol aria-labelledby="most-covered" title={`${days} days to ${latest}`}>
        {places.slice(0, 6).map((p) => (
          <li key={p.iso3} onPointerEnter={() => turnTo.current(p.iso3)}>
            <Link className="place" href={`/country/${p.iso3.toLowerCase()}`} onFocus={() => turnTo.current(p.iso3)}>{p.name}</Link>
            {p.headline ? <Link className="what" href={p.headline.href} onFocus={() => turnTo.current(p.iso3)}>{p.headline.title}<small>{p.headline.source}</small></Link> : <span />}
            <span className="n">{p.count} {p.count === 1 ? "story" : "stories"}</span>
          </li>
        ))}
      </ol>
      </div>
    </div>
  );
}
