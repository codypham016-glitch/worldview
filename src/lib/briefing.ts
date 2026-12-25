import type { StoryCluster } from "./cluster";
import { independentGroups, oneEach } from "./compare";
import type { Article } from "./feeds";

/*
 * Sorts what publishers have already written about one story into the parts of a briefing. Nothing here writes, joins or
 * rewords a sentence: every passage is one publisher's own, whole, with the report it came from. A part with nothing to show stays empty.
 */

export interface Passage { text: string; article: Article }
export interface Briefing { overview?: Passage; happened: Passage[]; matters: Passage[]; open: Passage[] }

/** The whole sentences of a feed summary. A feed that was cut short ends in "…", and that last piece is dropped when something whole stands before it. */
export function wholeSentences(summary: string): string[] {
  const parts: string[] = [];
  let from = 0;
  for (const m of summary.matchAll(/[.!?]["”’)]*(?=\s+["“‘(]?[\p{Lu}\d])/gu)) {
    const end = m.index + m[0].length;
    // Initials and titles such as "U.S." or "Rep." do not end a sentence.
    if (/(?:\b\p{Lu}|\b(?:St|Mt|Dr|Mr|Mrs|Ms|Jr|Sr|No|Gen|Lt|Sen|Rep|Gov|Col|Sgt|Prof|vs|Jan|Feb|Aug|Sept?|Oct|Nov|Dec))\.$/u.test(summary.slice(from, m.index + 1))) continue;
    parts.push(summary.slice(from, end).trim());
    from = end;
  }
  const last = summary.slice(from).trim();
  if (last && !(last.endsWith("…") && parts.length)) parts.push(last);
  return parts;
}

/** Wording that says something is not known, not decided or denied by one side. "Denied entry" and "claims a record" do not count. */
const OPEN = /\b(unclear|unconfirmed|unverified|not (?:yet|immediately) (?:known|clear|confirmed|been|decided)|yet to (?:be|say|confirm|decide|comment|announce)|remains? (?:to be seen|unknown|uncertain|disputed)|under investigation|being investigated|(?:are|is|were|was) investigating|reportedly|accus(?:e|es|ed|ing) (?:each other|one another|the other)|each accus\w+|den(?:y|ies|ied) (?:any|that|having|involvement|responsibility|wrongdoing|accusations?|allegations?|claims?|reports?|the (?:accusation|allegation|claim|charge|report)s?|\w+ing\b)|disputed? (?:the|that|by|claims?|reports?)|conflicting (?:reports?|accounts?|figures?)|(?:weigh|decid|consider|debat|question)\w*,? whether|(?:decide|decision|say|clear|known?) (?:\S+ ){0,7}whether|whether to)\b/i;
/** Wording that gives the scale of an event or what it changes. */
const WEIGHT = /\b(for the first time|(?:the )?first [^.]{0,60}\b(?:since|in (?:more than |over |nearly |almost )?(?:\d+|a|two|three|four|five|several|many) (?:years?|decades?|century))|(?:dead|larg|bigg|high|low|wors|strong|long|great)\w*st\b[^.]{0,60}\b(?:in|since|ever|on record)\b|unprecedented|landmark|turning point|rais(?:es|ed|ing) (?:fears|concerns|questions|tensions?|the risk)|heighten\w*|threatens? to|on record)\b/i;
export const isOpen = (sentence: string) => OPEN.test(sentence);
export const showsWeight = (sentence: string) => WEIGHT.test(sentence);

const LIMIT = 3;

/** One passage from each source that stands on its own, so that copies of one agency's text are not read out twice. */
export function briefingOf(c: StoryCluster): Briefing {
  const reports = oneEach(c), lead = c.lead.category === "Opinion" ? undefined : c.lead;
  const first = lead?.summary ? lead : reports.find((a) => a.summary && a.category === "Original reporting") ?? reports.find((a) => a.summary);
  const out: Briefing = { happened: [], matters: [], open: [] };
  if (first) out.overview = { text: wholeSentences(first.summary).join(" "), article: first };
  for (const group of independentGroups(reports)) {
    const own = first && group.includes(first), a = own ? first : group.find((x) => x.summary) ?? group[0]!;
    // The overview already carries its own report in full.
    if (!own && a.summary) {
      const rest: string[] = [];
      for (const s of wholeSentences(a.summary)) {
        if (isOpen(s) && out.open.length < LIMIT) out.open.push({ text: s, article: a });
        else if (showsWeight(s) && out.matters.length < LIMIT) out.matters.push({ text: s, article: a });
        else rest.push(s);
      }
      if (rest.length && out.happened.length < LIMIT + 1) out.happened.push({ text: rest.join(" "), article: a });
    } else if (!own && a !== c.lead && isOpen(a.title) && out.open.length < LIMIT) out.open.push({ text: a.title, article: a });
  }
  return out;
}
