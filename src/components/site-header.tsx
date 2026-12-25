"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "./icons";
import { SearchBox } from "./search-box";

type Entry = [label: string, href: string];
/** The five main sections, each with the start of every address that belongs to it. */
const NAV: [...Entry, within: string[]][] = [
  ["Today", "/", ["/live", "/story", "/event", "/developing"]],
  ["Explore", "/explore", ["/profiles", "/elections"]],
  ["World map", "/map", ["/country"]],
  ["Research", "/research", ["/history", "/economy"]],
  ["Saved", "/saved", ["/following"]],
];
/** Pages one level down, listed in the Explore menu and on phones. */
const MORE: Entry[] = [["Live feed", "/live"], ["History", "/history"], ["People and organizations", "/profiles"], ["Elections", "/elections"], ["US economy", "/economy"], ["Country data", "/research/data"], ["Following", "/following"]];
export interface HeaderSubject { slug: string; name: string; short: string; topics: { slug: string; name: string }[] }
type Panel = "menu" | "search" | "explore";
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

  return (
    <header className="site-header" ref={header}>
      <div className="wrap bar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link className="brand wordmark" href="/" aria-label="Worldview home"><img src="/brand/globe.webp" alt="" width={32} height={32} />Worldview</Link>
        <nav className="main-nav" aria-label="Main">
          <ul>
            {NAV.map(([label, href, within]) => (
              <li key={href}>
                {href === "/explore"
                  ? <button className="nav-link" aria-current={current(href, within) && "true"} {...opener("explore", "site-explore")}>{label}<Icon name="chevron" size={16} /></button>
                  : <Link className="nav-link" href={href} aria-current={current(href, within)}>{label}</Link>}
              </li>
            ))}
          </ul>
        </nav>
        <div className="bar-search"><SearchBox compact key={path} /></div>
        <div className="bar-tools">
          <button className="icon-btn search-btn" aria-label="Search" {...opener("search", "site-search")}><Icon name={panel === "search" ? "close" : "search"} /></button>
          <ThemeToggle />
          <button className="icon-btn menu-btn" aria-label="Menu" {...opener("menu", "site-menu")}><Icon name={panel === "menu" ? "close" : "menu"} /></button>
        </div>
      </div>
      <div id="site-search" className="sheet" hidden={panel !== "search"} style={{ overflow: "visible" }}>
        {panel === "search" && <div className="wrap" style={{ paddingBlock: "var(--sp-24)" }}><SearchBox autoFocus label="Search the whole site" onNavigate={() => setPanel(null)} /></div>}
      </div>
      <nav id="site-explore" className="sheet" aria-label="Explore" hidden={panel !== "explore"}>
        <div className="wrap">
          <div className="explore-menu">
            {subjects.map((s) => (
              <div key={s.slug}>
                <h2><Link href={`/explore/${s.slug}`} aria-current={current(`/explore/${s.slug}`)}>{s.name}</Link></h2>
                <ul>{s.topics.map((t) => <li key={t.slug}><Link href={`/explore/${s.slug}/${t.slug}`}>{t.name}</Link></li>)}</ul>
              </div>
            ))}
          </div>
          <p className="explore-all"><Link href="/explore">All subjects and topics</Link>{MORE.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</p>
        </div>
      </nav>
      <nav id="site-menu" className="sheet mobile-menu" aria-label="Menu" hidden={panel !== "menu"}>
        <div className="wrap">
          <ul>{NAV.map(([label, href]) => <li key={href}><Link href={href} aria-current={current(href)}>{label}</Link></li>)}</ul>
          <h2>News and reference</h2>
          <ul>{MORE.map(([label, href]) => <li key={href}><Link href={href} aria-current={current(href)}>{label}</Link></li>)}</ul>
          <h2>Subjects</h2>
          <ul>{subjects.map((s) => <li key={s.slug}><Link href={`/explore/${s.slug}`} aria-current={current(`/explore/${s.slug}`)}>{s.short}</Link></li>)}</ul>
        </div>
      </nav>
    </header>
  );
}
