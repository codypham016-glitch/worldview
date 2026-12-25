import type { Metadata } from "next";
import Link from "next/link";
import { creditName } from "@/lib/text";
import { PageHead } from "@/components/ui";
import { formatDate, plural } from "@/lib/format";
import { pictures } from "@/lib/pictures";
import { site } from "@/lib/snapshot";

export const metadata: Metadata = { title: "Image credits", description: "Creator, license and original page for every stored image." };
export default function Credits() {
  const all = new Map([...Object.values(site.images), ...Object.values(pictures)].map((i) => [i.page, i]));
  const rows = [...all.values()].map((i) => ({ i, name: decodeURIComponent(i.page.split("File:").at(-1) ?? "").replace(/_/g, " ").replace(/\.\w+$/, "") })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="wrap">
      <PageHead title="Image credits" intro={`${plural(rows.length, "image")} from Wikimedia Commons, each used under the license shown. Drawings are Worldview’s own. Satellite pictures are made from NASA’s Blue Marble, which is in the public domain, with borders from Natural Earth.`} crumbs={[["Sources and methods", "/sources"]]} updated={`Credits recorded ${formatDate(site.retrieved)}`} />
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Image credits"><table><thead><tr><th scope="col">Image</th><th scope="col">Creator</th><th scope="col">License</th></tr></thead><tbody>{rows.map(({ i, name }) => <tr key={i.page}><th scope="row"><a href={i.page}>{name}</a></th><td>{creditName(i.artist)}</td><td>{i.licenseUrl ? <a href={i.licenseUrl}>{i.license}</a> : i.license}</td></tr>)}</tbody></table></div>
      <p className="small muted" style={{ marginTop: "var(--sp-16)" }}><Link href="/sources">Sources and methods</Link></p>
    </div>
  );
}
