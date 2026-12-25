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

/** The question each timeline answers, for readers who arrive without knowing the subject. */
const QUESTIONS: Record<string, string> = {
  "federal-reserve": "How did one bank come to steer the world’s money?", "artificial-intelligence": "Why did AI advance so quickly after decades of false starts?", "cold-war": "How did the Cold War divide the world, and what did it leave behind?",
  "us-electoral-system": "Why do Americans elect a president through electors?", "european-union": "How did a coal and steel pact become the European Union?", neuroscience: "How did we learn what the brain does?",
  "global-trade": "How did countries come to trade so freely, and why is that changing?", internet: "How did a defense project become the internet?", "united-nations": "What was the United Nations created to do?",
  genetics: "How did we learn to read genes, and then to edit them?", "financial-crises": "Why do financial crises keep happening?", semiconductors: "How did a tiny chip become a matter of national strategy?", "space-exploration": "Who has gone to space, and why are they going back?",
};
export const questionFor = (t: Timeline) => QUESTIONS[t.slug] ?? t.title;

export const getTimeline = (slug: string) => timelines.find((t) => t.slug === slug);

export interface EventWithTimeline extends TimelineEvent {
  timeline: Timeline;
}

export const allEvents: EventWithTimeline[] = timelines
  .flatMap((timeline) => timeline.events.map((e) => ({ ...e, timeline })))
  .sort((a, b) => b.date.localeCompare(a.date));
