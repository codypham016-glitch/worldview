"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { forgetSearches, recentSearches } from "./library-store";

/** What this reader searched for before. Shows nothing until there is something to show. */
export function RecentSearches() {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => setList(recentSearches()), []);
  if (!list.length) return null;
  return (
    <section className="recent">
      <h2 className="column-title">Recent searches</h2>
      <ul className="chips">{list.map((q) => <li key={q}><Link className="chip" href={`/search?q=${encodeURIComponent(q)}`}>{q}</Link></li>)}<li><button type="button" className="btn quiet sm" onClick={() => { forgetSearches(); setList([]); }}>Clear</button></li></ul>
    </section>
  );
}
