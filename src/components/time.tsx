"use client";
import { useSyncExternalStore } from "react";
import { formatDate, formatDateTime, localClock, localDay } from "@/lib/format";

const tick = (cb: () => void) => { const t = setInterval(cb, 60_000); return () => clearInterval(t); };
const minute = () => Math.floor(Date.now() / 60_000);
const still = () => () => {};
/** False in the page the server sends, true once the reader's own time zone is known. */
const useLocal = () => useSyncExternalStore(still, () => true, () => false);
const local = (iso: string) => { const d = new Date(iso); return `${localDay(d)}, ${localClock(d)}`; };

/** "3 hr ago" for the past day, then the date and time. Both use the reader's own clock. */
export function Time({ iso, prefix = "" }: { iso: string; prefix?: string }) {
  const now = useSyncExternalStore(tick, minute, () => 0);
  if (iso.length <= 10) return <time dateTime={iso}>{prefix}{formatDate(iso)}</time>;
  const exact = now ? local(iso) : formatDateTime(iso);
  const age = now ? now - Math.floor(Date.parse(iso) / 60_000) : Infinity;
  const relative = age < 1 ? "just now" : age < 60 ? `${age} min ago` : age < 1440 ? `${Math.floor(age / 60)} hr ago` : exact;
  return <time dateTime={iso} title={exact}>{prefix}{relative}</time>;
}

/** The time of day alone, for a list already grouped by day, with how long ago it was under it. */
export function Clock({ iso }: { iso: string }) {
  const now = useSyncExternalStore(tick, minute, () => 0), d = new Date(iso);
  const age = now ? now - Math.floor(Date.parse(iso) / 60_000) : Infinity;
  return <><time dateTime={iso} title={now ? local(iso) : formatDateTime(iso)}>{now ? localClock(d) : `${iso.slice(11, 16)} UTC`}</time>{age < 1440 && <span>{age < 1 ? "just now" : age < 60 ? `${age} min ago` : `${Math.floor(age / 60)} hr ago`}</span>}</>;
}

/** The exact moment, in the reader's time zone. */
export function Moment({ iso }: { iso: string }) {
  const ready = useLocal();
  const d = new Date(iso);
  return <time dateTime={iso}>{!ready ? formatDateTime(iso) : local(iso)}</time>;
}

/** The same without the year, for a line that says when a page was updated. */
export function Updated({ iso, word = "Updated" }: { iso: string; word?: string }) {
  const ready = useLocal(), d = new Date(iso);
  return <>{word} <time dateTime={iso}>{(ready ? local(iso) : formatDateTime(iso)).replace(/ \d{4},/, d.getUTCFullYear() === new Date().getUTCFullYear() ? "," : "$&")}</time></>;
}

/** Says when figures were read, and whether they are a stored copy standing in for a source that did not answer. */
export const ReadingNote = ({ iso, saved, source = "The source" }: { iso: string; saved?: boolean; source?: string }) => (saved ? <>{source} did not answer at the last check, so this is the copy saved <Moment iso={iso} /></> : <>Checked <Moment iso={iso} /></>);
