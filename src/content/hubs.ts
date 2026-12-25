import type { HubSlug } from "./types";

export interface Subtopic {
  slug: string;
  name: string;
  intro: string;
  /** Wikipedia article used for the attributed overview. */
  wiki: string;
  /** Whole-word, case-insensitive terms that match news to this subtopic. */
  keywords: string[];
}

export interface Hub {
  slug: HubSlug;
  name: string;
  /** Longer description of the subject, matched by search but not shown. */
  aka: string;
  intro: string;
  /** Wikipedia article whose licensed photograph stands for the subject. */
  photo: string;
  /** Durable questions that frame the subject. */
  issues: { title: string; body: string; href: string }[];
  /** Current Events portal headings that belong to this hub. */
  portalCategories: string[];
  subtopics: Subtopic[];
  references: { name: string; url: string; note: string }[];
}

const s = (slug: string, name: string, wiki: string, intro: string, keywords: string[]): Subtopic => ({ slug, name, wiki, intro, keywords });

export const hubs: Hub[] = [
  {
    slug: "politics",
    photo: "Legislature",
    name: "Politics",
    aka: "Politics and Government",
    intro: "Who holds power, how they got it and what they are doing with it. Start with an election, a court ruling or a bill, and follow it back to the rules and history behind it.",
    issues: [
      { title: "How far presidential power reaches", body: "Executive orders, emergency powers and control over independent agencies are being tested in the courts.", href: "/explore/politics/presidents" },
      { title: "Who draws the districts", body: "Redistricting fights decide how closely a legislature's seats match its voters.", href: "/explore/politics/elections" },
      { title: "How the electoral system shapes campaigns", body: "The Electoral College concentrates presidential campaigns in a few closely divided states.", href: "/research/explainers/us-electoral-system" },
    ],
    portalCategories: ["Politics and elections", "Law and crime"],
    subtopics: [
      s("us-politics", "US politics", "Politics of the United States", "Federal politics in Washington and the arguments that shape it.", ["white house", "congress", "senate", "house of representatives", "trump", "vance", "republican", "republicans", "democrat", "democrats", "democratic party", "u.s. president", "governor", "supreme court of the united states", "capitol"]),
      s("international-politics", "International politics", "World politics", "Governments, coalitions and leadership changes outside the United States.", ["prime minister", "parliament", "coalition", "chancellor", "president of", "cabinet", "opposition leader", "referendum", "general election", "parliamentary election"]),
      s("elections", "Elections and campaigns", "Election", "Who is running, when people vote and how past elections turned out.", ["election", "elections", "electoral", "ballot", "election campaign", "campaign trail", "campaign finance", "candidate", "poll", "polling", "primary election", "primaries", "runoff", "voters", "vote", "midterm", "redistricting"]),
      s("congress", "Congress and legislatures", "Legislature", "The bodies that write laws, from the US Congress to national parliaments.", ["congress", "senate", "house of representatives", "parliament", "legislature", "lawmakers", "spending bill", "senate bill", "house bill", "bipartisan bill", "legislation", "knesset", "bundestag", "lok sabha", "national assembly"]),
      s("presidents", "Presidents and heads of government", "Head of government", "The people who lead governments and the limits on what they can do.", ["president", "prime minister", "chancellor", "executive order", "inauguration", "resigns", "sworn in", "impeachment", "cabinet"]),
      s("parties", "Political parties and movements", "Political party", "How parties and movements form, compete and change.", ["political party", "ruling party", "opposition party", "party leader", "party leadership", "coalition", "movement", "republican", "democratic party", "labour party", "conservative party", "far-right", "left-wing", "opposition"]),
      s("courts", "Supreme courts and judicial systems", "Judiciary", "Courts that interpret constitutions and check governments.", ["supreme court", "constitutional court", "court", "judge", "ruling", "justice", "appeals court", "lawsuit", "indicted", "sentenced", "convicted"]),
      s("public-policy", "Public policy", "Public policy", "Government decisions on health, housing, immigration, schools and more.", ["policy", "healthcare", "medicaid", "medicare", "immigration", "housing", "welfare", "social security", "education department", "regulation", "ban"]),
      s("ideologies", "Political ideologies", "Ideology", "The ideas behind political arguments, from liberalism to nationalism.", ["liberalism", "conservatism", "socialism", "nationalism", "populism", "far-right", "far-left", "communist", "islamist"]),
      s("institutions", "Government institutions", "Separation of powers", "The agencies and offices that carry out government work.", ["federal agency", "government agency", "department of", "ministry", "commission", "federal bureau", "inspector general", "homeland security", "justice department", "government shutdown"]),
      s("political-history", "Political history", "Political history", "Constitutions, movements and elections that produced today's politics.", ["former president", "constitution", "constitutional amendment"]),
    ],
    references: [
      { name: "Congress.gov", url: "https://www.congress.gov/", note: "Bills, votes and the Congressional Record" },
      { name: "Federal Register", url: "https://www.federalregister.gov/", note: "Executive orders, rules and notices" },
      { name: "Supreme Court of the United States", url: "https://www.supremecourt.gov/", note: "Opinions, orders and the argument calendar" },
      { name: "Federal Election Commission", url: "https://www.fec.gov/", note: "Campaign finance and official results" },
      { name: "Ballotpedia", url: "https://ballotpedia.org/", note: "Candidates and ballot measures" },
      { name: "Pew Research Center", url: "https://www.pewresearch.org/", note: "Public opinion research" },
    ],
  },
  {
    slug: "global-affairs",
    photo: "International relations",
    name: "World",
    aka: "Global Affairs and International Relations",
    intro: "How countries cooperate, compete and fight. Use the map and country pages to place a headline, then the timelines to see how the situation formed.",
    issues: [
      { title: "Ongoing wars and crises", body: "Follow each conflict as a dated series of reported developments, with every entry linked to its source.", href: "/live#developing" },
      { title: "A divided Security Council", body: "Vetoes by permanent members have blocked action on several wars, and reform has stalled.", href: "/history/united-nations" },
      { title: "How far the EU should enlarge", body: "Ukraine, Moldova and the Western Balkans are waiting to join a union that decides much by unanimity.", href: "/history/european-union" },
    ],
    portalCategories: ["Armed conflicts and attacks", "International relations", "Disasters and accidents"],
    subtopics: [
      s("geopolitics", "Geopolitics", "Geopolitics", "How geography, resources and military power shape what countries do.", ["china", "russia", "nato", "taiwan", "arctic", "greenland", "south china sea", "strategic", "sphere of influence", "rare earth"]),
      s("international-relations", "International relations", "International relations", "Relationships between governments, from alliances to open rivalry.", ["relations", "bilateral", "summit", "foreign minister", "ambassador", "embassy", "alliance", "agreement"]),
      s("conflicts-security", "Armed conflicts and security", "War", "Wars, insurgencies and the efforts to end them, with background and humanitarian context.", ["war", "airstrike", "attack", "killed", "troops", "military", "missile", "drone", "ceasefire", "insurgency", "militants", "clashes", "offensive"]),
      s("diplomacy", "Diplomacy", "Diplomacy", "Negotiations, treaties and the people who conduct them.", ["talks", "negotiations", "treaty", "diplomatic", "envoy", "peace deal", "ceasefire", "mediator", "sanctions", "agreement"]),
      s("international-organizations", "International organizations", "International organization", "The institutions countries created to act together.", ["united nations", "security council", "nato", "european union", "world health organization", "international monetary fund", "world bank", "african union", "asean", "brics", "g20", "world trade organization"]),
      s("humanitarian", "Humanitarian issues", "Humanitarian crisis", "Displacement, hunger and disaster, and the agencies that respond.", ["refugees", "refugee", "displaced", "famine", "humanitarian", "aid", "cholera", "earthquake", "flood", "floods", "landslide", "cyclone", "hunger"]),
      s("world-trade", "Global trade", "International trade", "Trade as foreign policy: agreements, sanctions and supply routes.", ["trade", "tariff", "tariffs", "export", "exports", "sanctions", "shipping", "strait", "trade agreement", "embargo"]),
      s("international-law", "International law", "International law", "Treaties and courts that bind states, and what happens when they are ignored.", ["international criminal court", "international court of justice", "war crimes", "genocide", "extradition", "treaty", "geneva convention", "human rights"]),
      s("regional-affairs", "Regional affairs", "Regionalism (international relations)", "Developments in Africa, the Americas, Asia, Europe, the Middle East and Oceania.", ["africa", "sahel", "middle east", "southeast asia", "latin america", "europe", "balkans", "central asia", "pacific", "caribbean"]),
    ],
    references: [
      { name: "United Nations", url: "https://www.un.org/en/", note: "Security Council, General Assembly and agencies" },
      { name: "ReliefWeb", url: "https://reliefweb.int/", note: "Humanitarian reports by country" },
      { name: "World Bank Open Data", url: "https://data.worldbank.org/", note: "Development indicators for every country" },
      { name: "Council on Foreign Relations", url: "https://www.cfr.org/", note: "Backgrounders and conflict tracking" },
      { name: "NATO", url: "https://www.nato.int/", note: "Official texts and statements" },
      { name: "European Union", url: "https://european-union.europa.eu/", note: "Institutions, law and policy" },
    ],
  },
  {
    slug: "business",
    photo: "Economy of the United States",
    name: "Business",
    aka: "Business and Economics",
    intro: "Prices, jobs, trade and the companies behind them. Every indicator here comes with a definition, its history and an explanation of why it matters.",
    issues: [
      { title: "Where interest rates go next", body: "Central banks are weighing inflation against slower growth and high public debt.", href: "/history/federal-reserve" },
      { title: "Tariffs as policy", body: "Trade barriers have returned after decades of decline, and supply chains are adjusting.", href: "/history/global-trade" },
      { title: "How much AI spending pays off", body: "Technology companies are investing at a historic rate in data centers and chips.", href: "/explore/technology/semiconductors" },
    ],
    portalCategories: ["Business and economy"],
    subtopics: [
      s("us-economy", "US economy", "Economy of the United States", "Growth, prices, jobs and spending in the world's largest economy.", ["federal reserve", "u.s. economy", "gdp", "inflation", "unemployment", "jobs report", "consumer spending", "recession", "treasury"]),
      s("global-economy", "Global economy", "World economy", "How growth and crises move between countries.", ["global economy", "world bank", "international monetary fund", "imf", "growth forecast", "emerging markets", "debt relief", "bailout", "gdp"]),
      s("financial-markets", "Financial markets", "Financial market", "Shares, bonds, currencies and commodities.", ["stock market", "stocks", "share price", "shareholders", "bonds", "bond market", "wall street", "nasdaq", "dow jones", "s&p 500", "oil price", "oil prices", "gold price", "gold prices", "bitcoin", "currency"]),
      s("banking", "Banking", "Bank", "How banks lend, fail and are regulated.", ["banks", "banking", "bankers", "lender", "deposits", "bank deposits", "credit rating", "central bank", "jpmorgan", "goldman sachs", "hsbc"]),
      s("inflation-interest-rates", "Inflation and interest rates", "Inflation", "Why prices rise and what central banks do about it.", ["inflation", "interest rate", "interest rates", "rate cut", "rate hike", "consumer price", "federal reserve", "european central bank", "bank of england", "bank of japan"]),
      s("employment", "Employment", "Employment", "Jobs, wages, strikes and the changing workplace.", ["jobs", "unemployment", "layoffs", "job cuts", "on strike", "strike action", "striking workers", "walkout", "trade union", "trade unions", "labor union", "labor unions", "wages", "minimum wage", "employment"]),
      s("trade-tariffs", "Trade and tariffs", "Tariff", "Taxes on imports, trade agreements and disputes.", ["tariff", "tariffs", "trade war", "trade deal", "imports", "exports", "customs duties", "customs duty", "customs union", "trade agreement"]),
      s("government-spending", "Government spending", "Government spending", "Budgets, taxes, deficits and public debt.", ["budget", "deficit", "debt", "spending bill", "tax", "taxes", "fiscal", "austerity", "government shutdown", "bailout"]),
      s("companies", "Companies and corporations", "Corporation", "The largest companies, what they make and how they are changing.", ["company", "ceo", "merger", "acquisition", "acquires", "earnings", "profit", "bankruptcy", "antitrust", "product recall"]),
      s("startups", "Entrepreneurship and startups", "Startup company", "New companies and the conditions that help them grow.", ["startup", "startups", "founder", "entrepreneur", "initial public offering", "ipo", "unicorn"]),
      s("venture-capital", "Venture capital", "Venture capital", "Investors who fund young companies in return for ownership.", ["venture capital", "funding round", "series a", "series b", "valuation", "investors", "raises $"]),
      s("industries", "Industry developments", "Industry (economics)", "Banking, cars, energy, retail, healthcare, technology, entertainment and food.", ["automaker", "electric vehicle", "airline", "retailer", "oil", "natural gas", "gas prices", "pharmaceutical", "box office", "manufacturing", "restaurant chain", "restaurants"]),
    ],
    references: [
      { name: "FRED, Federal Reserve Bank of St. Louis", url: "https://fred.stlouisfed.org/", note: "US and international time series" },
      { name: "Bureau of Labor Statistics", url: "https://www.bls.gov/", note: "Jobs, prices and wages" },
      { name: "Bureau of Economic Analysis", url: "https://www.bea.gov/", note: "GDP, income and trade" },
      { name: "US Census Bureau", url: "https://www.census.gov/", note: "Population, business and trade data" },
      { name: "OECD Data", url: "https://www.oecd.org/en/data.html", note: "Comparisons between advanced economies" },
      { name: "SEC EDGAR", url: "https://www.sec.gov/edgar/search/", note: "Filings by public companies" },
    ],
  },
  {
    slug: "technology",
    photo: "TSMC",
    name: "Technology",
    aka: "Artificial Intelligence and Technology",
    intro: "What is being built, who is building it and how it works. The model directory and timelines separate what a system does from what is claimed for it.",
    issues: [
      { title: "How AI should be governed", body: "The European Union has a comprehensive law. The United States and China are taking different routes.", href: "/explore/technology/technology-policy" },
      { title: "Who controls advanced chips", body: "Production depends on a few companies, and export controls have made chips a tool of foreign policy.", href: "/history/semiconductors" },
      { title: "What language models can and cannot do", body: "They write and code fluently, and they still state false things with confidence.", href: "/research/explainers/large-language-models" },
    ],
    portalCategories: ["Science and technology"],
    subtopics: [
      s("artificial-intelligence", "Artificial intelligence", "Artificial intelligence", "Systems that learn from data to perform tasks associated with human thought.", ["artificial intelligence", "ai", "machine learning", "deep learning", "openai", "anthropic", "deepmind", "chatbot", "neural network"]),
      s("language-models", "Large language models", "Large language model", "Models trained on text that can write, summarize, translate and code.", ["language model", "language models", "llm", "chatgpt", "gpt", "claude", "gemini", "llama", "deepseek", "mistral", "chatbot"]),
      s("robotics", "Robotics", "Robotics", "Machines that sense and act in the physical world.", ["robot", "robots", "robotics", "humanoid", "autonomous vehicle", "self-driving", "robotaxi", "drone delivery"]),
      s("semiconductors", "Semiconductors", "Semiconductor industry", "Chips, the machines that make them and the politics around them.", ["semiconductor", "semiconductors", "chip", "chips", "nvidia", "tsmc", "asml", "intel corp", "intel chips", "chipmaker", "gpu"]),
      s("software", "Software", "Software", "Operating systems, applications and the open-source projects underneath.", ["software", "app", "open source", "software developer", "software developers", "microsoft windows", "windows 11", "linux", "outage", "operating system"]),
      s("cybersecurity", "Cybersecurity", "Computer security", "Attacks on computer systems and the work of defending them.", ["cyberattack", "hackers", "hacked", "ransomware", "data breach", "malware", "cybersecurity", "security vulnerability", "software vulnerability", "spyware"]),
      s("consumer-technology", "Consumer technology", "Consumer electronics", "Phones, computers, cars and devices people use every day.", ["iphone", "smartphone", "android", "headset", "laptop", "gadget", "apple", "samsung", "wearable"]),
      s("cloud", "Cloud computing", "Cloud computing", "Rented computing power and the data centers that supply it.", ["cloud computing", "cloud services", "cloud provider", "data center", "data centers", "data centre", "aws", "azure", "amazon web services"]),
      s("technology-companies", "Technology companies", "Big Tech", "The firms that dominate computing, and the ones challenging them.", ["google", "alphabet", "microsoft", "apple", "amazon", "meta", "nvidia", "tesla", "openai", "bytedance", "tiktok"]),
      s("technology-policy", "Technology policy and regulation", "Regulation of artificial intelligence", "Laws on privacy, competition, AI, content and children's safety online.", ["antitrust", "regulation", "privacy", "ai act", "social media ban", "export controls", "digital services act", "online safety", "tech law"]),
      s("tech-research", "Scientific and technical research", "Computer science", "New results from universities and company laboratories.", ["quantum", "ai researchers", "computer scientists", "breakthrough", "supercomputer", "nuclear fusion", "prototype"]),
    ],
    references: [
      { name: "arXiv", url: "https://arxiv.org/", note: "Preprints in computer science, physics and mathematics" },
      { name: "NIST AI Risk Management Framework", url: "https://www.nist.gov/itl/ai-risk-management-framework", note: "US guidance on AI risk" },
      { name: "EU AI Act, European Commission", url: "https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai", note: "The law and its timetable" },
      { name: "Stanford AI Index", url: "https://hai.stanford.edu/ai-index", note: "Annual data on AI progress" },
      { name: "CISA", url: "https://www.cisa.gov/", note: "US cybersecurity alerts" },
      { name: "Epoch AI", url: "https://epoch.ai/", note: "Data on notable AI models" },
    ],
  },
  {
    slug: "science",
    photo: "Hubble Space Telescope",
    name: "Science",
    aka: "Science and Medicine",
    intro: "What researchers have found, how sure they are and what is still unknown. One study is rarely the last word, so research here is labeled by how far it has been checked.",
    issues: [
      { title: "What counts as established", body: "Preprints, single trials and scientific consensus carry very different weight.", href: "/research/explainers/reading-medical-research" },
      { title: "Editing genes in patients", body: "The first CRISPR medicine is approved. Cost, safety and access are the next questions.", href: "/history/genetics" },
      { title: "A new race to the Moon", body: "The United States and China both plan crewed landings, and private companies carry much of the work.", href: "/history/space-exploration" },
    ],
    portalCategories: ["Science and technology", "Health and environment"],
    subtopics: [
      s("neuroscience", "Neuroscience", "Neuroscience", "How nervous systems develop, work and change.", ["neuroscience", "brain", "neurons", "neural circuits", "cognition", "brain-computer interface"]),
      s("neurology", "Neurology", "Neurology", "Diseases of the brain and nerves, including stroke, epilepsy and dementia.", ["alzheimer", "alzheimer's", "parkinson", "parkinson's", "stroke", "epilepsy", "dementia", "multiple sclerosis", "neurological"]),
      s("psychology", "Psychology", "Psychology", "Mind and behavior, from perception to mental health.", ["psychology", "mental health", "clinical depression", "antidepressants", "anxiety disorder", "human behavior", "human behaviour", "psychiatric"]),
      s("biology", "Biology", "Biology", "Living things, from single cells to ecosystems.", ["species", "biology", "evolutionary", "fossil", "dinosaur", "stem cells", "human cells", "living cells", "bacteria", "wildlife"]),
      s("genetics", "Genetics", "Genetics", "Genes, inheritance and the tools that read and edit them.", ["gene editing", "genes", "genetic", "genome", "dna", "crispr", "gene therapy", "mutation"]),
      s("biotechnology", "Biotechnology", "Biotechnology", "Using living systems to make medicines, food and materials.", ["biotech", "biotechnology", "mrna", "vaccine", "gene editing", "antibody", "clinical trial"]),
      s("public-health", "Public health", "Public health", "Preventing disease in whole populations.", ["outbreak", "epidemic", "virus", "measles", "ebola", "cholera", "influenza", "bird flu", "mpox", "vaccination", "world health organization", "public health", "covid-19"]),
      s("medical-research", "Medical research", "Medical research", "Trials, treatments and the evidence behind them.", ["clinical trial", "clinical trials", "drug trial", "new drug", "drug approval", "weight-loss drug", "cancer drug", "medicines", "new treatment", "treatments", "medical treatment", "cancer", "fda", "patients", "therapy", "disease", "diabetes", "obesity"]),
      s("space", "Space and astronomy", "Astronomy", "Missions, telescopes and discoveries beyond Earth.", ["nasa", "spacex", "rocket launch", "space rocket", "satellites", "satellite launch", "moon", "mars", "asteroid", "telescope", "astronaut", "orbit", "space station", "spacecraft", "lunar"]),
      s("physics", "Physics", "Physics", "Matter, energy and the laws that govern them.", ["physics", "physicists", "cern", "particle physics", "subatomic", "quantum", "nuclear fusion", "fusion energy", "gravitational waves"]),
      s("chemistry", "Chemistry", "Chemistry", "How substances are built and how they change.", ["chemistry", "chemists", "chemical reaction", "molecule", "catalyst", "battery", "materials science", "new material", "chemical compound"]),
      s("environmental-science", "Environmental science", "Environmental science", "Climate, oceans, air and ecosystems.", ["climate crisis", "climate summit", "climate policy", "global warming", "climate change", "emissions", "heatwave", "wildfire", "glacier", "coral", "biodiversity", "pollution", "conservation", "temperature record"]),
    ],
    references: [
      { name: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/", note: "Biomedical research abstracts" },
      { name: "NASA", url: "https://www.nasa.gov/", note: "Missions, images and data" },
      { name: "World Health Organization", url: "https://www.who.int/", note: "Outbreak news and health data" },
      { name: "National Institutes of Health", url: "https://www.nih.gov/", note: "Health research and patient information" },
      { name: "Crossref", url: "https://search.crossref.org/", note: "Look up any paper by title or DOI" },
      { name: "Cochrane Library", url: "https://www.cochranelibrary.com/", note: "Systematic reviews of medical evidence" },
    ],
  },
];

export const getHub = (slug: string) => hubs.find((h) => h.slug === slug);
export const allSubtopics = hubs.flatMap((hub) => hub.subtopics.map((t) => ({ ...t, hub })));

/** Categories from the product plan that do not have a hub yet. Listed as planned, never linked. */
export const plannedCategories = [
  { name: "Law and Justice", scope: "Courts, constitutional law, civil rights and legal history" },
  { name: "Environment and Energy", scope: "Climate, energy sources, conservation and policy" },
  { name: "Education", scope: "Schools, universities and education policy" },
  { name: "Sports", scope: "Major leagues, tournaments and governing bodies" },
  { name: "Entertainment and Culture", scope: "Film, music, literature, gaming and the arts" },
  { name: "Food and Culinary", scope: "Cuisine, food science, restaurants and culinary history" },
];
