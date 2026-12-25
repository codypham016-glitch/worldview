"use client";
import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon } from "./icons";

const QUERY = "(prefers-reduced-motion: reduce)";
const watch = (cb: () => void) => { const m = matchMedia(QUERY); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
/** False on the server too, so nothing moves before the page is ready. */
const useMotion = () => useSyncExternalStore(watch, () => !matchMedia(QUERY).matches, () => false);

/**
 * Shows one story at a time and moves on by itself. It waits while the reader points at it or moves through it with the
 * keyboard, and stops for good once they choose a story, press pause or ask their device for less motion.
 * The timer is the bar's own animation, so what the bar shows is always what will happen.
 */
export function Rotator({ slides, label }: { slides: { key: string; title: string; content: ReactNode }[]; label: string }) {
  const [at, setAt] = useState(0), [stopped, setStopped] = useState(false);
  const motion = useMotion(), playing = motion && !stopped, n = slides.length;
  const touch = useRef<{ x: number; y: number } | undefined>(undefined);
  const show = (i: number) => { setAt((i + n) % n); setStopped(true); };
  return (
    <section className="rotator" aria-roledescription="carousel" aria-label={label} data-playing={playing}>
      <div className="slides" aria-live={playing ? "off" : "polite"}
        onTouchStart={(e) => { const t = e.touches[0]!; touch.current = { x: t.clientX, y: t.clientY }; }}
        onTouchEnd={(e) => {
          const from = touch.current, t = e.changedTouches[0]!;
          touch.current = undefined;
          if (!from) return;
          const dx = t.clientX - from.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(t.clientY - from.y)) show(at + (dx < 0 ? 1 : -1));
        }}>
        {slides.map((s, i) => <div key={s.key} className="slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`} data-on={i === at} inert={i !== at}>{s.content}</div>)}
      </div>
      <div className="wrap rotator-bar">
        <div role="group" aria-label="Choose a story">
          <button type="button" className="icon-btn turn-back" aria-label="Previous story" onClick={() => show(at - 1)}><Icon name="chevron" /></button>
          {slides.map((s, i) => (
            <button type="button" key={s.key} className="tick" aria-label={`Story ${i + 1}: ${s.title}`} aria-current={i === at ? "true" : undefined} onClick={() => show(i)}>
              <i><b key={`${at}-${playing}`} onAnimationEnd={() => { if (i === at && playing) setAt((at + 1) % n); }} /></i>
            </button>
          ))}
          <button type="button" className="icon-btn turn-on" aria-label="Next story" onClick={() => show(at + 1)}><Icon name="chevron" /></button>
          {motion && <button type="button" className="icon-btn" aria-label={playing ? "Pause the rotation" : "Rotate the stories"} onClick={() => setStopped(playing)}><Icon name={playing ? "pause" : "play"} /></button>}
        </div>
      </div>
    </section>
  );
}
