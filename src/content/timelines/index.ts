import type { Timeline, TimelineEvent } from "../types";
import { electoralSystem } from "./politics";
import { coldWar, europeanUnion, unitedNations } from "./global";
import { federalReserve, financialCrises, globalTrade } from "./business";
import { artificialIntelligence, internet, semiconductors } from "./technology";
import { genetics, neuroscience, spaceExploration } from "./science";

export const timelines: Timeline[] = [
  federalReserve, artificialIntelligence, coldWar, electoralSystem, europeanUnion, neuroscience,
  globalTrade, internet, unitedNations, genetics, financialCrises, semiconductors, spaceExploration,
].map((t) => ({ ...t, events: [...t.events].sort((a, b) => a.date.localeCompare(b.date)) }));

export const getTimeline = (slug: string) => timelines.find((t) => t.slug === slug);

export interface EventWithTimeline extends TimelineEvent {
  timeline: Timeline;
}

export const allEvents: EventWithTimeline[] = timelines
  .flatMap((timeline) => timeline.events.map((e) => ({ ...e, timeline })))
  .sort((a, b) => b.date.localeCompare(a.date));
