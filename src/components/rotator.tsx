"use client";
import { useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons";

/**
 * Shows one story at a time. It changes only when the reader presses an arrow, picks a story below or swipes.
 * `pictured` says that every story has a picture, so the arrows can sit on it. Otherwise they stand below the text.
 */
export function Rotator({ slides, label, pictured }: { slides: { key: string; title: string; content: ReactNode }[]; label: string; pictured: boolean }) {
  const [at, setAt] = useState(0), n = slides.length;
  const touch = useRef<{ x: number; y: number } | undefined>(undefined);
  const show = (i: number) => setAt((i + n) % n);
  const back = <button type="button" className="arrow turn-back" aria-label="Previous story" onClick={() => show(at - 1)}><Icon name="chevron" size={24} /></button>;
  const on = <button type="button" className="arrow turn-on" aria-label="Next story" onClick={() => show(at + 1)}><Icon name="chevron" size={24} /></button>;
  return (
    <section className="rotator" data-pictured={pictured} aria-roledescription="carousel" aria-label={label}>
      <div className="slides" aria-live="polite"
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
          {slides.map((s, i) => <button type="button" key={s.key} className="tick" aria-label={`Story ${i + 1}: ${s.title}`} aria-current={i === at ? "true" : undefined} onClick={() => show(i)}><i /></button>)}
          <span className="turn-count" aria-hidden="true">{at + 1} of {n}</span>
          {back}{on}
        </div>
      </div>
    </section>
  );
}
