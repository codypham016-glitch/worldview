"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { CardData } from "@/lib/card";
import { listOf, plural } from "@/lib/format";
import { mergeBriefing, sinceLast, type BriefingItem } from "@/lib/my-briefing";
import { lastVisit, toggle, useList, useReady, type FollowItem, type FollowKind } from "./library-store";
import { Moment, Time } from "./time";

type Result = { cards: CardData[]; error: string | null } | "failed";

/** Reads each followed item once and keeps the answer while the page is open. */
function useResults(items: FollowItem[]): Map<string, Result> {
  const [results, setResults] = useState(new Map<string, Result>());
  const keys = items.map((i) => i.key).join("\n");
  useEffect(() => {
    const stop = new AbortController();
    for (const item of items) {
      if (results.has(item.key)) continue;
      const put = (r: Result) => setResults((all) => new Map(all).set(item.key, r));
      fetch(`/api/feed?${new URLSearchParams({ kind: item.kind, id: item.id })}`, { signal: stop.signal })
        .then((r) => (r.ok ? (r.json() as Promise<Result>) : Promise.reject(new Error(String(r.status))))).then(put)
        .catch((e: unknown) => { if (!(e instanceof DOMException && e.name === "AbortError")) put("failed"); });
    }
    return () => stop.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- answers already read are not asked for again
  }, [keys]);
  return results;
}

function Stories({ items }: { items: BriefingItem[] }) {
  return (
    <ul className="list">
      {items.map(({ card: c, because, at }) => (
        <li key={c.key} className="story">
          <h3 className="headline"><Link href={c.href}>{c.title}</Link></h3>
          {c.summary && <p>{c.summary}</p>}
          {c.note && <p className="figure-note">{c.note}.</p>}
          <div className="meta"><strong>{c.viaWikipedia ? `Wikipedia, citing ${c.publisher}` : c.publisher}</strong>{c.sources.length > 1 && <span>{c.sources.length} sources</span>}<Time iso={at} /><span>You follow {listOf(because)}</span></div>
        </li>
      ))}
    </ul>
  );
}

const GROUPS: [string, FollowKind[]][] = [["Stories", ["story", "report"]], ["Topics", ["hub", "subtopic"]], ["Countries", ["country"]], ["People and organizations", ["profile"]]];
const SHOWN = 10;

function Followed({ items, results }: { items: FollowItem[]; results: Map<string, Result> }) {
  const note = (r?: Result) => (!r ? "" : r === "failed" || r.error ? "Could not be loaded" : r.cards.length ? "" : "No recent reports");
  return (
    <aside className="stack-lg" aria-label="What you follow">
      {GROUPS.map(([title, kinds]) => {
        const own = items.filter((i) => kinds.includes(i.kind));
        return own.length > 0 && (
          <section key={title}>
            <h2 className="aside-title">{title}</h2>
            <ul className="followed">{own.map((i) => <li key={i.key}><span><Link href={i.href}>{i.title}</Link>{note(results.get(i.key)) && <span className="small muted">{note(results.get(i.key))}</span>}</span><button type="button" className="btn quiet sm" onClick={() => toggle("follows", i)}>Unfollow<span className="sr"> {i.title}</span></button></li>)}</ul>
          </section>
        );
      })}
    </aside>
  );
}

export function FollowingFeed({ suggestions }: { suggestions: Omit<FollowItem, "key">[] }) {
  const items = useList("follows"), ready = useReady(), results = useResults(items);
  const [last, setLast] = useState<string>();
  useEffect(() => setLast(lastVisit()), []);
  const rest = suggestions.filter((s) => !items.some((i) => i.key === `${s.kind}:${s.id}`));
  const read = items.flatMap((item) => { const r = results.get(item.key); return r && r !== "failed" && !r.error ? [{ item, cards: r.cards }] : []; });
  const waiting = items.some((i) => !results.has(i.key));
  const { fresh, earlier } = sinceLast(mergeBriefing(read), last);
  const room = Math.max(4, SHOWN - fresh.length);
  return (
    <div className="stack-lg section">
      {!ready ? <p className="muted">Loading what you follow.</p> : items.length === 0 ? <p className="measure">You are not following anything yet. Choose from the list below, or use the Follow button on any story, subject, country, person or organization.</p> : (
        <div className="split">
          <div className="stack-lg" aria-live="polite" aria-busy={waiting}>
            {waiting ? <p className="muted">Checking for reports.</p> : fresh.length + earlier.length === 0 ? <p>{read.length ? "No recent report matches what you follow." : "Reports could not be loaded. Reload the page to try again."}</p> : <>
              {fresh.length > 0 && <section><h2 className="column-title">New since <Moment iso={last!} /></h2><Stories items={fresh.slice(0, SHOWN)} /></section>}
              {fresh.length === 0 && last && <p className="muted">Nothing new since <Moment iso={last} />.</p>}
              {earlier.length > 0 && <section>{(fresh.length > 0 || last) && <h2 className="column-title">Earlier</h2>}{!last && <h2 className="sr">Stories</h2>}<Stories items={earlier.slice(0, room)} />{earlier.length > room && <details><summary>{plural(earlier.length - room, "more story", "more stories")}</summary><Stories items={earlier.slice(room)} /></details>}</section>}
            </>}
          </div>
          <Followed items={items} results={results} />
        </div>
      )}
      {ready && rest.length > 0 && <section><h2 className="column-title">{items.length ? "Follow more" : "Start with these"}</h2><ul className="chips">{rest.map((s) => <li key={`${s.kind}:${s.id}`}><button type="button" className="chip" onClick={() => toggle("follows", { ...s, key: `${s.kind}:${s.id}` })}>{s.title}</button></li>)}</ul></section>}
    </div>
  );
}
