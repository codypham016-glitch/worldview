"use client";
import { useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons";

/**
 * Shows one story at a time. It changes only when the reader presses an arrow, picks a story below or swipes.
 * `pictured` says that every story opens with its 2:1 picture, so the arrows can sit on it. Otherwise they join the bar.
 */
export function Rotator({ slides, label, pictured }: { slides: { key: string; title: string; content: ReactNode }[]; label: string; pictured: boolean }) {
  const [at, setAt] = useState(0), n = slides.length;
  const touch = useRef<{ x: number; y: number } | undefined>(undefined);
  const show = (i: number) => setAt((i + n) % n);
  const back = <button type="button" className="turn turn-back" aria-label="Previous story" onClick={() => show(at - 1)}><Icon name="chevron" size={24} /></button>;
  const on = <button type="button" className="turn turn-on" aria-label="Next story" onClick={() => show(at + 1)}><Icon name="chevron" size={24} /></button>;
  return (
    <section className="rotator" aria-roledescription="carousel" aria-label={label}>
      {pictured && <div className="turns" role="group" aria-label="Change story">{back}{on}</div>}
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
      <div className="rotator-bar">
        <div role="group" aria-label="Choose a story">
          {!pictured && back}
          {slides.map((s, i) => <button type="button" key={s.key} className="tick" aria-label={`Story ${i + 1}: ${s.title}`} aria-current={i === at ? "true" : undefined} onClick={() => show(i)}><i /></button>)}
          {!pictured && on}
          <span className="turn-count" aria-hidden="true">{at + 1} of {n}</span>
        </div>
      </div>
    </section>
  );
}
