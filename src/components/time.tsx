"use client";
import { useSyncExternalStore } from "react";
import { formatDate, formatDateTime } from "@/lib/format";

const tick = (cb: () => void) => { const t = setInterval(cb, 60_000); return () => clearInterval(t); };
const minute = () => Math.floor(Date.now() / 60_000);

/** The exact time in the page itself, then "2 hours ago" once the reader's own clock is known. */
export function Time({ iso, prefix = "" }: { iso: string; prefix?: string }) {
  const now = useSyncExternalStore(tick, minute, () => 0);
  if (iso.length <= 10) return <time dateTime={iso}>{prefix}{formatDate(iso, true)}</time>;
  const exact = formatDateTime(iso);
  const age = now ? now - Math.floor(Date.parse(iso) / 60_000) : Infinity;
  const relative = age < 1 ? "just now" : age < 60 ? `${age} min ago` : age < 1440 ? `${Math.floor(age / 60)} hr ago` : exact;
  return <time dateTime={iso} title={exact}>{prefix}{relative}</time>;
}
