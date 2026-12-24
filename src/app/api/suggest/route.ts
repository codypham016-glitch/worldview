import type { NextRequest } from "next/server";
import type { Suggestion } from "@/components/search-box";
import { searchLibrary } from "@/lib/search";

export function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 160).trim();
  if (q.length < 2) return Response.json([]);
  const { best, groups } = searchLibrary(q, 3);
  const docs = [...(best ? [best] : []), ...groups.flatMap((g) => g.docs).filter((d) => d !== best)].slice(0, 8);
  const list: Suggestion[] = docs.map((d) => ({ title: d.title, group: d.group === "Subjects" ? d.sub : d.group, href: d.href }));
  return Response.json(list, { headers: { "Cache-Control": "public, max-age=300" } });
}
