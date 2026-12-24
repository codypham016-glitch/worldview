import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hubCards, type HubProps } from "@/components/hub-parts";
import { BusinessHub } from "@/components/hubs/business";
import { GlobalAffairsHub } from "@/components/hubs/global-affairs";
import { PoliticsHub } from "@/components/hubs/politics";
import { ScienceHub } from "@/components/hubs/science";
import { TechnologyHub } from "@/components/hubs/technology";
import { getHub, hubs } from "@/content/hubs";
import type { HubSlug } from "@/content/types";
import { getDesk } from "@/lib/stories";

export const revalidate = 900;
export const dynamicParams = false;
export const generateStaticParams = () => hubs.map((h) => ({ hub: h.slug }));
type Params = { params: Promise<{ hub: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const hub = getHub((await params).hub);
  return hub ? { title: hub.name, description: hub.intro } : {};
}

/** Each subject has its own page design. A new subject needs an entry in the hub content and a page here. */
const PAGES: Record<HubSlug, (props: HubProps) => React.ReactNode | Promise<React.ReactNode>> = {
  politics: PoliticsHub, "global-affairs": GlobalAffairsHub, business: BusinessHub, technology: TechnologyHub, science: ScienceHub,
};

export default async function HubPage({ params }: Params) {
  const hub = getHub((await params).hub);
  if (!hub) notFound();
  const desk = await getDesk();
  const Page = PAGES[hub.slug];
  return <Page hub={hub} desk={desk} cards={await hubCards(desk, hub)} />;
}
