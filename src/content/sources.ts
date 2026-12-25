import type { HubSlug, SourceCategory } from "./types";

export interface Feed {
  url: string;
  /** Hubs every item in this feed belongs to. Empty means a general feed classified by keywords. */
  hubs: HubSlug[];
}

export interface Publisher {
  id: string;
  name: string;
  home: string;
  based: string;
  region: "International" | "United States" | "Europe" | "Middle East" | "Asia" | "Latin America";
  category: SourceCategory;
  about: string;
  /** What the publisher itself says about showing its headlines elsewhere, recorded when it was read. */
  terms?: { note: string; url: string };
  /** How the publisher handles its own mistakes, in its own published words. Left out until that page has been read. */
  corrections?: { note: string; url: string };
  feeds: Feed[];
  /** Set only when the publisher's own policy lets others reuse its photographs. */
  reuse?: { host: string; credit: string; license: string; licenseUrl: string };
}

const f = (url: string, ...hubs: HubSlug[]): Feed => ({ url, hubs });

/** What a publisher needs before its reports are shown. Printed on /sources, so change the pages and this list together. */
export const sourceStandard: [string, string][] = [
  ["Named and accountable", "It publishes under its own name. The table says what is known about who owns or funds it."],
  ["First-hand", "Its own journalists or researchers did the work, or it is an official body speaking about its own work. The two are labeled apart."],
  ["Corrects itself in public", "It has a published way of handling mistakes. The table links to it once it has been read."],
  ["Open to this use", "It offers a public feed, and is removed if its terms forbid showing headlines here."],
];

