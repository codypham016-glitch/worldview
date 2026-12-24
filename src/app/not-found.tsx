import type { Metadata } from "next";
import Link from "next/link";
import { SearchBox } from "@/components/search-box";

export const metadata: Metadata = { title: "Page not found" };
export default function NotFound() {
  return (
    <div className="wrap section stack message">
      <h1>This page does not exist</h1>
      <p className="measure">The address may be mistyped. Story pages also disappear once their reports are more than four weeks old. Search for the subject, or start from one of these pages.</p>
      <div style={{ maxWidth: 640 }}><SearchBox /></div>
      <p className="row"><Link className="btn" href="/">Homepage</Link><Link className="btn quiet" href="/live">Live news</Link><Link className="btn quiet" href="/explore">Subjects</Link></p>
    </div>
  );
}
