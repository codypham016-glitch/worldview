export interface SiteCorrection { /** ISO date the text was fixed. */ date: string; page: { title: string; href: string }; was: string; now: string }

/** Day this log opened. Earlier edits were not recorded, and the page says so. */
export const LOG_OPENED = "2026-12-24";

/** Factual corrections to Worldview's own text, newest first. Add one whenever a published fact is fixed. Style edits do not belong here. */
export const corrections: SiteCorrection[] = [
  { date: "2026-12-25", page: { title: "Timeline of the Federal Reserve", href: "/history/federal-reserve#today" }, was: "The latest change given was the rise of September 2026.", now: "The Fed raised rates again on 9 December 2026, to a range of 4 to 4.25 percent." },
  { date: "2026-12-25", page: { title: "Understanding the US Federal Reserve", href: "/research/explainers/federal-reserve#today" }, was: "The latest change given was the rise of September 2026.", now: "The Fed raised rates again on 9 December 2026, to a range of 4 to 4.25 percent." },
  { date: "2026-12-25", page: { title: "The Great Depression", href: "/history/federal-reserve/great-depression" }, was: "The Depression ended in 1939.", now: "It ended in 1941, following the Federal Reserve's own history and the Roosevelt presidential library." },
  { date: "2026-12-25", page: { title: "Timeline of global trade", href: "/history/global-trade#today" }, was: "The average effective US tariff rate was about 11 percent in December 2026.", now: "The Budget Lab at Yale put the average rate set by law at 11.1 percent in July 2026. No source read supported the December date." },
  { date: "2026-12-25", page: { title: "The Human Genome Project is completed", href: "/history/genetics/human-genome-project" }, was: "The remaining gaps were filled in 2022.", now: "Most gaps were filled in 2022. The Y chromosome was completed in 2023." },
  { date: "2026-12-25", page: { title: "Summary of the 2001 human genome paper", href: "/research/papers" }, was: "The gaps in the draft were fully closed in 2022.", now: "Most were closed in 2022. The Y chromosome was completed in 2023." },
  { date: "2026-12-25", page: { title: "Summary of the 2005 paper on modified RNA", href: "/research/papers" }, was: "The tests used human and mouse immune cells.", now: "The tests used dendritic cells and cells carrying human Toll-like receptors." },
  { date: "2026-12-25", page: { title: "Astronauts fly around the Moon again", href: "/history/space-exploration/artemis-ii" }, was: "Artemis II returned on 11 April 2026.", now: "It splashed down on 10 April 2026, US time." },
];
