"use client";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import { toggle, useList, useReady } from "./library-store";

export function SavedList() {
  const items = useList("saved");
  if (!useReady()) return <p className="muted">Loading your saved pages.</p>;
  if (!items.length) return <div className="stack section"><p className="measure">Nothing saved yet. Use the Save button on a story, profile, timeline or explainer to keep it here.</p><p className="row"><Link className="btn" href="/live">Browse the news</Link><Link className="btn quiet" href="/history">Browse history</Link></p></div>;
  const groups = [...Map.groupBy(items, (i) => (i.type.startsWith("Report from") ? "Reports" : i.type)).entries()];
  return (
    <div className="stack-lg section">
      {groups.map(([type, list]) => (
        <section key={type}>
          <h2 className="column-title">{type}</h2>
          <ul className="list ruled">{list.map((i) => <li key={i.key} className="row" style={{ justifyContent: "space-between", flexWrap: "nowrap", alignItems: "start" }}><div><a href={i.href}><strong>{i.title}</strong></a><p className="small muted">{i.type.startsWith("Report from") ? `${i.type}. ` : ""}Saved {formatDate(i.savedAt.slice(0, 10))}</p></div><button type="button" className="btn quiet sm" onClick={() => toggle("saved", i)}>Remove<span className="sr"> {i.title}</span></button></li>)}</ul>
        </section>
      ))}
    </div>
  );
}
