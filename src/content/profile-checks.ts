import type { Check } from "./checks";
import type { SourceCategory } from "./types";

const at = (title: string, url: string, category: SourceCategory, open?: string): Check => ({ on: "2026-12-25", source: { title, url, category }, ...(open && { open }) });
const O = "Official statement", I = "Institutional report", N = "Original reporting", A = "Analysis";

/**
 * Profiles whose one-sentence summary was compared with a source that is not Wikipedia, by profile slug.
 * The comparison was made by AI, and the pages say so. Add an entry only after opening the source and finding the claim there.
 */
export const profileChecks: Record<string, Check> = {
  "nato": at("Collective defence and Article 5, NATO", "https://www.nato.int/en/what-we-do/introduction-to-nato/collective-defence-and-article-5", O),
  "european-union": at("Types of institutions and bodies, European Union", "https://european-union.europa.eu/institutions-law-budget/institutions-and-bodies/types-institutions-and-bodies_en", O, "the shared market and currency"),
  "international-criminal-court": at("Rome Statute of the International Criminal Court, UN Audiovisual Library of International Law", "https://legal.un.org/avl/ha/rsicc/rsicc.html", O),
  "federal-reserve": at("Who we are, Federal Reserve Board", "https://www.federalreserve.gov/aboutthefed/fedexplained/who-we-are.htm", O, "the effect on borrowing costs abroad"),
  "xi-jinping": at("China makes historic move to allow Xi to rule indefinitely, PBS News", "https://www.pbs.org/newshour/world/china-makes-historic-move-to-allow-xi-to-rule-indefinitely", N),
  "volodymyr-zelenskyy": at("Zelensky's 7 years in power, The Kyiv Independent", "https://kyivindependent.com/zelensky-7-years-in-power/", N),
  "ursula-von-der-leyen": at("About the President, European Commission", "https://commission.europa.eu/about/organisation/president/about-president_en", O),
  "christine-lagarde": at("Christine Lagarde, European Central Bank", "https://www.ecb.europa.eu/ecb/decisions/html/cvlagarde.en.html", O),
  "benjamin-netanyahu": at("Gadi Eisenkot wins confidence vote, ousting Netanyahu, Al Jazeera", "https://www.aljazeera.com/news/2026/12/10/israels-gadi-eisenkot-wins-confidence-vote-ousting-netanyahu-as-pm", N, "that no prime minister served longer"),
  "franklin-d-roosevelt": at("FDR Biography, Franklin D. Roosevelt Presidential Library", "https://www.fdrlibrary.org/fdr-biography", I),
  "nelson-mandela": at("Biography of Nelson Mandela, Nelson Mandela Foundation", "https://www.nelsonmandela.org/biography", I),
  "john-maynard-keynes": at("John Maynard Keynes, Econlib", "https://www.econlib.org/library/Enc/bios/Keynes.html", A),
  "jpmorgan-chase": at("Large commercial banks, 30 September 2026, Federal Reserve Board", "https://www.federalreserve.gov/releases/lbr/current/", O),
  "crowdstrike": at("Helping our customers through the CrowdStrike outage, Microsoft", "https://blogs.microsoft.com/blog/2024/07/20/helping-our-customers-through-the-crowdstrike-outage/", O),
  "berkshire-hathaway": at("Abel sends message on Berkshire Hathaway's future, Yahoo Finance", "https://finance.yahoo.com/news/buffett-successor-abel-sends-message-184700462.html", N),
  "saudi-aramco": at("Saudi Aramco, EBSCO", "https://www.ebsco.com/research-starters/mining-and-mineral-resources/saudi-aramco", A, "the share the state holds today"),
  "intel": at("The Intel 4004, Intel", "https://www.intel.com/content/www/us/en/history/virtual-vault/articles/the-intel-4004.html", O, "its share of the market for computer chips"),
  "asml": at("Annual Report 2024, ASML", "https://ourbrand.asml.com/m/5f0bf644f7e26c9a/original/2024-Strategic-report-section.pdf", O),
  "demis-hassabis": at("Nobel Prize in Chemistry 2024, popular information", "https://www.nobelprize.org/prizes/chemistry/2024/popular-information/", O, "who founded DeepMind"),
  "tim-berners-lee": at("A short history of the Web, CERN", "https://home.cern/science/computing/the-birth-of-the-web/short-history-web/", O),
  "wellcome-sanger-institute": at("The finished human genome, Wellcome Sanger Institute", "https://www.sanger.ac.uk/news_item/2004-10-20-the-finished-human-genome/", O),
  "rosalind-franklin": at("Photo 51 and the discovery of DNA's structure, King's College London", "https://www.kcl.ac.uk/photo-51-and-the-discovery-of-dna", I),
  "kevin-warsh": at("Kevin Warsh, Federal Reserve Board", "https://www.federalreserve.gov/aboutthefed/bios/board/warsh.htm", O),
  "jerome-powell": at("Jerome H. Powell, Federal Reserve Board", "https://www.federalreserve.gov/aboutthefed/bios/board/powell.htm", O),
};
