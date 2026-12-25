"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./icons";
import { recentSearches, rememberSearch } from "./library-store";

export interface Suggestion { title: string; group: string; href: string }

/** Works as an ordinary form without scripts. With them, it suggests pages while the reader types. */
export function SearchBox({ initial = "", autoFocus, onNavigate, label = "Search news, history, countries and data" }: { initial?: string; autoFocus?: boolean; onNavigate?: () => void; label?: string }) {
  const id = useId();
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [options, setOptions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const typed = useRef(false);

  useEffect(() => {
    const q = value.trim();
    if (!typed.current || q.length < 2) return;
    const stop = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal: stop.signal })
        .then((r) => (r.ok ? (r.json() as Promise<Suggestion[]>) : []))
        .then((list) => { setOptions(list); setActive(-1); setOpen(list.length > 0); }, () => {});
    }, 140);
    return () => { clearTimeout(t); stop.abort(); };
  }, [value]);

  const go = (href: string) => { setOpen(false); onNavigate?.(); router.push(href); };
  const shown = open && options.length > 0 && (value.trim().length >= 2 || !value);
  const recall = () => { if (!value) { setOptions(recentSearches().map((q) => ({ title: q, group: "Recent search", href: `/search?q=${encodeURIComponent(q)}` }))); setActive(-1); } setOpen(true); };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { if (shown) { e.stopPropagation(); setOpen(false); } return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!options.length) return;
      e.preventDefault();
      setOpen(true);
      setActive((i) => (e.key === "ArrowDown" ? (i + 1) % options.length : (i <= 0 ? options.length : i) - 1));
    }
    if (e.key === "Enter" && shown && active >= 0) { e.preventDefault(); go(options[active]!.href); }
  };

  return (
    <div className="search">
      <form action="/search" role="search" aria-label={label} onSubmit={(e) => { e.preventDefault(); const q = value.trim(); if (!q) return; rememberSearch(q); go(`/search?q=${encodeURIComponent(q)}`); }}>
        <Icon name="search" size={18} />
        <label className="sr" htmlFor={`${id}-q`}>{label}</label>
        <input
          id={`${id}-q`} name="q" type="search" value={value} autoFocus={autoFocus} autoComplete="off" spellCheck={false} maxLength={160}
          placeholder="Search countries, events, people, topics"
          role="combobox" aria-expanded={shown} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
          onChange={(e) => { typed.current = true; setValue(e.target.value); if (!e.target.value) { setOptions([]); } }} onKeyDown={key} onFocus={recall} onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
        <button type="submit">Search</button>
      </form>
      <ul className="options" id={`${id}-list`} role="listbox" aria-label="Suggestions" hidden={!shown}>
        {options.map((o, i) => (
          <li key={o.href + o.title} id={`${id}-${i}`} role="option" aria-selected={i === active} onPointerDown={(e) => e.preventDefault()} onClick={() => go(o.href)}>
            <span>{o.title}</span><span>{o.group}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
