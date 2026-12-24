"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "./icons";
import { SearchBox } from "./search-box";

const NAV: [label: string, href: string][] = [
  ["Home", "/"], ["Live", "/live"], ["Explore", "/explore"], ["History", "/history"], ["World map", "/map"], ["Research", "/research"], ["Following", "/following"], ["Saved", "/saved"],
];
export interface HeaderSubject { slug: string; name: string; short: string; topics: { slug: string; name: string }[] }
type Panel = "menu" | "search" | "explore";
const subscribe = (cb: () => void) => { const o = new MutationObserver(cb); o.observe(document.documentElement, { attributeFilter: ["data-theme"] }); return () => o.disconnect(); };

function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === "dark", () => true);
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
  const here = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`) || (href === "/map" && path.startsWith("/country")) || (href === "/explore" && (path === "/elections" || path === "/economy" || path.startsWith("/profiles"))));
  const current = (href: string) => (here(href) ? ("page" as const) : undefined);
  const opener = (id: Panel, controls: string) => ({ ref: (el: HTMLButtonElement | null) => { openers.current[id] = el; }, type: "button" as const, "aria-expanded": panel === id, "aria-controls": controls, onClick: () => setPanel(panel === id ? null : id) });

  return (
    <header className="site-header on-navy" ref={header}>
      <div className="wrap bar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link className="brand" href="/"><img src="/brand/worldview-logo.webp" alt="Worldview home" width={560} height={143} fetchPriority="high" /></Link>
        <nav className="main-nav" aria-label="Main">
          <ul>
            {NAV.map(([label, href]) => (
              <li key={href}>
                {href === "/explore"
                  ? <button className="nav-link" aria-current={here(href) ? "true" : undefined} {...opener("explore", "site-explore")}>{label}<Icon name="chevron" size={16} /></button>
                  : <Link className="nav-link" href={href} aria-current={current(href)}>{label}</Link>}
              </li>
            ))}
          </ul>
        </nav>
        <div className="bar-tools">
          <button className="icon-btn" aria-label="Search" {...opener("search", "site-search")}><Icon name={panel === "search" ? "close" : "search"} /><span className="label" aria-hidden="true">Search</span></button>
          <ThemeToggle />
          <button className="icon-btn menu-btn" aria-label="Menu" {...opener("menu", "site-menu")}><Icon name={panel === "menu" ? "close" : "menu"} /></button>
        </div>
      </div>
      <div id="site-search" className="sheet" hidden={panel !== "search"} style={{ overflow: "visible" }}>
        {panel === "search" && <div className="wrap" style={{ paddingBlock: 20 }}><SearchBox autoFocus onNavigate={() => setPanel(null)} /></div>}
      </div>
      <nav id="site-explore" className="sheet" aria-label="Subjects" hidden={panel !== "explore"}>
        <div className="wrap">
          <div className="explore-menu">
            {subjects.map((s) => (
              <div key={s.slug}>
                <h2><Link href={`/explore/${s.slug}`} aria-current={current(`/explore/${s.slug}`)}>{s.name}</Link></h2>
                <ul>{s.topics.map((t) => <li key={t.slug}><Link href={`/explore/${s.slug}/${t.slug}`}>{t.name}</Link></li>)}</ul>
              </div>
            ))}
          </div>
          <p className="explore-all"><Link href="/explore">All subjects and topics</Link><Link href="/elections">Election center</Link><Link href="/economy">US economy</Link><Link href="/profiles">People and organizations</Link></p>
        </div>
      </nav>
      <nav id="site-menu" className="sheet mobile-menu" aria-label="Menu" hidden={panel !== "menu"}>
        <div className="wrap">
          <ul>{NAV.map(([label, href]) => <li key={href}><Link href={href} aria-current={current(href)}>{label}</Link></li>)}</ul>
          <h2>Subjects</h2>
          <ul>{subjects.map((s) => <li key={s.slug}><Link href={`/explore/${s.slug}`} aria-current={current(`/explore/${s.slug}`)}>{s.short}</Link></li>)}</ul>
        </div>
      </nav>
    </header>
  );
}