/** Publishers that offer public feeds. Worldview shows headlines, short feed summaries and links only. */
export const publishers: Publisher[] = [
  { id: "bbc", name: "BBC News", home: "https://www.bbc.com/news", based: "United Kingdom", region: "Europe", category: "Original reporting", about: "Public broadcaster funded mainly by a license fee.", feeds: [f("https://feeds.bbci.co.uk/news/world/rss.xml", "global-affairs"), f("https://feeds.bbci.co.uk/news/business/rss.xml", "business"), f("https://feeds.bbci.co.uk/news/technology/rss.xml", "technology"), f("https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", "science"), f("https://feeds.bbci.co.uk/news/health/rss.xml", "science")] },
  { id: "npr", name: "NPR", home: "https://www.npr.org/", based: "United States", region: "United States", category: "Original reporting", about: "Nonprofit public radio network.", corrections: { note: "Posts every correction, and makes none silently", url: "https://www.npr.org/about-npr/688414106/accountability" }, feeds: [f("https://feeds.npr.org/1014/rss.xml", "politics"), f("https://feeds.npr.org/1004/rss.xml", "global-affairs"), f("https://feeds.npr.org/1006/rss.xml", "business"), f("https://feeds.npr.org/1019/rss.xml", "technology"), f("https://feeds.npr.org/1007/rss.xml", "science")] },
  { id: "guardian", name: "The Guardian", home: "https://www.theguardian.com/", based: "United Kingdom", region: "Europe", category: "Original reporting", about: "Newspaper owned by the Scott Trust.", corrections: { note: "Adds a footnote to a corrected article, and runs a daily corrections column", url: "https://www.inkl.com/news/how-we-correct-the-record-in-the-guardian-archives-as-well-as-on-our-pages" }, feeds: [f("https://www.theguardian.com/world/rss", "global-affairs"), f("https://www.theguardian.com/us-news/us-politics/rss", "politics"), f("https://www.theguardian.com/business/rss", "business"), f("https://www.theguardian.com/technology/rss", "technology"), f("https://www.theguardian.com/science/rss", "science")] },
  { id: "dw", name: "Deutsche Welle", home: "https://www.dw.com/en/", based: "Germany", region: "Europe", category: "Original reporting", about: "Germany's public international broadcaster.", corrections: { note: "Notes under an article what was changed and why, as quoted in its fact-checking network application", url: "https://mail.ifcncodeofprinciples.poynter.org/application/public/deutsche-welle/77DD24E0-A42A-D3C3-B3F4-4F2EE9BB75C1" }, feeds: [f("https://rss.dw.com/rdf/rss-en-all")] },
  { id: "france24", name: "France 24", home: "https://www.france24.com/en/", based: "France", region: "Europe", category: "Original reporting", about: "France's state-owned international news channel.", corrections: { note: "Its parent company’s charter promises prompt, explained corrections", url: "https://www.francemediasmonde.com/fr/wp-content/uploads/2024/05/Charte-de-rectification-FMM.pdf" }, feeds: [f("https://www.france24.com/en/rss")] },
  { id: "mercopress", name: "MercoPress", home: "https://en.mercopress.com/", based: "Uruguay", region: "Latin America", category: "Original reporting", about: "Independent news agency covering South America and the South Atlantic.", terms: { note: "Invites websites to carry its news with a link to each article", url: "https://en.mercopress.com/feeds" }, feeds: [f("https://en.mercopress.com/rss/")] },
  { id: "globalvoices", name: "Global Voices", home: "https://globalvoices.org/", based: "Netherlands", region: "International", category: "Original reporting", about: "Nonprofit network of writers covering stories that larger outlets often miss.", terms: { note: "Creative Commons Attribution 3.0", url: "https://globalvoices.org/about/global-voices-attribution-policy/" }, corrections: { note: "Promises to admit mistakes and correct them promptly", url: "https://globalvoices.org/about/editorial-code/" }, feeds: [f("https://globalvoices.org/feed/")] },
  { id: "politico", name: "Politico", home: "https://www.politico.com/", based: "United States", region: "United States", category: "Original reporting", about: "Covers US politics and policy. Owned by Axel Springer.", feeds: [f("https://rss.politico.com/politics-news.xml", "politics"), f("https://rss.politico.com/congress.xml", "politics")] },
  { id: "thehill", name: "The Hill", home: "https://thehill.com/", based: "United States", region: "United States", category: "Original reporting", about: "Covers Congress and the White House. Owned by Nexstar.", corrections: { note: "Editors review every correction request", url: "https://support.thehill.com/support/solutions/articles/39000015463-i-have-feedback-regarding-an-article" }, feeds: [f("https://thehill.com/homenews/feed/", "politics")] },
  { id: "arstechnica", name: "Ars Technica", home: "https://arstechnica.com/", based: "United States", region: "United States", category: "Original reporting", about: "Technology and science reporting. Owned by Condé Nast.", feeds: [f("https://feeds.arstechnica.com/arstechnica/index", "technology")] },
  { id: "techreview", name: "MIT Technology Review", home: "https://www.technologyreview.com/", based: "United States", region: "United States", category: "Original reporting", about: "Magazine owned by the Massachusetts Institute of Technology.", corrections: { note: "Adds a dated note saying what was fixed", url: "https://www.technologyreview.com/editorial-guidelines" }, feeds: [f("https://www.technologyreview.com/feed/", "technology")] },
  { id: "un-news", name: "UN News", home: "https://news.un.org/en/", based: "United States", region: "International", category: "Official statement", about: "The United Nations' own news service.", feeds: [f("https://news.un.org/feed/subscribe/en/news/all/rss.xml", "global-affairs")] },
  { id: "who", name: "World Health Organization", home: "https://www.who.int/news", based: "Switzerland", region: "International", category: "Official statement", about: "News releases from the UN health agency.", feeds: [f("https://www.who.int/rss-feeds/news-english.xml", "science")] },
  { id: "fed", name: "Federal Reserve Board", home: "https://www.federalreserve.gov/newsevents.htm", based: "United States", region: "United States", category: "Official statement", about: "Press releases from the US central bank.", corrections: { note: "Takes correction requests, and aims to answer within 45 days", url: "https://www.federalreserve.gov/iq_correction.htm" }, feeds: [f("https://www.federalreserve.gov/feeds/press_all.xml", "business")] },
  { id: "bls", name: "US Bureau of Labor Statistics", home: "https://www.bls.gov/", based: "United States", region: "United States", category: "Official statement", about: "The US agency that measures jobs, wages and prices.", terms: { note: "Public feeds of a US government agency", url: "https://www.bls.gov/feed/" }, corrections: { note: "Flags corrected consumer price figures, usually in the next release", url: "https://www.bls.gov/opub/hom/cpi/presentation.htm" }, feeds: [f("https://www.bls.gov/feed/bls_latest.rss", "business")] },
  { id: "ecb", name: "European Central Bank", home: "https://www.ecb.europa.eu/press/", based: "Germany", region: "Europe", category: "Official statement", about: "Press releases and speeches from the euro area's central bank.", feeds: [f("https://www.ecb.europa.eu/rss/press.html", "business")] },
  { id: "nasa", name: "NASA", home: "https://www.nasa.gov/news/", based: "United States", region: "United States", category: "Official statement", about: "News releases from the US space agency.", corrections: { note: "Publishes the correction requests it receives and its replies", url: "https://www.nasa.gov/nasa-guidelines-for-quality-of-information/" }, feeds: [f("https://www.nasa.gov/news-release/feed/", "science")], reuse: { host: "www.nasa.gov", credit: "NASA", license: "NASA media usage guidelines", licenseUrl: "https://www.nasa.gov/nasa-brand-center/images-and-media/" } },
  { id: "nature", name: "Nature", home: "https://www.nature.com/", based: "United Kingdom", region: "International", category: "Academic research", about: "Peer-reviewed journal and science newsroom. Owned by Springer Nature.", feeds: [f("https://www.nature.com/nature.rss", "science")] },
];

