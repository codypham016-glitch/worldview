import type { NextRequest } from "next/server";
import { getProfile } from "@/content/profiles";
import { slugToArticle } from "@/lib/current-events";
import type { CardData } from "@/lib/card";
import { clusterCard, clustersNaming, currentCards, eventCard, eventText, getDesk, reportsOn } from "@/lib/stories";
import { matchText } from "@/lib/search";
import { articleFor, getCountry } from "@/lib/snapshot";

const newest = (cards: CardData[]) => cards.sort((a, b) => (b.updated ?? b.date).localeCompare(a.updated ?? a.date)).slice(0, 4);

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
      case "story": { const a = slugToArticle(id); const filed = desk.events.filter((e) => e.topics.some((t) => t.article === a)); return newest([...reportsOn(desk.clusters, filed).map((c) => clusterCard(c)), ...filed.filter((e) => !desk.reported.has(e.id)).map(eventCard)]); }
      case "report": { const c = desk.clusters.find((x) => x.id === id || x.articles.some((a) => a.id === id)); return c ? [clusterCard(c)] : []; }
      case "profile": {
        const p = getProfile(id);
        if (!p) return [];
        const title = articleFor(p.wiki)?.title ?? p.wiki;
        const entries = desk.events.filter((e) => !desk.reported.has(e.id) && (e.articles.includes(title) || e.articles.includes(p.wiki) || matchText(eventText(e), p.name) > 0));
        return newest([...clustersNaming(desk.clusters, p).map((c) => clusterCard(c)), ...entries.map(eventCard)]);
      }
      default: return [];
    }
  })();
  return Response.json({ cards, checkedAt: desk.news.checkedAt ?? desk.eventsAt ?? null, error: desk.news.state === "down" ? desk.eventsError ?? null : null }, { headers: { "Cache-Control": "public, max-age=300" } });
}
