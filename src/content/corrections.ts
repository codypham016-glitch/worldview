export interface SiteCorrection { /** ISO date the text was fixed. */ date: string; page: { title: string; href: string }; was: string; now: string }

/** Day this log opened. Earlier edits were not recorded, and the page says so. */
export const LOG_OPENED = "2026-12-24";

/** Factual corrections to Worldview's own text, newest first. Add one whenever a published fact is fixed. Style edits do not belong here. */
export const corrections: SiteCorrection[] = [
  { date: "2026-12-25", page: { title: "Warren Buffett", href: "/profiles/warren-buffett" }, was: "Listed among economists and investors of the past.", now: "Listed among people today. Buffett stepped down as chairman of Berkshire Hathaway in September 2026 and is still a director." },
  { date: "2026-12-25", page: { title: "A disputed count ends Reconstruction", href: "/history/us-electoral-system/disputed-election-of-1876" }, was: "Federal troops withdrew from the South.", now: "Hayes ordered them away from the statehouses of South Carolina and Louisiana. Troops did not leave the South altogether." },
  { date: "2026-12-25", page: { title: "NAFTA takes effect", href: "/history/global-trade/nafta" }, was: "The three countries removed most tariffs in 1994.", now: "They began removing them in 1994. The last were phased out in 2008." },
  { date: "2026-12-25", page: { title: "GPT-3 shows what scale can do", href: "/history/artificial-intelligence/gpt-3" }, was: "Dated 11 June 2020.", now: "Dated 28 May 2020, the day the paper was published." },
  { date: "2026-12-25", page: { title: "Timeline of the internet", href: "/history/internet#today" }, was: "About two thirds of the world's population used the internet.", now: "The UN telecommunication agency put it at 76 percent in 2026." },
  { date: "2026-12-25", page: { title: "Timeline of genetics", href: "/history/genetics#today" }, was: "The first human genome cost billions of dollars, and one now costs hundreds.", now: "The US genome institute puts the first at 500 million to 1 billion dollars, and a draft at under 1,500 dollars in late 2015." },
  { date: "2026-12-25", page: { title: "DeepSeek V4 in the AI model directory", href: "/research/models" }, was: "It was one of the most used models among independent developers in 2026.", now: "Removed, because no original source read supports it." },
  { date: "2026-12-25", page: { title: "Claude Opus 4.5 in the AI model directory", href: "/research/models" }, was: "It brought coding agents to a wider audience.", now: "Removed, because no original source read supports it." },
  { date: "2026-12-25", page: { title: "Claude Fable 5 in the AI model directory", href: "/research/models" }, was: "It was the public version of a more capable model.", now: "It is the same model as Mythos 5, which has some safeguards lifted." },
  { date: "2026-12-25", page: { title: "GPT-6 in the AI model directory", href: "/research/models" }, was: "Released on 4 September 2026.", now: "Announced on 3 September 2026." },
  { date: "2026-12-25", page: { title: "What you save and follow", href: "/how-it-works#privacy" }, was: "The list you follow is never sent to Worldview.", now: "The list is stored in your browser, but the Following page requests each item on it from Worldview." },
  { date: "2026-12-25", page: { title: "Timeline of the Federal Reserve", href: "/history/federal-reserve#today" }, was: "The latest change given was the rise of September 2026.", now: "The Fed raised rates again on 9 December 2026, to a range of 4 to 4.25 percent." },
  { date: "2026-12-25", page: { title: "Understanding the US Federal Reserve", href: "/research/explainers/federal-reserve#today" }, was: "The latest change given was the rise of September 2026.", now: "The Fed raised rates again on 9 December 2026, to a range of 4 to 4.25 percent." },
  { date: "2026-12-25", page: { title: "The Great Depression", href: "/history/federal-reserve/great-depression" }, was: "The Depression ended in 1939.", now: "It ended in 1941, following the Federal Reserve's own history and the Roosevelt presidential library." },
  { date: "2026-12-25", page: { title: "Timeline of global trade", href: "/history/global-trade#today" }, was: "The average effective US tariff rate was about 11 percent in December 2026.", now: "The Budget Lab at Yale put the average rate set by law at 11.1 percent in July 2026. No source read supported the December date." },
  { date: "2026-12-25", page: { title: "The Human Genome Project is completed", href: "/history/genetics/human-genome-project" }, was: "The remaining gaps were filled in 2022.", now: "Most gaps were filled in 2022. The Y chromosome was completed in 2023." },
  { date: "2026-12-25", page: { title: "Summary of the 2001 human genome paper", href: "/research/papers" }, was: "The gaps in the draft were fully closed in 2022.", now: "Most were closed in 2022. The Y chromosome was completed in 2023." },
  { date: "2026-12-25", page: { title: "Summary of the 2005 paper on modified RNA", href: "/research/papers" }, was: "The tests used human and mouse immune cells.", now: "The tests used dendritic cells and cells carrying human Toll-like receptors." },
  { date: "2026-12-25", page: { title: "Astronauts fly around the Moon again", href: "/history/space-exploration/artemis-ii" }, was: "Artemis II returned on 11 April 2026.", now: "It splashed down on 10 April 2026, US time." },
];
