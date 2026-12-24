import type { Metadata } from "next";
import { FollowingFeed } from "@/components/following-feed";
import { LinkList, PageHead, Section, SectionTabs } from "@/components/ui";
import { hubs } from "@/content/hubs";
import { getProfile } from "@/content/profiles";
import { formatDate, plural } from "@/lib/format";
import { storySlug } from "@/lib/current-events";
import { getCountry } from "@/lib/snapshot";
import { getDesk } from "@/lib/stories";

export const metadata: Metadata = { title: "Following", robots: { index: false } };
export const revalidate = 900;
export default async function Following() {
  const desk = await getDesk();
  return (
    <div className="wrap">
      <SectionTabs of="Library" current="/following" />
      <PageHead title="Following" intro="New reports on the subjects, places, people and stories you choose. Your choices stay in this browser, and there is no account." />
      <FollowingFeed suggestions={[
        ...hubs.map((h) => ({ kind: "hub" as const, id: h.slug, title: h.name, href: `/explore/${h.slug}` })),
        ...["USA", "CHN", "IND", "GBR", "UKR", "JPN"].flatMap((iso) => { const c = getCountry(iso); return c ? [{ kind: "country" as const, id: iso, title: c.name, href: `/country/${iso.toLowerCase()}` }] : []; }),
        ...["federal-reserve", "united-nations", "nasa", "nvidia", "supreme-court-of-the-united-states"].flatMap((s) => { const p = getProfile(s); return p ? [{ kind: "profile" as const, id: s, title: p.name, href: `/profiles/${s}` }] : []; }),
      ]} />
      <Section title="Important stories beyond your list" intro="Shown to everyone, so following a few topics does not hide the rest of the world.">
        <LinkList items={desk.leading.slice(0, 6).map((s) => ({ href: `/developing/${storySlug(s.article)}`, title: s.label, note: `${plural(s.events.length, "update")}, latest ${formatDate(s.latest, true)}` }))} />
      </Section>
    </div>
  );
}
