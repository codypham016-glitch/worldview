import type { NextRequest } from "next/server";
import { getProfile } from "@/content/profiles";
import { slugToArticle } from "@/lib/current-events";
import { currentCards, eventCard, eventText, getDesk } from "@/lib/stories";
import { matchText } from "@/lib/search";
import { articleFor, getCountry } from "@/lib/snapshot";

/** Recent stories for one followed item. Followed lists stay in the browser and are never stored here. */
export async function GET(request: NextRequest) {
  const kind = request.nextUrl.searchParams.get("kind") ?? "";
  const id = (request.nextUrl.searchParams.get("id") ?? "").slice(0, 200);
  const desk = await getDesk();
  const cards = (() => {
    switch (kind) {
      case "hub": return currentCards(desk, (x) => x.hubs.some((h) => h === id), 4);
      case "subtopic": return currentCards(desk, (x) => x.subtopics.includes(id), 4);
      case "country": { const c = getCountry(id); return c ? currentCards(desk, (x) => x.countries.includes(c.iso3), 4) : []; }
      case "story": { const a = slugToArticle(id); return desk.events.filter((e) => e.topics.some((t) => t.article === a)).slice(0, 4).map(eventCard); }
      case "profile": {
        const p = getProfile(id);
        if (!p) return [];
        const title = articleFor(p.wiki)?.title ?? p.wiki;
        return desk.events.filter((e) => e.articles.includes(title) || e.articles.includes(p.wiki) || matchText(eventText(e), p.name) > 0).slice(0, 4).map(eventCard);
      }
      default: return [];
    }
  })();
  return Response.json({ cards, checkedAt: desk.eventsAt ?? null, error: desk.eventsError ?? null }, { headers: { "Cache-Control": "public, max-age=300" } });
}
