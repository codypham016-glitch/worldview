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

/** The exact moment, in the reader's time zone. `clock` leaves the day out when it is today. */
export function Moment({ iso, clock }: { iso: string; clock?: boolean }) {
  const ready = useLocal();
  const d = new Date(iso);
  return <time dateTime={iso}>{!ready ? formatDateTime(iso) : clock && localDay(d) === localDay(new Date()) ? localClock(d) : local(iso)}</time>;
}

/** The same without the year, for a line that says when a page was updated. */
export function Updated({ iso }: { iso: string }) {
  const ready = useLocal(), d = new Date(iso);
  return <>Updated <time dateTime={iso}>{(ready ? local(iso) : formatDateTime(iso)).replace(/ \d{4},/, d.getUTCFullYear() === new Date().getUTCFullYear() ? "," : "$&")}</time></>;
}

/** Today's date where the reader is. */
export function Today({ iso }: { iso: string }) {
  const ready = useLocal();
  return <time dateTime={iso} suppressHydrationWarning>{ready ? localDay(new Date()) : formatDate(iso)}</time>;
}

/** Says when figures were read, and whether they are a stored copy standing in for a source that did not answer. */
export const ReadingNote = ({ iso, saved, source = "The source" }: { iso: string; saved?: boolean; source?: string }) => (saved ? <>{source} did not answer at the last check, so this is the copy saved <Moment iso={iso} /></> : <>Checked <Moment iso={iso} /></>);
