"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "./icons";
import { MAIN_SEARCH } from "@/content/promise";
import { SearchBox } from "./search-box";

type Entry = [label: string, href: string];
/** Pages under Topics that are not one of the five subjects. */
const REFERENCE: Entry[] = [["Timelines", "/history"], ["People and organizations", "/profiles"], ["Elections", "/elections"], ["All topics", "/explore"]];
/** The main sections, each with the start of every address that belongs to it. Topics opens a menu of the subjects. */
const NAV: [...Entry, within: string[]][] = [
  ["News", "/live", ["/story", "/event", "/developing"]],
  ["Topics", "/explore", ["/history", "/profiles", "/elections"]],
  ["Countries", "/map", ["/country"]],
  ["Data", "/research", ["/economy"]],
];
const KEPT: Entry[] = [["Following", "/following"], ["Saved", "/saved"]];
/** Starting points shown under the empty search field. */
const TRY = ["Ukraine", "Inflation", "Supreme Court", "How do large language models work?"];
export interface HeaderSubject { slug: string; name: string }
type Panel = "menu" | "search" | "topics" | "kept";
const subscribe = (cb: () => void) => { const o = new MutationObserver(cb); o.observe(document.documentElement, { attributeFilter: ["data-theme"] }); return () => o.disconnect(); };

function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === "dark", () => false);
  return (
    <button type="button" className="icon-btn" aria-label={dark ? "Use light theme" : "Use dark theme"} onClick={() => {
      const next = dark ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("worldview.theme", next); } catch { /* the choice lasts for this visit only */ }
    }}><Icon name={dark ? "sun" : "moon"} /></button>
  );
}

export function SiteHeader({ subjects }: { subjects: HeaderSubject[] }) {
  const path = usePathname();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [lastPath, setLastPath] = useState(path);
  const header = useRef<HTMLElement>(null);
  const openers = useRef<Partial<Record<Panel, HTMLButtonElement | null>>>({});
  if (path !== lastPath) { setLastPath(path); setPanel(null); }
  useEffect(() => {
    if (!panel) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { openers.current[panel]?.focus(); setPanel(null); } };
    const away = (e: Event) => { if (e.target instanceof Node && !header.current?.contains(e.target)) setPanel(null); };
    document.addEventListener("keydown", esc);
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => { document.removeEventListener("keydown", esc); document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); };
  }, [panel]);
  const inside = (href: string) => path === href || (href !== "/" && path.startsWith(`${href}/`));
  /** "page" on the page itself, "true" anywhere else in its section. */
  const current = (href: string, within: string[] = []) => (path === href ? ("page" as const) : inside(href) || within.some(inside) ? ("true" as const) : undefined);
  const opener = (id: Panel, controls: string) => ({ ref: (el: HTMLButtonElement | null) => { openers.current[id] = el; }, type: "button" as const, "aria-expanded": panel === id, "aria-controls": controls, onClick: () => setPanel(panel === id ? null : id) });

  const link = ([label, href]: Entry) => <li key={href}><Link href={href} aria-current={current(href)}>{label}</Link></li>;

  return (
    <header className="site-header" ref={header}>
      <div className="wrap bar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link className="brand wordmark" href="/" aria-label="Worldview home"><img src="/brand/globe.webp" alt="" width={32} height={32} />Worldview</Link>
        <nav className="main-nav" aria-label="Main">
          <ul>
            {NAV.map(([label, href, within]) => (
              <li key={href}>
                {href === "/explore" ? (
                  <>
                    <button className="nav-link" aria-current={current(href, within) && "true"} {...opener("topics", "site-topics")}>{label}<Icon name="chevron" size={16} /></button>
                    <div id="site-topics" className="popover" hidden={panel !== "topics"}>
                      <ul>{subjects.map((s) => link([s.name, `/explore/${s.slug}`]))}</ul>
                      <ul>{REFERENCE.map(link)}</ul>
                    </div>
                  </>
                ) : <Link className="nav-link" href={href} aria-current={current(href, within)}>{label}</Link>}
              </li>
            ))}
          </ul>
        </nav>
        <div className="bar-tools">
          <button className="icon-btn" aria-label="Search" {...opener("search", "site-search")}><Icon name={panel === "search" ? "close" : "search"} /></button>
          <div className="kept">
            <button className="icon-btn" aria-label="Following and saved" aria-current={KEPT.some(([, href]) => inside(href)) ? "true" : undefined} {...opener("kept", "site-kept")}><Icon name="bookmark" /></button>
            <div id="site-kept" className="popover end" hidden={panel !== "kept"}><ul>{KEPT.map(link)}</ul></div>
          </div>
          <ThemeToggle />
          <button className="icon-btn menu-btn" aria-label="Menu" {...opener("menu", "site-menu")}><Icon name={panel === "menu" ? "close" : "menu"} /></button>
        </div>
      </div>
      <div id="site-search" className="sheet search-sheet" hidden={panel !== "search"}>
        {panel === "search" && (
          <div className="wrap">
            <SearchBox autoFocus label={MAIN_SEARCH.label} placeholder={MAIN_SEARCH.placeholder} onNavigate={() => setPanel(null)} />
            <p>Try {TRY.map((q) => <Link key={q} href={`/search?q=${encodeURIComponent(q)}`} onClick={() => setPanel(null)}>{q}</Link>)}</p>
          </div>
        )}
      </div>
      <nav id="site-menu" className="sheet mobile-menu" aria-label="Menu" hidden={panel !== "menu"}>
        <div className="wrap">
          <ul>{NAV.filter(([, href]) => href !== "/explore").map(([label, href]) => link([label, href]))}{KEPT.map(link)}</ul>
          <h2>Topics</h2>
          <ul>{subjects.map((s) => link([s.name, `/explore/${s.slug}`]))}{REFERENCE.map(link)}</ul>
        </div>
      </nav>
    </header>
  );
}
