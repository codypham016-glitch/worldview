import { getIndicator, type CountryIndicator } from "@/content/indicators";
import { papers, type Paper } from "@/content/library";
import { isRoundup } from "./cluster";
import { hasIndicator, recentOf } from "./snapshot";

/*
 * Figures and studies on the subject of a story. They are matched by the headline alone, because the rest of a report
 * names many things it is not about, and a chart beside the wrong story misleads more than no chart.
 */

const MEASURED: [RegExp, string][] = [
  [/\binflation\b|\bconsumer prices?\b|\bcost of living\b/i, "inflation"],
  [/\bunemployment\b|\bjobless(?:ness)?\b/i, "unemployment"],
  [/\b(?:economy|gdp) (?:grows?|grew|shrinks?|shrank|contracts?|contracted|expands?|expanded)\b|\beconomic growth\b|\bgdp\b|\brecession\b/i, "gdp-growth"],
  [/\btariffs?\b|\btrade (?:war|truce|deal|talks|deficit|surplus|pact|agreement)\b/i, "trade"],
  [/\b(?:defen[cs]e|military) (?:spending|budget)\b/i, "military-spending"],
  [/\blife expectancy\b/i, "life-expectancy"],
  [/\b(?:child|infant) (?:mortality|deaths)\b/i, "child-mortality"],
  [/\binternet (?:access|shutdown|blackout|use)\b/i, "internet-users"],
  [/\b(?:carbon|co2|co₂|greenhouse gas) emissions?\b|\bemissions (?:target|cut)s?\b/i, "co2-per-person"],
  [/\bbirth ?rates?\b|\bpopulation (?:falls?|fell|shrinks?|declines?|grows?|growth|decline)\b|\bcensus\b/i, "population"],
];

/** The World Bank measure a headline is about, for the countries it names. */
export function chartFor(title: string, countries: string[]): { indicator: CountryIndicator; isos: string[] } | undefined {
  const slug = MEASURED.find(([re]) => re.test(title))?.[1], indicator = slug ? getIndicator(slug) : undefined;
  if (!indicator || !hasIndicator(indicator.code)) return undefined;
  const isos = countries.filter((iso) => recentOf(indicator.code, iso)).slice(0, 2);
  return isos.length ? { indicator, isos: isos.length === 1 && indicator.slug !== "population" ? [...isos, "WLD"] : isos } : undefined;
}

/** Which headlines each library study speaks to. Shared subjects are not enough: a story on chip exports is not about how networks learn. */
export const STUDIED: [RegExp, string[]][] = [
  [/\b(?:ceasefire|truce|peace (?:talks|deal|plan|agreement)|invasion|invades?)\b(?<!trade truce)/i, ["rationalist-war-1995"]],
  [/\btariffs?\b|\btrade (?:war|truce|deficit)\b|\bchinese imports\b/i, ["china-syndrome-2013"]],
  [/\bbank (?:runs?|collapses?|failures?)\b|\bdeposit insurance\b/i, ["bank-runs-1983"]],
  [/\blobby(?:ists?|ing)\b|\bcampaign finance\b|\bpolitical donations?\b/i, ["gilens-page-2014"]],
  [/\bchatbots?\b|\blanguage models?\b|\bLLMs?\b|\bChatGPT\b/i, ["gpt3-2020", "attention-2017"]],
  [/\bAlphaFold\b|\bprotein (?:structures?|folding)\b/i, ["alphafold-2021"]],
  [/\bCRISPR\b|\bgene[- ]edit\w*\b/i, ["crispr-2012"]],
  [/\bmRNA\b/i, ["mrna-2005", "pfizer-vaccine-2020"]], [/\bcovid(?:-19)? (?:vaccines?|jabs?|shots?|boosters?)\b/i, ["pfizer-vaccine-2020"]],
  [/\b(?:semaglutide|ozempic|wegovy)\b|\bweight[- ]loss (?:drugs?|jabs?|pills?|injections?)\b/i, ["semaglutide-2021"]],
  [/\bgravitational waves?\b/i, ["gravitational-waves-2016"]], [/\bozone (?:layer|hole)\b/i, ["ozone-1985"]], [/\bhuman genome\b/i, ["genome-2001"]],
];
/** Studies from the site's own library on what a headline is about. A digest of several stories gets none. */
export function papersFor(title: string, limit = 2): Paper[] {
  if (isRoundup(title)) return [];
  const slugs = STUDIED.flatMap(([re, found]) => (re.test(title) ? found : []));
  return [...new Set(slugs)].flatMap((s) => papers.find((p) => p.slug === s) ?? []).slice(0, limit);
}

/** Conditions named the same way in headlines and in the titles of medical reviews. */
const CONDITIONS: [RegExp, string][] = [
  ...["malaria", "measles", "cholera", "ebola", "mpox", "dengue", "tuberculosis", "polio", "hepatitis", "diabetes", "obesity", "dementia", "epilepsy", "asthma", "sepsis", "norovirus", "chikungunya", "diphtheria", "whooping cough", "breast cancer", "lung cancer", "prostate cancer", "bowel cancer", "cervical cancer", "multiple sclerosis", "schizophrenia", "autism", "endometriosis", "vaping", "semaglutide", "antimicrobial resistance"].map((w): [RegExp, string] => [new RegExp(`\\b${w}\\b`, "i"), w]),
  [/\bcovid(?:-19)?\b/i, "COVID-19"], [/\bbird flu\b|\bavian (?:flu|influenza)\b|\bH5N1\b/i, "avian influenza"], [/\bflu\b|\binfluenza\b/i, "influenza"], [/\bHIV\b/, "HIV"], [/\bRSV\b/, "respiratory syncytial virus"],
  [/\balzheimer/i, "Alzheimer"], [/\bparkinson['’]?s\b/i, "Parkinson"],
];
/** The condition a headline names, for a search of systematic reviews. */
export const conditionIn = (title: string): string | undefined => CONDITIONS.find(([re]) => re.test(title))?.[1];
