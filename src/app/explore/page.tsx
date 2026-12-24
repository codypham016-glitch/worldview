import type { Metadata } from "next";
import Link from "next/link";
import { Picture } from "@/components/media";
import { PageHead, Section } from "@/components/ui";
import { hubs, plannedCategories } from "@/content/hubs";
import { imageFor } from "@/lib/snapshot";

export const metadata: Metadata = { title: "Explore subjects", description: "Five subject hubs with news, history, people, data and research, and the subjects planned next." };

export default function Explore() {
  return (
    <div className="wrap">
      <PageHead title="Explore" intro="Each subject brings together current news, long-running issues, history, people, data and research. Start with one that interests you." />
      <ul className="shelves">
        {hubs.map((h) => (
          <li key={h.slug}>
            <Picture image={imageFor(h.photo)} alt={imageFor(h.photo)?.caption ?? h.photo} hub={h.slug} ratio="3 / 2" sizes="(max-width: 860px) 100vw, 560px" />
            <div>
              <h2 className="headline"><Link href={`/explore/${h.slug}`}>{h.name}</Link></h2>
              <p>{h.intro}</p>
              <p className="inline-links">{h.subtopics.map((t) => <Link key={t.slug} href={`/explore/${h.slug}/${t.slug}`}>{t.name}</Link>)}</p>
            </div>
          </li>
        ))}
      </ul>
      <Section title="Planned subjects" intro="These do not have pages yet. News about them still appears in the live feed.">
        <dl className="terms">{plannedCategories.map((c) => <div key={c.name}><dt>{c.name}</dt><dd>{c.scope}</dd></div>)}</dl>
      </Section>
    </div>
  );
}
