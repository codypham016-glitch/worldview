import type { MetadataRoute } from "next";
import { explainers } from "@/content/explainers";
import { allSubtopics, hubs } from "@/content/hubs";
import { countryIndicators } from "@/content/indicators";
import { profiles } from "@/content/profiles";
import { allEvents, timelines } from "@/content/timelines";
import { siteUrl } from "@/lib/site-url";
import { countries, hasIndicator } from "@/lib/snapshot";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "", "/live", "/explore", "/history", "/history/then-and-now", "/map", "/research", "/research/papers", "/research/models", "/research/data", "/economy", "/elections", "/profiles", "/how-it-works", "/sources", "/sources/images", "/corrections", "/about",
    ...hubs.map((h) => `/explore/${h.slug}`), ...allSubtopics.map((t) => `/explore/${t.hub.slug}/${t.slug}`), ...timelines.map((t) => `/history/${t.slug}`), ...allEvents.map((e) => `/history/${e.timeline.slug}/${e.slug}`),
    ...countries.map((c) => `/country/${c.iso3.toLowerCase()}`), ...profiles.map((p) => `/profiles/${p.slug}`), ...explainers.map((x) => `/research/explainers/${x.slug}`),
    ...countryIndicators.filter((i) => hasIndicator(i.code)).map((i) => `/research/data/${i.slug}`),
  ].map((path) => ({ url: `${siteUrl}${path}` }));
}