/** Sources from the product plan that are not connected, with the honest reason. */
export const notConnected = [
  { name: "Associated Press", why: "No free public feed. Needs a license. AP reports still appear as cited sources in developing stories." },
  { name: "Reuters", why: "No free public feed. Needs a license. Reuters reports still appear as cited sources in developing stories." },
  { name: "RNZ, Africanews and SBS News", why: "Their published terms do not allow headlines to be collected on another website." },
  { name: "PBS News, The Hindu, CNA and the South China Morning Post", why: "They offer feeds, but permission to show them here has not been confirmed." },
  { name: "World Health Organization, CDC and IMF datasets", why: "WHO news releases are connected. The statistics are not, beyond what the World Bank carries." },
  { name: "allAfrica", why: "Its free headline feed did not answer when it was tested, from two networks." },
  { name: "Axios", why: "Not connected yet. Axios reports appear where Current Events entries cite them." },
  { name: "Ground News, AllSides, Ad Fontes Media", why: "Their bias ratings are proprietary. Worldview shows ownership and location instead of a rating." },
  { name: "Decision Desk HQ", why: "Live election results need a commercial license." },
  { name: "Polling averages", why: "No open source with pollster, dates and sample size has been licensed yet." },
  { name: "University of Michigan Consumer Sentiment", why: "The series is copyrighted, so consumer confidence is linked rather than charted." },
  { name: "Crossref, NOAA, EPA and IEA data", why: "Planned for the research library and the future environment hub." },
];

export const dataProviders = [
  { name: "Wikipedia Current Events portal", url: "https://en.wikipedia.org/wiki/Portal:Current_events", use: "Finding events, linking them to longer stories, and covering events no connected publisher has reported.", update: "Checked every 15 minutes for today, less often for past days", license: "CC BY-SA 4.0" },
  { name: "Wikipedia articles", url: "https://en.wikipedia.org/", use: "Background text and facts on profiles, countries and events.", update: "Dated snapshot, refreshed by script", license: "CC BY-SA 4.0" },
  { name: "Wikimedia Commons", url: "https://commons.wikimedia.org/", use: "Photographs, each credited with its author and license.", update: "With each snapshot", license: "Varies by image, shown beside each" },
  { name: "World Bank, World Development Indicators", url: "https://data.worldbank.org/", use: "Country statistics since 1960.", update: "Dated snapshot. The source updates several times a year", license: "CC BY 4.0" },
  { name: "FRED, Federal Reserve Bank of St. Louis", url: "https://fred.stlouisfed.org/", use: "US economic indicators.", update: "Checked every 6 hours", license: "Public data from the named agencies" },
  { name: "Federal Register", url: "https://www.federalregister.gov/", use: "Executive orders and significant rules.", update: "Checked hourly", license: "Public domain" },
  { name: "Congress.gov", url: "https://api.congress.gov/", use: "Recent bills that became law or moved forward.", update: "Checked every 6 hours", license: "Public domain" },
  { name: "arXiv", url: "https://arxiv.org/", use: "Recent preprints. These have not been peer reviewed.", update: "Checked every 6 hours", license: "Metadata is CC0" },
  { name: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/", use: "Recent trials and reviews from leading medical journals.", update: "Checked every 6 hours", license: "Metadata from the US National Library of Medicine" },
  { name: "Natural Earth and US Census Bureau", url: "https://www.naturalearthdata.com/", use: "Map outlines.", update: "Bundled with the site", license: "Public domain" },
];

/** Other names and short forms that citations use for the same publisher, in lower case. */
const ALIASES: Record<string, string> = {
  dw: "Deutsche Welle", "dw news": "Deutsche Welle", bbc: "BBC News", guardian: "The Guardian", "associated press": "AP", "ap news": "AP", "the associated press": "AP",
  "agence france-presse": "AFP", "agence france presse": "AFP", "reuters news": "Reuters", aa: "Anadolu Agency", anadolu: "Anadolu Agency", "aljazeera": "Al Jazeera", "al jazeera english": "Al Jazeera",
  "channel newsasia": "CNA", "channel news asia": "CNA", "abc news (australia)": "ABC News Australia", "abc australia": "ABC News Australia", "abc news (au)": "ABC News Australia",
  "france24": "France 24", "xinhua news agency": "Xinhua", "yonhap news agency": "Yonhap", "yonhap news": "Yonhap", "united press international": "UPI", "bloomberg news": "Bloomberg", "bloomberg.com": "Bloomberg",
  "nyt": "The New York Times", "new york times": "The New York Times", "washington post": "The Washington Post", "wsj": "The Wall Street Journal", "wall street journal": "The Wall Street Journal",
  "times of israel": "The Times of Israel", "kyiv independent": "The Kyiv Independent", "jerusalem post": "The Jerusalem Post", "times of india": "The Times of India", "straits times": "The Straits Times",
  "independent": "The Independent", hindu: "The Hindu", "daily star": "The Daily Star", "the daily star 2": "The Daily Star", "punch": "The Punch", punchng: "The Punch", "manila times": "The Manila Times", "south china morning post": "South China Morning Post", scmp: "South China Morning Post", "euro news": "Euronews",
  "world health organisation": "World Health Organization", who: "World Health Organization", "federal reserve": "Federal Reserve Board", "the kathmandu post": "Kathmandu Post", "national public radio": "NPR",
};
/** One name for each publisher, whatever a citation calls it. */
export const publisherAlias = (name: string) => ALIASES[name.trim().toLowerCase()] ?? name.trim();
