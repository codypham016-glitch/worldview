import type { Metadata } from "next";
import { SavedList } from "@/components/saved-list";
import { PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Saved", robots: { index: false } };
export default function Saved() {
  return <div className="wrap"><PageHead title="Saved" intro="Pages you kept to read later. The list stays in this browser and is never sent to Worldview, so it will not appear on your other devices." /><SavedList /></div>;
}
