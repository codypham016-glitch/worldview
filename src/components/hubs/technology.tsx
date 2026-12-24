import Link from "next/link";
import { CountryChart, ResearchList } from "@/components/data-parts";
import { HubHead, HubHistory, Issues, LeadNews, Reading, References, Topics, type HubProps } from "@/components/hub-parts";
import { Picture } from "@/components/media";
import { ImageCreditsLink, OnPage, PeopleGroups, Section } from "@/components/ui";
import { getIndicator } from "@/content/indicators";
import { models } from "@/content/library";
import { profiles } from "@/content/profiles";
import { formatDate } from "@/lib/format";
import { getPreprints } from "@/lib/public-data";
import { hasIndicator, imageFor } from "@/lib/snapshot";

const by = (...slugs: string[]) => slugs.flatMap((s) => profiles.find((p) => p.slug === s) ?? []);

/** Follows the subject from what shipped to who built it to the research and hardware underneath. */
export async function TechnologyHub(props: HubProps) {
  const { hub, desk } = props;
  const preprints = await getPreprints("technology");
  const newest = [...models].sort((a, b) => b.released.localeCompare(a.released)).slice(0, 7);
  return (
    <>
      <div className="wrap">
        <HubHead hub={hub} desk={desk} art={<Picture image={imageFor(hub.photo)} alt="TSMC’s research center in Hsinchu, Taiwan, lit up at night" hub={hub.slug} ratio="16 / 9" priority pictured="TSMC’s research and development center, Hsinchu, Taiwan" sizes="(max-width: 860px) 100vw, 580px" />} />
        <OnPage items={[["now", "Now"], ["models", "AI models"], ["companies", "Companies"], ["new-research", "New research"], ["history", "History"], ["topics", "Topics"], ["research", "Landmark papers"]]} />
        <LeadNews {...props} />

        <Section id="models" title="AI model releases" more={{ href: "/research/models", label: `Directory of ${models.length} models` }} intro="Notable releases, newest first. The directory is maintained by hand and does not list every model.">
          <ol className="years">
            {newest.map((m) => (
              <li key={m.name}>
                <p className="when">{formatDate(m.released, true)}</p>
                <div>
                  <h3>{m.name} <span className="muted" style={{ font: "400 var(--t-base) var(--sans)" }}>{m.profile ? <Link href={`/profiles/${m.profile}`}>{m.developer}</Link> : m.developer}</span></h3>
                  <p>{m.capabilities} {m.access}.</p>
                  <p className="small"><a href={m.link.url}>{m.link.label}</a>{m.paper && m.paper !== m.link.url && <>, <a href={m.paper}>research paper</a></>}</p>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="companies" title="Who is building it" more={{ href: `/profiles?subject=${hub.slug}`, label: "Full directory" }}>
          <PeopleGroups groups={[
            { title: "AI labs", items: by("openai", "anthropic", "google-deepmind", "meta", "mistral-ai", "deepseek") },
            { title: "Chips and equipment", note: "Every AI lab depends on a short list of suppliers.", items: by("nvidia", "tsmc", "asml", "intel", "samsung-electronics") },
            { title: "Platforms, robots and security", items: by("microsoft", "alphabet", "apple", "amazon", "boston-dynamics", "crowdstrike") },
            { title: "People", items: profiles.filter((p) => p.hubs[0] === "technology" && p.type === "person" && !p.historical) },
            { title: "Pioneers", items: profiles.filter((p) => p.hubs[0] === "technology" && p.type === "person" && p.historical) },
          ]} />
          <ImageCreditsLink />
        </Section>

        <Section id="new-research" title="New preprints">
          <ResearchList result={preprints} columns heading="h3" source="arXiv" url="https://arxiv.org/list/cs.AI/recent" note="Artificial intelligence, machine learning, robotics and security papers. None has been peer reviewed, and some will turn out to be wrong." />
        </Section>
      </div>

      <HubHistory hub={hub} desk={desk} main="artificial-intelligence" />

      <div className="wrap">
        {hasIndicator("IT.NET.USER.ZS") && (
          <Section id="data" title="Who is online">
            <div className="split narrow-lead">
              <div className="stack">
                <h3 className="headline" style={{ fontSize: "var(--h-feature)" }}>Access to the internet is still uneven</h3>
                <p className="muted">New tools reach people through the connections they have. {getIndicator("internet-users")!.why}</p>
                <p><Link href="/history/internet">How the internet developed</Link></p>
              </div>
              <CountryChart indicator={getIndicator("internet-users")!} isos={["WLD", "USA", "CHN", "NGA"]} />
            </div>
          </Section>
        )}
        <Issues hub={hub} desk={desk} />
        <Reading hub={hub} title="Landmark papers and explainers" />
        <Topics hub={hub} />
        <References hub={hub} />
      </div>
    </>
  );
}
