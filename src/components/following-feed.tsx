"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { CardData } from "@/lib/card";
import { formatDate, plural } from "@/lib/format";
import { toggle, useList, useReady, type FollowItem } from "./library-store";

type Result = { cards: CardData[]; error: string | null } | "failed";

function Item({ item }: { item: FollowItem }) {
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    const stop = new AbortController();
    fetch(`/api/feed?${new URLSearchParams({ kind: item.kind, id: item.id })}`, { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then(setResult)
      .catch((e: unknown) => { if (!(e instanceof DOMException && e.name === "AbortError")) setResult("failed"); });
    return () => stop.abort();
  }, [item.kind, item.id]);
  return (
    <section className="stack">
      <div className="row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}><h2 className="column-title" style={{ margin: 0 }}><Link href={item.href}>{item.title}</Link></h2><button type="button" className="btn quiet sm" onClick={() => toggle("follows", item)}>Unfollow<span className="sr"> {item.title}</span></button></div>
      <div aria-live="polite">
        {!result ? <p className="muted">Checking for reports.</p> : result === "failed" ? <p>Reports could not be loaded. Reload the page to try again.</p> : result.error ? <p>The news source did not respond, so nothing is shown.</p>
          : result.cards.length ? <ul className="links">{result.cards.map((c) => <li key={c.key}><Link className="go" href={c.href}><strong>{c.title}</strong><span>{[c.publisher, c.sources.length > 1 ? `${c.sources.length} sources` : "", formatDate(c.date.slice(0, 10))].filter(Boolean).join(", ")}</span></Link></li>)}</ul>
          : <p className="muted">No report has mentioned this in the past four weeks.</p>}
      </div>
    </section>
  );
}

export function FollowingFeed({ suggestions }: { suggestions: Omit<FollowItem, "key">[] }) {
  const items = useList("follows");
  const ready = useReady();
  const rest = suggestions.filter((s) => !items.some((i) => i.key === `${s.kind}:${s.id}`));
  return (
    <div className="stack-lg section">
      {!ready ? <p className="muted">Loading what you follow.</p> : items.length === 0 ? <p className="measure">You are not following anything yet. Choose from the list below, or use the Follow button on any subject, country, person, organization or story.</p>
        : <div className="grid cols-2" style={{ rowGap: "var(--sp-48)" }}>{items.map((i) => <Item key={i.key} item={i} />)}</div>}
      {ready && rest.length > 0 && <section><h2 className="column-title">{items.length ? "Follow more" : "Start with these"}</h2><ul className="chips">{rest.map((s) => <li key={`${s.kind}:${s.id}`}><button type="button" className="chip" onClick={() => toggle("follows", { ...s, key: `${s.kind}:${s.id}` })}>{s.title}</button></li>)}</ul></section>}
    </div>
  );
}
