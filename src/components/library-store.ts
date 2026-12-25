"use client";
import { useSyncExternalStore } from "react";

/** Saved pages and followed topics live only in this browser. Nothing is sent to a server until a feed is requested. */
export interface SavedItem { key: string; href: string; title: string; type: string; savedAt: string }
/** "story" is a longer story with its own page. "report" is one event that several newsrooms may still be adding to. */
export type FollowKind = "hub" | "subtopic" | "country" | "profile" | "story" | "report";
export interface FollowItem { key: string; kind: FollowKind; id: string; href: string; title: string }

const KEYS = { saved: "worldview.saved", follows: "worldview.follows" } as const;
type Lists = { saved: SavedItem; follows: FollowItem };
const EMPTY: never[] = [];
const cache = new Map<string, { raw: string | null; value: unknown[] }>();
const listeners = new Set<() => void>();

function read<K extends keyof Lists>(list: K): Lists[K][] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEYS[list]); } catch { return EMPTY; }
  const hit = cache.get(list);
  if (hit && hit.raw === raw) return hit.value as Lists[K][];
  let value: unknown = EMPTY;
  try { value = raw ? JSON.parse(raw) : EMPTY; } catch { value = EMPTY; }
  const items = Array.isArray(value) ? value : EMPTY;
  cache.set(list, { raw, value: items });
  return items as Lists[K][];
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
}
/** Returns false when the browser refuses to store anything, for example in some private windows. */
export function toggle<K extends keyof Lists>(list: K, item: Lists[K]): boolean {
  const items = read(list);
  const next = items.some((x) => x.key === item.key) ? items.filter((x) => x.key !== item.key) : [item, ...items].slice(0, 300);
  try { localStorage.setItem(KEYS[list], JSON.stringify(next)); } catch { return false; }
  listeners.forEach((l) => l());
  return true;
}
export const useList = <K extends keyof Lists>(list: K): Lists[K][] => useSyncExternalStore(subscribe, () => read(list), () => EMPTY);
/** False on the server and until the browser takes over, so pages do not flash an empty state. */
export const useReady = () => useSyncExternalStore(() => () => {}, () => true, () => false);

const SEARCHES = "worldview.searches";
/** The last six searches, newest first. Kept in this browser only. */
export function recentSearches(): string[] {
  try { const list: unknown = JSON.parse(localStorage.getItem(SEARCHES) ?? "[]"); return Array.isArray(list) ? list.filter((x) => typeof x === "string").slice(0, 6) : []; } catch { return []; }
}
export function rememberSearch(q: string) {
  try { localStorage.setItem(SEARCHES, JSON.stringify([q, ...recentSearches().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 6))); } catch { /* a private window keeps none */ }
}
export function forgetSearches() { try { localStorage.removeItem(SEARCHES); } catch { /* nothing was kept */ } }

const VISIT = "worldview.briefing";
/** When the briefing was last opened, and marks this visit. The earlier time is kept for reloads within half an hour. */
export function lastVisit(now = Date.now()): string | undefined {
  try {
    const { at, before } = JSON.parse(localStorage.getItem(VISIT) ?? "{}") as { at?: string; before?: string };
    const again = at && now - Date.parse(at) < 30 * 60_000;
    const earlier = again ? before : at;
    localStorage.setItem(VISIT, JSON.stringify({ at: again ? at : new Date(now).toISOString(), before: earlier }));
    return earlier;
  } catch { return undefined; }
}
