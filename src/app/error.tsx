"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="wrap section stack message">
      <h1>This page could not be loaded</h1>
      <p className="measure">Something failed while putting it together. Trying again often works, because most pages depend on outside sources.</p>
      <p className="row"><button type="button" className="btn" onClick={reset}>Try again</button><Link className="btn quiet" href="/">Homepage</Link></p>
      {error.digest && <p className="small muted">Reference: {error.digest}</p>}
    </div>
  );
}
