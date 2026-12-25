import Link from "next/link";
import { CountryChart, ResearchList } from "@/components/data-parts";
import { Columns } from "@/components/front";
import { ColumnNews, HubHead, HubHistory, Issues, Reading, References, Topics, type HubProps } from "@/components/hub-parts";
import { Picture } from "@/components/media";
import { ImageCreditsLink, OnPage, PeopleGroups, Section } from "@/components/ui";
import { countryIndicators } from "@/content/indicators";
import { profiles } from "@/content/profiles";
import { getMedicalResearch, getPreprints } from "@/lib/public-data";
import { hasIndicator, imageFor } from "@/lib/snapshot";

const by = (...slugs: string[]) => slugs.flatMap((s) => profiles.find((p) => p.slug === s) ?? []);

/** Opens with a photograph from research itself and keeps reviewed and unreviewed findings apart. */
export async function ScienceHub(props: HubProps) {
  const { hub, desk } = props;
  const [medical, preprints] = await Promise.all([getMedicalResearch(), getPreprints("science")]);
  const health = countryIndicators.filter((i) => i.hub === "science" && hasIndicator(i.code)).slice(0, 2);
  return (
    <>
      <div className="wrap">
        <HubHead hub={hub} desk={desk} />
        <div className="story-photo"><Picture image={imageFor("Artemis II")} alt="Earth setting behind the curved edge of the Moon, seen from the Orion spacecraft" hub={hub.slug} priority pictured="Earth sets behind the Moon, photographed by the Artemis II crew on 6 April 2026" sizes="(max-width: 1260px) 100vw, 1200px" /></div>
        <OnPage items={[["now", "Now"], ["new-research", "New research"], ["research", "Landmark papers"], ["history", "History"], ["data", "Data"], ["institutions", "Institutions"], ["topics", "Topics"]]} />
        <ColumnNews {...props} />

        <Section id="new-research" title="New research" intro="Two lists, kept apart because the evidence differs.">
          <Columns at="repeat(2, minmax(0, 1fr))">
            <div><h3 className="column-title">Published trials and reviews</h3><ResearchList result={medical} source="PubMed" url="https://pubmed.ncbi.nlm.nih.gov/" note="Randomized trials, systematic reviews and meta-analyses from leading medical journals. Peer reviewed, though a single study rarely settles a question." /></div>
            <div><h3 className="column-title">Early findings, not yet reviewed</h3><ResearchList result={preprints} source="arXiv" url="https://arxiv.org/" note="Neuroscience, genomics, planetary science and chemistry. Treat every result as provisional." /></div>
          </Columns>
          <p style={{ marginTop: "var(--sp-32)" }}><Link href="/research/explainers/reading-medical-research">How to read a medical study</Link></p>
        </Section>
        <Reading hub={hub} title="Landmark papers and explainers" />
      </div>

      <HubHistory hub={hub} desk={desk} main="neuroscience" />

      <div className="wrap">
        {health.length > 0 && <Section id="data" title="Health and environment data" more={{ href: "/research/data", label: "All country data" }}><div className="halves">{health.map((i) => <CountryChart key={i.slug} indicator={i} isos={["WLD", "USA", "JPN", "NGA"]} />)}</div></Section>}
        <Section id="institutions" title="Where the work happens" more={{ href: `/profiles?subject=${hub.slug}`, label: "Full directory" }}>
          <PeopleGroups groups={[
            { title: "Health agencies", items: by("national-institutes-of-health", "cdc", "fda", "world-health-organization") },
            { title: "Space and Earth", items: by("nasa", "european-space-agency", "isro", "noaa", "spacex") },
            { title: "Laboratories and universities", items: by("cern", "allen-institute", "wellcome-sanger-institute", "mit", "stanford-university", "university-of-cambridge", "university-of-tokyo") },
            { title: "Scientists", items: profiles.filter((p) => p.hubs[0] === "science" && p.type === "person" && !p.historical) },
            { title: "Scientists of the past", items: profiles.filter((p) => p.hubs[0] === "science" && p.type === "person" && p.historical) },
          ]} />
          <ImageCreditsLink />
        </Section>
        <Topics hub={hub} />
        <Issues hub={hub} desk={desk} />
        <References hub={hub} />
      </div>
    </>
  );
}
