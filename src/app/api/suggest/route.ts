import type { NextRequest } from "next/server";
import type { Suggestion } from "@/components/search-box";
import { matchText, parseQuery, searchLibrary } from "@/lib/search";
import { getDesk } from "@/lib/stories";

/** Recent reports whose headline holds every word typed. Suggestions never wait long for the feeds. */
async function recent(q: string): Promise<Suggestion[]> {
  const desk = await Promise.race([getDesk(), new Promise<undefined>((done) => setTimeout(done, 600))]);
  const { subject } = parseQuery(q);
  return (desk?.clusters ?? []).filter((c) => matchText(c.lead.title, subject) > 0).slice(0, 3).map((c) => ({ title: c.lead.title, group: "Story", href: `/story/${c.id}` }));
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 160).trim();
  if (q.length < 2) return Response.json([]);
  const { best, groups } = searchLibrary(q, 3);
  const docs = [...(best ? [best] : []), ...groups.flatMap((g) => g.docs).filter((d) => d !== best)].slice(0, 7);
  const list: Suggestion[] = docs.map((d) => ({ title: d.title, group: d.group === "Subjects" ? d.sub : d.group, href: d.href }));
  return Response.json([...list, ...(await recent(q))], { headers: { "Cache-Control": "public, max-age=300" } });
}
