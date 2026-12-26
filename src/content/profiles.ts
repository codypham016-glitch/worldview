import type { HubSlug } from "./types";

export type ProfileType = "person" | "company" | "institution" | "international" | "party" | "university";

export interface Profile {
  slug: string;
  name: string;
  type: ProfileType;
  hubs: HubSlug[];
  /** Subtopic slugs. */
  tags: string[];
  /** Why this entity matters. Avoids claims about current office, which come from dated snapshots. */
  why: string;
  wiki: string;
  official?: string;
  industry?: string;
  historical?: boolean;
}

type Extra = Partial<Pick<Profile, "official" | "industry" | "historical">>;
const p = (slug: string, name: string, wiki: string, type: ProfileType, hubs: HubSlug[], tags: string[], why: string, extra: Extra = {}): Profile =>
  ({ slug, name, wiki, type, hubs, tags, why, ...extra });

const P: HubSlug = "politics", G: HubSlug = "global-affairs", B: HubSlug = "business", T: HubSlug = "technology", S: HubSlug = "science";

export const profiles: Profile[] = [
  // International institutions
  p("united-nations", "United Nations", "United Nations", "international", [G], ["international-organizations", "humanitarian", "international-law", "diplomacy"], "The main forum for almost every country, responsible for peacekeeping, humanitarian aid and much of international law.", { official: "https://www.un.org/" }),
  p("nato", "NATO", "NATO", "international", [G], ["international-organizations", "conflicts-security", "geopolitics"], "A defense alliance whose members agree to treat an attack on one as an attack on all.", { official: "https://www.nato.int/" }),
  p("european-union", "European Union", "European Union", "international", [G, P], ["international-organizations", "regional-affairs", "world-trade", "technology-policy"], "A union of European countries with a shared market, law-making institutions and, for most members, a common currency.", { official: "https://european-union.europa.eu/" }),
  p("world-trade-organization", "World Trade Organization", "World Trade Organization", "international", [G, B], ["international-organizations", "world-trade", "trade-tariffs"], "Sets and monitors the rules for trade between countries.", { official: "https://www.wto.org/" }),
  p("world-health-organization", "World Health Organization", "World Health Organization", "international", [G, S], ["international-organizations", "public-health", "humanitarian"], "Coordinates the international response to disease and sets health standards.", { official: "https://www.who.int/" }),
  p("international-monetary-fund", "International Monetary Fund", "International Monetary Fund", "international", [G, B], ["international-organizations", "global-economy"], "Lends to countries in financial trouble and monitors the world economy.", { official: "https://www.imf.org/" }),
  p("world-bank", "World Bank", "World Bank", "international", [G, B], ["international-organizations", "global-economy"], "Finances development projects and publishes much of the country data used on this site.", { official: "https://www.worldbank.org/" }),
  p("african-union", "African Union", "African Union", "international", [G], ["international-organizations", "regional-affairs", "diplomacy"], "Represents the countries of Africa and runs peace operations and a continental free trade project.", { official: "https://au.int/" }),
  p("asean", "ASEAN", "ASEAN", "international", [G], ["international-organizations", "regional-affairs", "world-trade"], "Brings together the countries of Southeast Asia on trade, security and diplomacy.", { official: "https://asean.org/" }),
  p("brics", "BRICS", "BRICS", "international", [G, B], ["international-organizations", "geopolitics", "global-economy"], "A group of large emerging economies that coordinates outside Western-led institutions."),
  p("g20", "G20", "G20", "international", [G, B], ["international-organizations", "global-economy", "diplomacy"], "The main forum where the largest economies discuss financial and global issues."),
  p("opec", "OPEC", "OPEC", "international", [G, B], ["international-organizations", "industries", "financial-markets"], "Oil-producing countries that coordinate output to influence prices.", { official: "https://www.opec.org/" }),
  p("international-criminal-court", "International Criminal Court", "International Criminal Court", "international", [G], ["international-law", "conflicts-security"], "Tries individuals for genocide, war crimes and crimes against humanity.", { official: "https://www.icc-cpi.int/" }),
  p("international-court-of-justice", "International Court of Justice", "International Court of Justice", "international", [G], ["international-law", "diplomacy"], "The UN's main court, which settles legal disputes between states.", { official: "https://www.icj-cij.org/" }),
  p("red-cross", "Red Cross and Red Crescent Movement", "International Red Cross and Red Crescent Movement", "international", [G], ["humanitarian", "international-law"], "Humanitarian organizations that protect and assist people in war and disaster.", { official: "https://www.icrc.org/" }),

  // Government institutions and parties
  p("united-states-congress", "United States Congress", "United States Congress", "institution", [P], ["us-politics", "congress", "institutions"], "Writes federal law, controls federal spending and oversees the executive branch.", { official: "https://www.congress.gov/" }),
  p("supreme-court-of-the-united-states", "Supreme Court of the United States", "Supreme Court of the United States", "institution", [P], ["us-politics", "courts", "institutions"], "The highest US court and the final word on what the Constitution means.", { official: "https://www.supremecourt.gov/" }),
  p("federal-election-commission", "Federal Election Commission", "Federal Election Commission", "institution", [P], ["elections", "institutions"], "Enforces US campaign finance law and publishes candidates' financial reports.", { official: "https://www.fec.gov/" }),
  p("us-department-of-state", "US Department of State", "United States Department of State", "institution", [P, G], ["institutions", "diplomacy", "international-relations"], "Conducts US foreign policy.", { official: "https://www.state.gov/" }),
  p("democratic-party", "Democratic Party", "Democratic Party (United States)", "party", [P], ["parties", "us-politics", "elections"], "One of the two major US parties and the oldest active one.", { official: "https://democrats.org/" }),
  p("republican-party", "Republican Party", "Republican Party (United States)", "party", [P], ["parties", "us-politics", "elections"], "One of the two major US parties, founded in 1854 by opponents of the spread of slavery.", { official: "https://www.gop.com/" }),
  p("chinese-communist-party", "Chinese Communist Party", "Chinese Communist Party", "party", [P, G], ["parties", "international-politics", "ideologies"], "The ruling party of China since 1949."),
  p("bharatiya-janata-party", "Bharatiya Janata Party", "Bharatiya Janata Party", "party", [P], ["parties", "international-politics", "ideologies"], "A Hindu nationalist party and the largest in India's national politics since 2014."),
  p("labour-party-uk", "Labour Party (UK)", "Labour Party (UK)", "party", [P], ["parties", "international-politics"], "A British center-left party with roots in the trade union movement."),

  // Leaders and officials
  p("donald-trump", "Donald Trump", "Donald Trump", "person", [P, G], ["us-politics", "presidents", "trade-tariffs"], "The 45th and 47th president of the United States, whose use of tariffs and executive power has reshaped both parties.", { official: "https://www.whitehouse.gov/" }),
  p("jd-vance", "JD Vance", "JD Vance", "person", [P], ["us-politics", "presidents"], "Vice president of the United States from January 2025, and author of the memoir Hillbilly Elegy."),
  p("xi-jinping", "Xi Jinping", "Xi Jinping", "person", [P, G], ["international-politics", "presidents", "geopolitics"], "Leader of the Chinese Communist Party since 2012, who ended the two-term limit on China's presidency."),
  p("vladimir-putin", "Vladimir Putin", "Vladimir Putin", "person", [P, G], ["international-politics", "presidents", "geopolitics", "conflicts-security"], "Has led Russia as president or prime minister since 1999 and ordered the full-scale invasion of Ukraine in 2022."),
  p("volodymyr-zelenskyy", "Volodymyr Zelenskyy", "Volodymyr Zelenskyy", "person", [P, G], ["international-politics", "presidents", "conflicts-security"], "Elected president of Ukraine in 2019 and its leader through the war with Russia."),
  p("narendra-modi", "Narendra Modi", "Narendra Modi", "person", [P, G], ["international-politics", "presidents"], "Became prime minister of India, the world's most populous country, in 2014."),
  p("emmanuel-macron", "Emmanuel Macron", "Emmanuel Macron", "person", [P, G], ["international-politics", "presidents", "diplomacy"], "Elected president of France in 2017 and again in 2022, and an advocate of European strategic autonomy."),
  p("ursula-von-der-leyen", "Ursula von der Leyen", "Ursula von der Leyen", "person", [P, G], ["international-politics", "international-organizations", "regional-affairs"], "President of the European Commission from December 2019, the first woman in the post."),
  p("antonio-guterres", "António Guterres", "António Guterres", "person", [G], ["international-organizations", "diplomacy", "humanitarian"], "UN secretary-general from January 2017 through December 2026 and a former prime minister of Portugal."),
  p("benjamin-netanyahu", "Benjamin Netanyahu", "Benjamin Netanyahu", "person", [P, G], ["international-politics", "conflicts-security"], "Israel's longest-serving prime minister, who led the country during the Gaza war that began in October 2023 and left office in December 2026."),
  p("jerome-powell", "Jerome Powell", "Jerome Powell", "person", [B, P], ["inflation-interest-rates", "us-economy", "banking"], "Chaired the Federal Reserve from February 2018 through the pandemic and the inflation that followed, until May 2026."),
  p("kevin-warsh", "Kevin Warsh", "Kevin Warsh", "person", [B, P], ["inflation-interest-rates", "us-economy", "banking"], "Succeeded Jerome Powell as chair of the Federal Reserve in 2026. He had been a governor from 2006 to 2011."),
  p("christine-lagarde", "Christine Lagarde", "Christine Lagarde", "person", [B, G], ["inflation-interest-rates", "banking", "global-economy"], "President of the European Central Bank from November 2019 and a former head of the IMF."),

  // Historical political and economic figures
  p("abraham-lincoln", "Abraham Lincoln", "Abraham Lincoln", "person", [P], ["political-history", "presidents"], "US president during the Civil War who issued the Emancipation Proclamation.", { historical: true }),
  p("franklin-d-roosevelt", "Franklin D. Roosevelt", "Franklin D. Roosevelt", "person", [P, G], ["political-history", "presidents", "us-economy"], "US president from 1933 to 1945, who expanded the federal government through the New Deal.", { historical: true }),
  p("nelson-mandela", "Nelson Mandela", "Nelson Mandela", "person", [P, G], ["political-history", "presidents", "humanitarian"], "Spent 27 years in prison for opposing apartheid, then became South Africa's first Black president.", { historical: true }),
  p("eleanor-roosevelt", "Eleanor Roosevelt", "Eleanor Roosevelt", "person", [G, P], ["international-law", "political-history", "humanitarian"], "Chaired the committee that drafted the Universal Declaration of Human Rights.", { historical: true }),
  p("adam-smith", "Adam Smith", "Adam Smith", "person", [B], ["global-economy", "world-trade"], "Author of The Wealth of Nations, a founding text of economics.", { historical: true }),
  p("john-maynard-keynes", "John Maynard Keynes", "John Maynard Keynes", "person", [B], ["global-economy", "government-spending", "employment"], "Argued that governments should spend to end recessions, and helped design the Bretton Woods system.", { historical: true }),

  // Economic institutions
  p("federal-reserve", "Federal Reserve", "Federal Reserve", "institution", [B, P], ["us-economy", "banking", "inflation-interest-rates", "institutions", "financial-markets"], "The US central bank, whose interest-rate decisions affect borrowing costs worldwide.", { official: "https://www.federalreserve.gov/" }),
  p("european-central-bank", "European Central Bank", "European Central Bank", "institution", [B, G], ["banking", "inflation-interest-rates", "global-economy"], "Sets monetary policy for the countries that use the euro.", { official: "https://www.ecb.europa.eu/" }),
  p("bureau-of-labor-statistics", "Bureau of Labor Statistics", "Bureau of Labor Statistics", "institution", [B], ["employment", "inflation-interest-rates", "us-economy"], "Publishes the US jobs report and consumer price index.", { official: "https://www.bls.gov/" }),

  // Companies
  p("nvidia", "Nvidia", "Nvidia", "company", [T, B], ["semiconductors", "technology-companies", "artificial-intelligence", "companies"], "Designs the processors used to train and run most large AI models.", { official: "https://www.nvidia.com/", industry: "Technology" }),
  p("tsmc", "TSMC", "TSMC", "company", [T, B], ["semiconductors", "technology-companies", "companies"], "Manufactures most of the world's most advanced chips.", { official: "https://www.tsmc.com/", industry: "Technology" }),
  p("intel", "Intel", "Intel", "company", [T, B], ["semiconductors", "technology-companies", "companies"], "Made the first commercial microprocessor and dominated personal computer chips for decades.", { official: "https://www.intel.com/", industry: "Technology" }),
  p("asml", "ASML", "ASML Holding", "company", [T, B], ["semiconductors", "companies"], "The only maker of the extreme ultraviolet machines needed for leading-edge chips.", { official: "https://www.asml.com/", industry: "Technology" }),
  p("apple", "Apple", "Apple Inc.", "company", [T, B], ["consumer-technology", "technology-companies", "companies"], "Maker of the iPhone and one of the most valuable companies in the world.", { official: "https://www.apple.com/", industry: "Technology" }),
  p("microsoft", "Microsoft", "Microsoft", "company", [T, B], ["software", "cloud", "technology-companies", "artificial-intelligence", "companies"], "Supplies Windows, Office and Azure, and was an early investor in OpenAI.", { official: "https://www.microsoft.com/", industry: "Technology" }),
  p("alphabet", "Alphabet (Google)", "Alphabet Inc.", "company", [T, B], ["technology-companies", "cloud", "artificial-intelligence", "software", "companies"], "Parent company of Google, YouTube, Android and Google DeepMind.", { official: "https://abc.xyz/", industry: "Technology" }),
  p("amazon", "Amazon", "Amazon (company)", "company", [T, B], ["cloud", "technology-companies", "companies", "industries"], "The largest online retailer in the West and the largest cloud provider.", { official: "https://www.aboutamazon.com/", industry: "Retail" }),
  p("meta", "Meta", "Meta Platforms", "company", [T, B], ["technology-companies", "software", "companies", "language-models"], "Owner of Facebook, Instagram and WhatsApp, and developer of the Llama models.", { official: "https://about.meta.com/", industry: "Technology" }),
  p("openai", "OpenAI", "OpenAI", "company", [T, B], ["artificial-intelligence", "language-models", "technology-companies", "startups", "venture-capital"], "Developer of ChatGPT and the GPT series.", { official: "https://openai.com/", industry: "Technology" }),
  p("anthropic", "Anthropic", "Anthropic", "company", [T, B], ["artificial-intelligence", "language-models", "startups", "venture-capital"], "Developer of the Claude models, founded in 2021 by former OpenAI staff.", { official: "https://www.anthropic.com/", industry: "Technology" }),
  p("google-deepmind", "Google DeepMind", "Google DeepMind", "company", [T, S], ["artificial-intelligence", "language-models", "tech-research"], "The laboratory behind AlphaGo, AlphaFold and Gemini.", { official: "https://deepmind.google/", industry: "Technology" }),
  p("mistral-ai", "Mistral AI", "Mistral AI", "company", [T, B], ["artificial-intelligence", "language-models", "startups"], "A French developer of open-weight and commercial language models.", { official: "https://mistral.ai/", industry: "Technology" }),
  p("deepseek", "DeepSeek", "DeepSeek", "company", [T, B], ["artificial-intelligence", "language-models", "startups"], "A Chinese laboratory whose open-weight reasoning model drew worldwide attention in January 2025.", { official: "https://www.deepseek.com/", industry: "Technology" }),
  p("samsung-electronics", "Samsung Electronics", "Samsung Electronics", "company", [T, B], ["consumer-technology", "semiconductors", "companies"], "One of the largest makers of phones, memory chips and displays.", { official: "https://www.samsung.com/", industry: "Technology" }),
  p("boston-dynamics", "Boston Dynamics", "Boston Dynamics", "company", [T], ["robotics"], "Builds walking robots, including Spot and Atlas.", { official: "https://bostondynamics.com/", industry: "Technology" }),
  p("crowdstrike", "CrowdStrike", "CrowdStrike", "company", [T, B], ["cybersecurity", "software", "companies"], "A security company whose faulty update in July 2024 disabled millions of Windows computers.", { official: "https://www.crowdstrike.com/", industry: "Technology" }),
  p("spacex", "SpaceX", "SpaceX", "company", [S, T, B], ["space", "companies"], "Operates reusable rockets and the Starlink satellite network.", { official: "https://www.spacex.com/", industry: "Technology" }),
  p("jpmorgan-chase", "JPMorgan Chase", "JPMorgan Chase", "company", [B], ["banking", "financial-markets", "companies", "industries"], "The largest bank in the United States by assets.", { official: "https://www.jpmorganchase.com/", industry: "Banking" }),
  p("berkshire-hathaway", "Berkshire Hathaway", "Berkshire Hathaway", "company", [B], ["companies", "financial-markets", "industries"], "The conglomerate Warren Buffett built from a failing textile mill.", { official: "https://www.berkshirehathaway.com/", industry: "Banking" }),
  p("toyota", "Toyota", "Toyota", "company", [B], ["companies", "industries"], "One of the world's largest carmakers, whose production methods were widely copied.", { official: "https://global.toyota/en/", industry: "Automotive" }),
  p("tesla", "Tesla", "Tesla, Inc.", "company", [B, T], ["companies", "industries", "robotics", "technology-companies"], "Brought electric cars into the mainstream and is developing robotaxis.", { official: "https://www.tesla.com/", industry: "Automotive" }),
  p("byd", "BYD", "BYD Company", "company", [B, T], ["companies", "industries"], "A Chinese maker of batteries and electric vehicles that competes worldwide.", { official: "https://www.bydglobal.com/", industry: "Automotive" }),
  p("saudi-aramco", "Saudi Aramco", "Saudi Aramco", "company", [B, G], ["companies", "industries"], "The world's largest oil producer, controlled by the Saudi state.", { official: "https://www.aramco.com/", industry: "Energy" }),
  p("exxonmobil", "ExxonMobil", "ExxonMobil", "company", [B], ["companies", "industries"], "The largest US oil company and a descendant of Standard Oil.", { official: "https://corporate.exxonmobil.com/", industry: "Energy" }),
  p("walmart", "Walmart", "Walmart", "company", [B], ["companies", "industries", "employment"], "A retailer with about 2.1 million workers, and the largest private employer in the United States.", { official: "https://corporate.walmart.com/", industry: "Retail" }),
  p("pfizer", "Pfizer", "Pfizer", "company", [B, S], ["companies", "industries", "biotechnology", "medical-research"], "Developed the first authorized mRNA vaccine with BioNTech.", { official: "https://www.pfizer.com/", industry: "Healthcare" }),
  p("novo-nordisk", "Novo Nordisk", "Novo Nordisk", "company", [B, S], ["companies", "industries", "medical-research"], "A Danish drugmaker known for insulin and the obesity drug Wegovy.", { official: "https://www.novonordisk.com/", industry: "Healthcare" }),
  p("walt-disney-company", "The Walt Disney Company", "The Walt Disney Company", "company", [B], ["companies", "industries"], "Runs film studios, streaming services, television networks and theme parks.", { official: "https://thewaltdisneycompany.com/", industry: "Entertainment" }),
  p("nestle", "Nestlé", "Nestlé", "company", [B], ["companies", "industries"], "A multinational food and drink company whose brands include Nescafé, Maggi and KitKat.", { official: "https://www.nestle.com/", industry: "Food and hospitality" }),
  p("mcdonalds", "McDonald's", "McDonald's", "company", [B], ["companies", "industries"], "A restaurant chain so widespread that its prices are used to compare currencies.", { official: "https://corporate.mcdonalds.com/", industry: "Food and hospitality" }),

  // People in technology and business
  p("jensen-huang", "Jensen Huang", "Jensen Huang", "person", [T, B], ["semiconductors", "technology-companies", "artificial-intelligence"], "Co-founded Nvidia in 1993 and has led it since."),
  p("sam-altman", "Sam Altman", "Sam Altman", "person", [T, B], ["artificial-intelligence", "startups"], "Led OpenAI through the release of ChatGPT."),
  p("dario-amodei", "Dario Amodei", "Dario Amodei", "person", [T], ["artificial-intelligence", "language-models"], "Co-founder of Anthropic and a frequent voice on AI safety and policy."),
  p("demis-hassabis", "Demis Hassabis", "Demis Hassabis", "person", [T, S], ["artificial-intelligence", "biology", "neuroscience"], "Co-founded DeepMind and shared the 2024 Nobel Prize in Chemistry for AlphaFold."),
  p("geoffrey-hinton", "Geoffrey Hinton", "Geoffrey Hinton", "person", [T, S], ["artificial-intelligence", "tech-research"], "A pioneer of neural networks who shared the 2024 Nobel Prize in Physics."),
  p("fei-fei-li", "Fei-Fei Li", "Fei-Fei Li", "person", [T], ["artificial-intelligence", "tech-research"], "Led the creation of ImageNet, the dataset that helped start the deep learning era."),
  p("elon-musk", "Elon Musk", "Elon Musk", "person", [T, B], ["technology-companies", "companies", "space"], "Leads Tesla and SpaceX and bought Twitter, now X, in 2022."),
  p("tim-berners-lee", "Tim Berners-Lee", "Tim Berners-Lee", "person", [T], ["software", "tech-research"], "Invented the World Wide Web at CERN in 1989."),
  p("alan-turing", "Alan Turing", "Alan Turing", "person", [T], ["artificial-intelligence", "software", "tech-research"], "Laid the foundations of computer science and helped break the Enigma cipher.", { historical: true }),
  p("ada-lovelace", "Ada Lovelace", "Ada Lovelace", "person", [T], ["software", "tech-research"], "Published what is often called the first computer program in 1843.", { historical: true }),
  p("warren-buffett", "Warren Buffett", "Warren Buffett", "person", [B], ["financial-markets", "companies"], "Built Berkshire Hathaway into one of the largest US companies through long-term investing."),

  // Science
  p("national-institutes-of-health", "National Institutes of Health", "National Institutes of Health", "institution", [S], ["medical-research", "neuroscience", "genetics", "public-health", "neurology", "psychology"], "The largest public funder of biomedical research in the world.", { official: "https://www.nih.gov/" }),
  p("cdc", "Centers for Disease Control and Prevention", "Centers for Disease Control and Prevention", "institution", [S, P], ["public-health", "institutions"], "The main US public health agency.", { official: "https://www.cdc.gov/" }),
  p("fda", "Food and Drug Administration", "Food and Drug Administration", "institution", [S, P], ["medical-research", "biotechnology", "institutions"], "Approves drugs, vaccines and medical devices in the United States.", { official: "https://www.fda.gov/" }),
  p("nasa", "NASA", "NASA", "institution", [S], ["space", "environmental-science", "physics"], "The US space agency, responsible for Apollo, Hubble and the Mars rovers.", { official: "https://www.nasa.gov/" }),
  p("european-space-agency", "European Space Agency", "European Space Agency", "institution", [S, G], ["space"], "Coordinates space programs for its European member states.", { official: "https://www.esa.int/" }),
  p("isro", "ISRO", "ISRO", "institution", [S], ["space"], "India's space agency, which landed near the lunar south pole in 2023.", { official: "https://www.isro.gov.in/" }),
  p("cern", "CERN", "CERN", "institution", [S, T], ["physics", "tech-research"], "Operates the Large Hadron Collider, where the Higgs boson was found in 2012.", { official: "https://home.cern/" }),
  p("noaa", "NOAA", "National Oceanic and Atmospheric Administration", "institution", [S], ["environmental-science"], "Forecasts US weather and keeps some of the longest climate records.", { official: "https://www.noaa.gov/" }),
  p("allen-institute", "Allen Institute", "Allen Institute for Brain Science", "institution", [S], ["neuroscience", "biology"], "Publishes open maps and data on the brain.", { official: "https://alleninstitute.org/" }),
  p("wellcome-sanger-institute", "Wellcome Sanger Institute", "Wellcome Sanger Institute", "institution", [S], ["genetics", "biology"], "Sequenced about a third of the first human genome.", { official: "https://www.sanger.ac.uk/" }),
  p("mit", "Massachusetts Institute of Technology", "Massachusetts Institute of Technology", "university", [S, T], ["tech-research", "physics", "robotics", "chemistry"], "A research university central to computing, engineering and economics.", { official: "https://www.mit.edu/" }),
  p("stanford-university", "Stanford University", "Stanford University", "university", [S, T], ["tech-research", "neuroscience", "artificial-intelligence", "psychology"], "A research university closely tied to the growth of Silicon Valley.", { official: "https://www.stanford.edu/" }),
  p("university-of-cambridge", "University of Cambridge", "University of Cambridge", "university", [S], ["genetics", "physics", "chemistry", "biology"], "Where the structure of DNA and the electron were discovered.", { official: "https://www.cam.ac.uk/" }),
  p("university-of-tokyo", "University of Tokyo", "University of Tokyo", "university", [S], ["physics", "chemistry", "medical-research"], "Japan's leading research university.", { official: "https://www.u-tokyo.ac.jp/en/" }),
  p("jennifer-doudna", "Jennifer Doudna", "Jennifer Doudna", "person", [S], ["genetics", "biotechnology", "chemistry"], "Shared the 2020 Nobel Prize in Chemistry for CRISPR gene editing."),
  p("katalin-kariko", "Katalin Karikó", "Katalin Karikó", "person", [S], ["biotechnology", "medical-research"], "Her work on modified mRNA made COVID-19 vaccines possible and won a 2023 Nobel Prize."),
  p("rosalind-franklin", "Rosalind Franklin", "Rosalind Franklin", "person", [S], ["genetics", "chemistry", "biology"], "Her X-ray images were essential to finding the structure of DNA.", { historical: true }),
  p("santiago-ramon-y-cajal", "Santiago Ramón y Cajal", "Santiago Ramón y Cajal", "person", [S], ["neuroscience", "biology"], "Showed that the brain is made of separate cells, and drew them with lasting precision.", { historical: true }),
  p("marie-curie", "Marie Curie", "Marie Curie", "person", [S], ["physics", "chemistry"], "The first person to win Nobel Prizes in two sciences, for research on radioactivity.", { historical: true }),
  p("albert-einstein", "Albert Einstein", "Albert Einstein", "person", [S], ["physics"], "Developed the theories of relativity and helped found quantum physics.", { historical: true }),
  p("charles-darwin", "Charles Darwin", "Charles Darwin", "person", [S], ["biology", "environmental-science"], "Explained evolution by natural selection.", { historical: true }),
  p("sigmund-freud", "Sigmund Freud", "Sigmund Freud", "person", [S], ["psychology", "neurology"], "Founded psychoanalysis. Many of his claims are now rejected, though his influence on culture remains.", { historical: true }),
];

export const getProfile = (slug: string) => profiles.find((x) => x.slug === slug);
export const profileTypeLabel: Record<ProfileType, string> = {
  person: "Person", company: "Company", institution: "Institution",
  international: "International organization", party: "Political party", university: "University",
};
