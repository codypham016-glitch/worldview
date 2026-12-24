import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource-variable/inter/wght.css";
import "@fontsource-variable/source-serif-4/opsz.css";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { hubs } from "@/content/hubs";
import { siteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Worldview: understand what's happening and why it matters", template: "%s | Worldview" },
  description: "Current events, history, research and data in one place, with every claim linked to its source.",
  openGraph: { siteName: "Worldview", type: "website" },
};
export const viewport: Viewport = { themeColor: "#0b1624" };

/** Navy is the brand ground, so it is the default until the reader picks a theme. Runs before the first paint to avoid a flash. */
const THEME = `(function(){var t;try{t=localStorage.getItem("worldview.theme")}catch(e){}document.documentElement.dataset.theme=t==="light"?"light":"dark"})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SiteHeader subjects={hubs.map(({ slug, name, short, subtopics }) => ({ slug, name, short, topics: subtopics.slice(0, 5).map((t) => ({ slug: t.slug, name: t.name })) }))} />
        <main id="main" tabIndex={-1} style={{ outline: "none" }}>{children}</main>
        <footer className="site-footer on-navy">
          <div className="wrap">
            <div className="cols">
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/worldview-logo-tagline.webp" alt="Worldview" width={900} height={282} loading="lazy" style={{ width: 200 }} />
                <p style={{ marginTop: 14, maxWidth: "40ch" }}>Don&rsquo;t just learn what happened. See why it matters, how it developed and what it connects to.</p>
              </div>
              <div>
                <h2>Subjects</h2>
                <ul>{hubs.map((h) => <li key={h.slug}><Link href={`/explore/${h.slug}`}>{h.name}</Link></li>)}</ul>
              </div>
              <div>
                <h2>News and reference</h2>
                <ul>
                  <li><Link href="/live">Live feed</Link></li><li><Link href="/following">Following</Link></li><li><Link href="/map">Countries</Link></li><li><Link href="/profiles">People and organizations</Link></li><li><Link href="/history">Timelines</Link></li>
                  <li><Link href="/elections">Elections</Link></li><li><Link href="/economy">US economy</Link></li><li><Link href="/research/data">Country data</Link></li>
                </ul>
              </div>
              <div>
                <h2>How it works</h2>
                <ul>
                  <li><Link href="/sources">Sources and methods</Link></li><li><Link href="/corrections">Corrections and changes</Link></li><li><Link href="/sources/images">Image credits</Link></li><li><Link href="/about">About and roadmap</Link></li>
                </ul>
              </div>
            </div>
            <p className="legal">
              News entries come from Wikipedia&rsquo;s Current Events portal and publishers&rsquo; public feeds, and each one links to its original report. Text from Wikipedia is used under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Worldview is not neutral or free of error by design or claim. <Link href="/sources">See how sources are chosen and where the gaps are</Link>.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
