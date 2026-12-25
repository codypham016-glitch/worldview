import type { Metadata } from "next";
import Link from "next/link";
import { LinkList, PageHead, Section } from "@/components/ui";
import { plannedCategories } from "@/content/hubs";

export const metadata: Metadata = { title: "About Worldview", description: "What Worldview is for, how it works and what is planned next." };
const PLANNED: [string, string][] = [
  ["Ask Worldview and explanations", "An assistant that answers only from indexed sources, links to them and says when evidence is missing. Its answers will be labeled as AI-generated."],
  ["Daily and weekly briefings", "A short overview of the most important developments, with the reports behind it."],
  ["Knowledge graph", "A visual way to explore how people, events, organizations and research connect. Related links do this job for now."],
  ["Polling averages and more races", "Once a source with full details on each poll is licensed."],
  ["Climate, energy and trade map layers", "Added as reliable data sources are connected."],
  ["Optional accounts", "To keep saved pages and followed topics across devices. Reading will not need one."],
];
export default function About() {
  return (
    <div className="wrap">
      <PageHead title="About Worldview" intro="Worldview exists to make understanding the world more accessible. It brings together current events, historical context, research, data and multiple perspectives in one organized platform." />
      <div className="prose">
        <p>Most news tells you what happened today. Worldview is built to help with the next questions: why it matters, how it developed and what it connects to. You can start with one headline and keep going, to the country, the people, the history and the evidence.</p>
        <p>You do not need to know a subject already. Pages start with plain explanations, and define the terms they use.</p>
        <h2>What it promises</h2>
        <ul><li>Every report links to the publisher that produced it.</li><li>Every chart names its source and date, and nothing is estimated to fill a gap.</li><li>When a source is down or a feature is not ready, the page says so.</li><li>Reading is free and needs no account. What you save or follow stays in your browser.</li></ul>
        <p>Read <Link href="/how-it-works">how it works</Link> and <Link href="/sources#limits">where it falls short</Link>.</p>
      </div>
      <Section id="roadmap" title="What is planned" intro="None of these exist yet."><dl className="terms">{PLANNED.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></Section>
      <Section reference title="Subjects to come"><dl className="terms">{plannedCategories.map((c) => <div key={c.name}><dt>{c.name}</dt><dd>{c.scope}</dd></div>)}</dl></Section>
      <Section title="Start exploring"><LinkList items={[{ href: "/live", title: "Live news" }, { href: "/explore", title: "Subjects" }, { href: "/history", title: "History" }, { href: "/map", title: "World map" }]} /></Section>
    </div>
  );
}
