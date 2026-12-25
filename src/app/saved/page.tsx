import type { Metadata } from "next";
import { SavedList } from "@/components/saved-list";
import { PageHead, SectionTabs } from "@/components/ui";

export const metadata: Metadata = { title: "Saved", robots: { index: false } };
export default function Saved() {
  return <div className="wrap"><SectionTabs of="Kept" current="/saved" /><PageHead title="Saved" intro="Pages you kept to read later. Kept in this browser only." /><SavedList /></div>;
}
