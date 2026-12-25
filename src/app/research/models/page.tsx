import type { Metadata } from "next";
import { ModelTable } from "@/components/data-parts";
import { LinkList, Notice, PageHead, Section } from "@/components/ui";
import { models } from "@/content/library";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "AI model directory", description: "Notable AI models with developer, release date, type, access and original documentation." };

export default function Models() {
  const newest = models.reduce((a, m) => (m.released > a ? m.released : a), "");
  return (
    <div className="wrap">
      <PageHead title="AI model directory" intro="Notable releases in order, newest first. It favors models that changed what was possible, and does not rank them." crumbs={[["Research", "/research"], ["AI & technology", "/explore/technology"]]} updated={`Latest release listed: ${formatDate(newest)}`} />
      <ModelTable />
      <div className="section" style={{ paddingTop: "var(--sp-24)" }}><Notice title="This list is maintained by hand.">New models appear often, so recent releases may be missing. Capabilities are described by their developers unless a paper is linked.</Notice></div>
      <Section title="What the access column means"><dl className="terms"><div><dt>Closed</dt><dd>Used through the developer’s own products or paid service. The model itself is not shared.</dd></div><div><dt>Open weights</dt><dd>Anyone can download and run the trained model, but the training data or code may be private and the license may set limits.</dd></div><div><dt>Open source</dt><dd>The model and its code are released under an open license.</dd></div></dl></Section>
      <Section title="Go deeper"><LinkList items={[{ href: "/history/artificial-intelligence", title: "The history of artificial intelligence" }, { href: "/research/papers#technology", title: "Key AI papers" }, { href: "/explore/technology/language-models", title: "Large language models in the news" }]} /></Section>
    </div>
  );
}
