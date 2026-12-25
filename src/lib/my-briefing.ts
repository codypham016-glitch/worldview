import type { CardData } from "./card";

export interface Followed { key: string; title: string }
export interface BriefingItem { card: CardData; /** Titles of the followed items that brought it here. */ because: string[]; at: string }

const when = (c: CardData) => c.updated ?? c.date;
/** A day without a time counts as its end, so an entry dated today is not taken for old news. */
const instant = (at: string) => Date.parse(at.length <= 10 ? `${at}T23:59:59Z` : at);

/**
 * One list out of what each followed item returned. A story that several of them share appears once and names them all.
 * Stories the reader asked for in more ways come first, then those with more newsrooms, then the newest.
 */
export function mergeBriefing(results: { item: Followed; cards: CardData[] }[]): BriefingItem[] {
  const byKey = new Map<string, BriefingItem>();
  for (const { item, cards } of results) for (const card of cards) {
    const seen = byKey.get(card.key);
    if (seen) { if (!seen.because.includes(item.title)) seen.because.push(item.title); } else byKey.set(card.key, { card, because: [item.title], at: when(card) });
  }
  return [...byKey.values()].sort((a, b) => b.because.length - a.because.length || b.card.sources.length - a.card.sources.length || instant(b.at) - instant(a.at));
}

/** What is new since the last visit, then the rest. On a first visit nothing is called new. */
export function sinceLast(items: BriefingItem[], last: string | undefined): { fresh: BriefingItem[]; earlier: BriefingItem[] } {
  if (!last) return { fresh: [], earlier: items };
  const t = Date.parse(last);
  // A date alone cannot say whether it came before or after the visit, so it is not called new on the day of the visit.
  const isNew = (x: BriefingItem) => (x.at.length <= 10 ? x.at > last.slice(0, 10) : Date.parse(x.at) > t);
  return { fresh: items.filter(isNew), earlier: items.filter((x) => !isNew(x)) };
}
