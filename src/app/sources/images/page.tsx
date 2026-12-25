import type { Metadata } from "next";
import Link from "next/link";
import { creditName } from "@/lib/text";
import { PageHead } from "@/components/ui";
import { formatDate, plural } from "@/lib/format";
import { countries, countryImage, site } from "@/lib/snapshot";

export const metadata: Metadata = { title: "Image credits", description: "Creator, license and original page for every stored image." };
export default function Credits() {
  const all = new Map(Object.values(site.images).map((i) => [i.page, i]));
  for (const c of countries) for (const a of [c.overview, c.history, c.politics, c.economy, c.foreign]) { const i = countryImage(a); if (i) all.set(i.page, i); }
  const rows = [...all.values()].map((i) => ({ i, name: decodeURIComponent(i.page.split("File:").at(-1) ?? "").replace(/_/g, " ").replace(/\.\w+$/, "") })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="wrap">
      <PageHead title="Image credits" intro={`${plural(rows.length, "image")} from Wikimedia Commons, each used under the license shown. Drawings and locator maps are Worldview’s own.`} crumbs={[["Sources and methods", "/sources"]]} updated={`Credits recorded ${formatDate(site.retrieved)}`} />
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Image credits"><table><thead><tr><th scope="col">Image</th><th scope="col">Creator</th><th scope="col">License</th></tr></thead><tbody>{rows.map(({ i, name }) => <tr key={i.page}><th scope="row"><a href={i.page}>{name}</a></th><td>{creditName(i.artist)}</td><td>{i.licenseUrl ? <a href={i.licenseUrl}>{i.license}</a> : i.license}</td></tr>)}</tbody></table></div>
      <p className="small muted" style={{ marginTop: "var(--sp-16)" }}>Photographs on developing stories load from the current Wikipedia article and are credited beside the picture. <Link href="/sources">Sources and methods</Link></p>
    </div>
  );
}
