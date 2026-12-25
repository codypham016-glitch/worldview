"use client";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import { toggle, useList, useReady } from "./library-store";

export function SavedList() {
  const items = useList("saved");
  if (!useReady()) return <p className="muted">Loading your saved pages.</p>;
  const isStory = (type: string) => type.startsWith("Report from") || type === "Developing story" || type === "News entry";
  const groups = [
    { title: "Saved stories", list: items.filter((i) => isStory(i.type)), empty: "No saved stories yet. Use the Save button on any story to keep it here.", href: "/live", browse: "Browse the news" },
    { title: "Saved research", list: items.filter((i) => !isStory(i.type)), empty: "No saved research yet. Explainers, timelines, countries and profiles can all be kept here.", href: "/research", browse: "Open the research library" },
  ];
  return (
    <div className="kept section">
      {groups.map(({ title, list, empty, href, browse }) => (
        <section key={title}>
          <h2>{title}</h2>
          {list.length === 0 ? <><p className="muted">{empty}</p><p><Link className="btn quiet" href={href}>{browse}</Link></p></> : <ul className="list ruled">{list.map((i) => <li key={i.key} className="row" style={{ justifyContent: "space-between", flexWrap: "nowrap", alignItems: "start" }}><div><a href={i.href}><strong>{i.title}</strong></a><p className="small muted">{i.type}. Saved {formatDate(i.savedAt.slice(0, 10))}</p></div><button type="button" className="btn quiet sm" onClick={() => toggle("saved", i)}>Remove<span className="sr"> {i.title}</span></button></li>)}</ul>}
        </section>
      ))}
    </div>
  );
}
