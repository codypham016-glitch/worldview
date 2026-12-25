import { getDesk } from "@/lib/stories";

export const revalidate = 60;

/** For monitoring: how old each source's copy is. Answers 503 when most feeds are old or missing. */
export async function GET() {
  const { news, eventsAt, eventsError } = await getDesk();
  const count = (state: string) => news.status.filter((s) => s.state === state).length;
  const healthy = news.state === "fresh" && count("fresh") * 2 >= news.status.length;
  return Response.json({
    healthy, state: news.state, checkedAt: news.checkedAt ?? null, feeds: { fresh: count("fresh"), stale: count("stale"), down: count("down"), lastCopy: news.status.filter((s) => s.copy).length },
    record: { savedAt: news.recordedAt ?? null, since: news.recordingSince ?? null, changes: news.changes.length },
    portal: { checkedAt: eventsAt ?? null, error: eventsError ?? null },
    sources: news.status.map(({ publisher, url, state, copy, fetchedAt, items, reason }) => ({ publisher, url, state, lastCopy: copy ?? false, readAt: fetchedAt ?? null, items, reason: reason ?? null })),
  }, { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
