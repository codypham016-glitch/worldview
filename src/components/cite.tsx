"use client";
import { useEffect, useRef, useState } from "react";
import { cite, toHtml, toPlain, type CiteSource, type Part, type Style } from "@/lib/cite";
import { CITE } from "@/content/promise";

export interface CiteItem { source: CiteSource;
  /** Shown above the citation when the panel lists several, such as the publisher's name. */
  label?: string }

async function copy(list: Part[][]): Promise<boolean> {
  const plain = list.map(toPlain).join("\n\n"), html = list.map(toHtml).join("<br><br>");
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([plain], { type: "text/plain" }), "text/html": new Blob([html], { type: "text/html" }) })]);
    } else await navigator.clipboard.writeText(plain);
    return true;
  } catch {
    try { await navigator.clipboard.writeText(plain); return true; } catch { return false; }
  }
}

const Citation = ({ parts }: { parts: Part[] }) => <>{parts.map((p, n) => (p.italic ? <i key={n}>{p.text}</i> : <span key={n}>{p.text}</span>))}</>;

function CopyButton({ list, label, what }: { list: Part[][]; label: string; what: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  useEffect(() => { if (state === "idle") return; const t = setTimeout(() => setState("idle"), 2000); return () => clearTimeout(t); }, [state]);
  return (
    <>
      <button type="button" className="btn quiet sm" onClick={async () => setState((await copy(list)) ? "done" : "failed")}>
        {state === "done" ? CITE.copied : label}<span className="sr"> {what}</span>
      </button>
      <span className="sr" role="status">{state === "done" ? `${what} copied` : state === "failed" ? "Copying was blocked. Select the text and copy it instead." : ""}</span>
    </>
  );
}

/**
 * A Cite button that opens MLA 9 and APA 7 citations with copy buttons. Works by keyboard, and Escape closes it.
 * The access date is the reader's own today, worked out when the panel opens.
 */
export function CiteButton({ items, label = CITE.button, what = "citation", quiet }: { items: CiteItem[]; label?: string;
  /** Read by screen readers after the button's label, such as the publisher's name. */
  what?: string;
  /** A small text-style button, for rows and charts. */
  quiet?: boolean }) {
  const box = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<Style>("mla");
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (e.target instanceof Node && !box.current?.contains(e.target)) box.current?.removeAttribute("open"); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  if (!items.length) return null;
  const list = today ? items.map((x) => cite(x.source, style, today)) : [];
  return (
    <details
      ref={box} className={`cite${quiet ? " quiet" : ""}`}
      onToggle={(e) => { const now = e.currentTarget.open; setOpen(now); if (now) setToday(new Date()); }}
      onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); box.current?.removeAttribute("open"); box.current?.querySelector("summary")?.focus(); } }}
    >
      <summary className={quiet ? "cite-link" : "btn quiet sm"}>{label}<span className="sr"> {what}</span></summary>
      {open && (
        <div className="cite-panel">
          <div className="cite-styles" role="group" aria-label={CITE.styleGroup}>
            {(["mla", "apa"] as const).map((s) => <button key={s} type="button" className="chip" aria-pressed={style === s} onClick={() => setStyle(s)}>{CITE.styles[s]}</button>)}
          </div>
          <ol className="cite-list">
            {list.map((parts, n) => (
              <li key={n}>
                {items[n]!.label && <p className="cite-label">{items[n]!.label}</p>}
                <p className="cite-text"><Citation parts={parts} /></p>
                <CopyButton list={[parts]} label={CITE.copy} what={`${CITE.styles[style]} citation${items[n]!.label ? ` for ${items[n]!.label}` : ""}`} />
              </li>
            ))}
          </ol>
          {list.length > 1 && <div className="row"><CopyButton list={list} label={CITE.copyAll} what={`all ${list.length} ${CITE.styles[style]} citations`} /></div>}
          <p className="cite-note">{CITE.note}</p>
        </div>
      )}
    </details>
  );
}
