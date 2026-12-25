import type { Metadata } from "next";
import Link from "next/link";
import { ImageCreditsLink, PageHead, PeopleGroups } from "@/components/ui";
import { getHub, hubs } from "@/content/hubs";
import { profiles, type Profile } from "@/content/profiles";
import { formatDate, plural } from "@/lib/format";
import { site } from "@/lib/snapshot";

export const metadata: Metadata = { title: "People and organizations", description: "A directory of leaders, scientists, companies and institutions, with dated facts and connections." };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const GROUPS: { id: string; label: string; test: (p: Profile) => boolean }[] = [
  { id: "people", label: "People today", test: (p) => p.type === "person" && !p.historical },
  { id: "historical", label: "Historical figures", test: (p) => p.type === "person" && !!p.historical },
  { id: "international", label: "International organizations", test: (p) => p.type === "international" },
  { id: "institutions", label: "Government and research institutions", test: (p) => p.type === "institution" || p.type === "university" },
  { id: "parties", label: "Political parties", test: (p) => p.type === "party" },
  { id: "companies", label: "Companies", test: (p) => p.type === "company" },
];

export default async function Profiles({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const hub = getHub(one(q.subject));
  const group = GROUPS.find((g) => g.id === one(q.type));
  const link = (subject: string, type: string) => { const s = new URLSearchParams({ ...(subject && { subject }), ...(type && { type }) }).toString(); return `/profiles${s && `?${s}`}`; };
  const shown = GROUPS.filter((g) => !group || g === group).map((g) => ({ g, list: profiles.filter((p) => g.test(p) && (!hub || p.hubs.includes(hub.slug))).sort((a, b) => a.name.localeCompare(b.name)) })).filter((x) => x.list.length);
  const chip = (label: string, href: string, on: boolean) => <li key={label}><Link className="chip" href={href} aria-current={on ? "true" : undefined} scroll={false}>{label}</Link></li>;
  return (
    <div className="wrap">
      <PageHead title="People and organizations" intro="Who shapes the news and the history behind it. The directory covers the five launch subjects and will grow." updated={`Facts as of ${formatDate(site.retrieved)}`} />
      <nav className="stack" aria-label="Filter the directory">
        <ul className="chips" aria-label="Subject">{chip("All subjects", link("", group?.id ?? ""), !hub)}{hubs.map((h) => chip(h.short, link(h.slug, group?.id ?? ""), hub === h))}</ul>
        <ul className="chips" aria-label="Type">{chip("All types", link(hub?.slug ?? "", ""), !group)}{GROUPS.map((g) => chip(g.label, link(hub?.slug ?? "", g.id), group === g))}</ul>
      </nav>
      {shown.length === 0 && <p className="section">No profile matches both filters. <Link href="/profiles">Show all</Link></p>}
      <div className="section" style={{ paddingTop: "var(--sp-48)" }}>
        <PeopleGroups heading="h2" groups={shown.map(({ g, list }) => ({ title: g.label, note: plural(list.length, "profile"), items: list }))} />
        <ImageCreditsLink />
      </div>
    </div>
  );
}
