import type { HubSlug, SourceRef } from "./types";

/** Every explainer follows the same ten parts, so readers always know where to look. */
export const EXPLAINER_PARTS = [
  ["overview", "Overview"], ["origins", "Origins"], ["development", "Historical development"], ["people", "Main people and institutions"],
  ["turning", "Important turning points"], ["today", "Current situation"], ["perspectives", "Major perspectives"], ["evidence", "Data and evidence"],
  ["unresolved", "Unresolved questions"], ["further", "Further exploration"],
] as const;
export type ExplainerPart = (typeof EXPLAINER_PARTS)[number][0];

export interface Explainer {
  slug: string;
  title: string;
  question: string;
  hub: HubSlug;
  timeline?: string;
  profiles: string[];
  indicators?: string[];
  /** What was compared with an original source, and when. Reads on from "Compared by AI with original sources:". */
  check?: { on: string; covers: string };
  parts: Record<ExplainerPart, string>;
  terms: { term: string; meaning: string }[];
  sources: SourceRef[];
}

export const explainers: Explainer[] = [
  {
    slug: "federal-reserve", title: "Understanding the US Federal Reserve", question: "What does the Fed do, and why do its decisions affect the whole world?",
    hub: "business", timeline: "federal-reserve", profiles: ["federal-reserve", "kevin-warsh", "jerome-powell", "european-central-bank"], indicators: ["us-interest-rate", "us-inflation", "us-unemployment"], check: { on: "2026-12-25", covers: "the structure of the Fed, the main dates in its history, the recession that ended the inflation of the 1970s and the interest rates since 2023" },
    parts: {
      overview: "The Federal Reserve is the central bank of the United States. Congress has told it to pursue two goals: stable prices and as many people in work as the economy can sustain. Its main tool is a short-term interest rate, the federal funds rate, which influences what everyone else pays to borrow.",
      origins: "For most of the 19th century the country had no central bank, and panics were common. After the panic of 1907, when a private banker had to organize the rescue, Congress spent several years designing an institution that could lend in an emergency. The Federal Reserve Act became law in December 1913.",
      development: "The early Fed was a loose federation of regional banks. It failed its first great test: during the Depression it let thousands of banks close. Reforms in 1935 centralized decisions, and an agreement with the Treasury in 1951 let it set rates without having to keep government borrowing cheap. Since 2008 it has also bought bonds on a very large scale.",
      people: "A seven-member Board of Governors sits in Washington. Twelve regional Reserve Banks supervise banks and gather local information. Rates are set by the Federal Open Market Committee: the governors plus five Reserve Bank presidents, four of whom rotate. The president nominates governors and the Senate confirms them.",
      turning: "Three moments define the modern institution. In 1979 Paul Volcker accepted a severe recession to end double-digit inflation. In 2008 rates reached zero and bond buying began. In 2022 the Fed raised rates at the fastest pace in four decades after inflation passed 9 percent.",
      today: "The Fed raised its target range to 5.25 to 5.5 percent in July 2023, held it for over a year, and cut it to 3.5 to 3.75 percent by December 2025. It then raised the range by a quarter point in September 2026 and again in December, to 4 to 4.25 percent. The indicator pages on this site show the latest published figures.",
      perspectives: "Supporters of independence argue that politicians facing elections will always prefer lower rates. Critics on the right say the Fed waited too long to fight inflation and has taken on too much. Critics on the left say rate rises fall hardest on workers. Some in both parties want more control by elected officials.",
      evidence: "Comparative research finds that countries with more independent central banks have tended to have lower inflation, though independence often comes with other strong institutions, so cause is hard to separate. Rate changes affect the economy with a delay that is commonly put at a year or more.",
      unresolved: "Economists disagree about the neutral rate, the level that neither speeds up nor slows down the economy. They also disagree about how far bond buying lowers long-term rates, and how much legal protection Fed officials have from dismissal.",
      further: "Follow the timeline for the events in order, then compare US inflation with other countries in the data library.",
    },
    terms: [
      { term: "Federal funds rate", meaning: "The rate banks charge each other for overnight loans. The Fed steers it within a target range." },
      { term: "Quantitative easing", meaning: "Buying bonds with newly created reserves to lower long-term interest rates." },
      { term: "Basis point", meaning: "One hundredth of a percentage point. A 25 basis point cut is 0.25 points." },
    ],
    sources: [
      { title: "FOMC statement, 9 December 2026", url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm", category: "Official statement" },
      { title: "Who we are, Federal Reserve Board", url: "https://www.federalreserve.gov/aboutthefed/fedexplained/who-we-are.htm", category: "Official statement" },
      { title: "The Fed Explained, Board of Governors", url: "https://www.federalreserve.gov/aboutthefed/the-fed-explained.htm", category: "Official statement" },
      { title: "Federal Reserve History", url: "https://www.federalreservehistory.org/", category: "Institutional report" },
      { title: "Overview: The History of the Federal Reserve, Federal Reserve History", url: "https://www.federalreservehistory.org/essays/federal-reserve-history", category: "Institutional report" },
      { title: "Three Great American Disinflations, Federal Reserve Board", url: "https://www.federalreserve.gov/pubs/ifdp/2007/898/ifdp898.htm", category: "Academic research" },
      { title: "Federal Reserve, Wikipedia", url: "https://en.wikipedia.org/wiki/Federal_Reserve", category: "Reference work" },
    ],
  },
  {
    slug: "us-electoral-system", title: "How the US presidential election works", question: "Why can a candidate win the presidency with fewer votes?",
    hub: "politics", timeline: "us-electoral-system", profiles: ["united-states-congress", "supreme-court-of-the-united-states", "federal-election-commission", "democratic-party", "republican-party"], check: { on: "2026-12-25", covers: "the number of electors, how states award them, the compromise that created them and the move to popular voting, the count in Congress, the 2024 result in the seven competitive states and the five elections in which the popular vote and the result differed" },
    parts: {
      overview: "Americans vote for president state by state. Each state has a number of electors equal to its seats in Congress, and in all but Maine and Nebraska the candidate with the most votes receives all of them. There are 538 electors, so 270 are needed to win.",
      origins: "The framers of the Constitution could not agree on who should choose the president. Electors were a compromise between election by Congress and a direct national vote. Counting three fifths of enslaved people toward a state's seats also gave southern states more electors.",
      development: "States originally let their legislatures pick electors, and most moved to popular voting by the 1830s. Amendments separated the votes for president and vice president, and extended the vote regardless of race, then sex, then to 18-year-olds. The Voting Rights Act of 1965 enforced rights that had existed on paper since 1870.",
      people: "States run elections, usually under a secretary of state, and counties do most of the work. The Federal Election Commission regulates campaign money but does not run voting. Parties choose nominees through primaries and caucuses. Congress counts the electoral votes on 6 January.",
      turning: "The disputed election of 1876 led to rules for counting votes. Bush v. Gore ended the 2000 recount in Florida. The attack on the Capitol on 6 January 2021 led Congress to rewrite the counting rules in 2022.",
      today: "Campaigns concentrate on a small group of competitive states. In 2024 these were usually listed as Arizona, Georgia, Michigan, Nevada, North Carolina, Pennsylvania and Wisconsin, and Donald Trump won all seven. The next presidential election is on 7 November 2028.",
      perspectives: "Defenders say the system makes candidates build support across regions and keeps disputes within single states. Opponents say it ignores voters in safe states and allows the national loser to win. Proposals range from a constitutional amendment to an interstate compact that would award electors to the national winner.",
      evidence: "The popular vote and electoral vote have disagreed in five elections: 1824, 1876, 1888, 2000 and 2016. The election map on this site shows how state results changed from 2000 to 2024, using certified totals.",
      unresolved: "It is unclear whether the interstate compact would survive a legal challenge, or whether Congress would need to approve it. Courts are still working out how far states may limit or expand mail voting. How districts may be drawn is also changing after the Supreme Court's 2026 decision in Louisiana v. Callais.",
      further: "Explore the election center for results by state, or read the timeline for how the rules developed.",
    },
    terms: [
      { term: "Elector", meaning: "A person chosen by a state to cast its official vote for president." },
      { term: "Swing state", meaning: "A state either party could realistically win." },
      { term: "Primary", meaning: "An election in which a party's voters choose its nominee." },
    ],
    sources: [
      { title: "About the Electoral College, National Archives", url: "https://www.archives.gov/electoral-college/about", category: "Official statement" },
      { title: "Electoral College, National Archives", url: "https://www.archives.gov/electoral-college", category: "Official statement" },
      { title: "Election results and voting information, FEC", url: "https://www.fec.gov/introduction-campaign-finance/election-results-and-voting-information/", category: "Official statement" },
      { title: "2024 Electoral College results, National Archives", url: "https://www.archives.gov/electoral-college/2024", category: "Official statement" },
      { title: "Electoral College questions and answers, National Archives", url: "https://www.archives.gov/electoral-college/faq", category: "Official statement" },
      { title: "Historical Background on Electors, Constitution Annotated, US Congress", url: "https://constitution.congress.gov/browse/essay/artII-S1-C2-2/ALDE_00013799/", category: "Official statement" },
      { title: "Compromises of the Convention, National Constitution Center", url: "https://constitutioncenter.org/education/classroom-resource-library/classroom/4.4-info-brief-compromises-of-the-convention", category: "Institutional report" },
      { title: "United States Electoral College, Wikipedia", url: "https://en.wikipedia.org/wiki/United_States_Electoral_College", category: "Reference work" },
    ],
  },
  {
    slug: "how-the-eu-works", title: "How the European Union works", question: "Who decides what in Brussels, and what can the EU make its members do?",
    hub: "global-affairs", timeline: "european-union", profiles: ["european-union", "ursula-von-der-leyen", "european-central-bank"], check: { on: "2026-12-25", covers: "what each institution does, the qualified majority rule, the date of the Lisbon Treaty, the 1951 and 1957 treaties, the size of the budget, the Brussels effect and the single market's effect on trade and incomes" },
    parts: {
      overview: "The European Union is a group of 27 countries that make some decisions together. In areas such as trade and competition, the EU decides for everyone. In others, such as health and taxation, members keep most of the power. It is more than an alliance and less than a federal state.",
      origins: "Six countries pooled coal and steel in 1951 so that no member could secretly prepare for war. The idea was practical: shared interests in ordinary matters would make conflict unthinkable.",
      development: "The common market followed in 1957. Membership grew in waves, the largest in 2004. The Maastricht Treaty created the European Union in its present form, the euro replaced many national currencies, and the Lisbon Treaty of 2009 set today's rules.",
      people: "The European Commission proposes laws and enforces them. The Council of the EU, made up of national ministers, and the directly elected European Parliament amend and pass them. The European Council of national leaders sets direction. The Court of Justice has the final say on EU law.",
      turning: "The debt crisis after 2009 forced members to build shared rescue tools. The British vote to leave in 2016 showed that integration could reverse. Russia's invasion of Ukraine in 2022 pushed the EU into arms funding, energy policy and enlargement.",
      today: "Many of the EU's recent laws concern technology, climate and economic security. Because companies often apply EU rules everywhere, its regulation reaches well beyond its borders, an effect sometimes called the Brussels effect.",
      perspectives: "Supporters say no European country is large enough to bargain alone with the United States or China. Critics say decisions are made too far from voters. Members also differ on migration, borrowing, and whether foreign policy should still need unanimity.",
      evidence: "Studies generally find that the single market raised trade and incomes, though estimates of how much vary widely. The EU's budget is small, at roughly 1 percent of members' national income, so its influence comes mainly from law.",
      unresolved: "Can a union of more than 30 members work if one can block foreign policy? How should it respond when a member weakens its own courts or press? How much defense should be organized in common?",
      further: "Open any member's country profile to compare its economy and history, or follow the timeline from 1950.",
    },
    terms: [
      { term: "Directive", meaning: "A law that sets a goal and lets each country choose how to reach it." },
      { term: "Regulation", meaning: "A law that applies directly in every member country." },
      { term: "Qualified majority", meaning: "At least 55 percent of member states representing 65 percent of the EU's population." },
    ],
    sources: [
      { title: "Qualified majority, Council of the EU", url: "https://www.consilium.europa.eu/en/council-eu/voting-system/qualified-majority/", category: "Official statement" },
      { title: "Types of institutions and bodies, European Union", url: "https://european-union.europa.eu/institutions-law-budget/institutions-and-bodies/types-institutions-and-bodies_en", category: "Official statement" },
      { title: "How the EU budget works, European Parliament", url: "https://eubudget.europarl.europa.eu/en/how-it-works/", category: "Official statement" },
      { title: "Treaty of Lisbon, European Parliament", url: "https://www.europarl.europa.eu/about-parliament/en/in-the-past/the-parliament-and-the-treaties/treaty-of-lisbon", category: "Official statement" },
      { title: "The single market's effect on trade and welfare, Banque de France", url: "https://www.banque-france.fr/system/files/2023-05/wp673.pdf", category: "Academic research" },
      { title: "The ABC of EU Law, Publications Office of the EU", url: "https://op.europa.eu/webpub/com/abc-of-eu-law/en/", category: "Official statement" },
      { title: "The Brussels Effect, Columbia Law School", url: "https://scholarship.law.columbia.edu/faculty_scholarship/271", category: "Academic research" },
      { title: "European Union, Wikipedia", url: "https://en.wikipedia.org/wiki/European_Union", category: "Reference work" },
    ],
  },
  {
    slug: "large-language-models", title: "How large language models work", question: "What is happening when a chatbot answers a question?",
    hub: "technology", timeline: "artificial-intelligence", profiles: ["openai", "anthropic", "google-deepmind", "nvidia"], check: { on: "2026-12-25", covers: "the 2017 transformer paper, the 2020 GPT-3 paper, the releases of ChatGPT and o1, training on human feedback, why models state false things and the mixed results of productivity studies" },
    parts: {
      overview: "A large language model is a neural network trained to predict the next piece of text. Given a prompt, it produces a likely continuation one token at a time. Further training turns that ability into something that follows instructions and holds a conversation.",
      origins: "Researchers have modeled language statistically since the 1950s. Neural versions became practical in the 2000s, but they read text in order and struggled with long passages.",
      development: "The transformer, published by Google researchers in 2017, let networks weigh every word in a passage at once and train in parallel. Models then grew from about 100 million adjustable values in 2018 to hundreds of billions within a few years.",
      people: "OpenAI, Anthropic, Google DeepMind, Meta, Mistral, DeepSeek and Alibaba are among the main developers. Most models are trained on processors designed by Nvidia or by Google. Universities and open-source groups test and adapt what the companies release.",
      turning: "GPT-3 showed in 2020 that scale brought new abilities. Training on human feedback made models easier to direct, and ChatGPT put one in front of the public in November 2022. From late 2024, models trained to reason through steps made large gains in mathematics and code.",
      today: "Models can now read images, use software tools and work through long tasks. They are built into search, office software and programming tools. The model directory on this site lists notable releases with links to their papers and documentation.",
      perspectives: "Some researchers think continued scaling will lead to systems that match people at most intellectual work. Others argue that prediction from text cannot produce reliable understanding. Writers and publishers have sued over training on copyrighted work, while developers argue that it is fair use.",
      evidence: "Performance on standard tests has risen quickly, but tests can leak into training data and reward guessing. Models still state false things fluently, which is known as hallucination. Studies of productivity show gains on some tasks and none, or losses, on others.",
      unresolved: "No one can yet fully explain why a model gives a particular answer. Open questions include how to verify what it says, how to prevent harmful use, how much energy it will need and who is liable when it is wrong.",
      further: "Read 'Attention Is All You Need' in the research library, then the timeline of artificial intelligence.",
    },
    terms: [
      { term: "Token", meaning: "A word or part of a word. Models read and write text in tokens." },
      { term: "Parameter", meaning: "One of the numbers adjusted during training. Large models have billions." },
      { term: "Context window", meaning: "How much text a model can consider at once." },
    ],
    sources: [
      { title: "Attention Is All You Need, arXiv", url: "https://arxiv.org/abs/1706.03762", category: "Academic research" },
      { title: "Language Models are Few-Shot Learners, arXiv", url: "https://arxiv.org/abs/2005.14165", category: "Academic research" },
      { title: "Introducing ChatGPT, OpenAI", url: "https://openai.com/index/chatgpt/", category: "Official statement" },
      { title: "Learning to reason with LLMs, OpenAI", url: "https://openai.com/index/learning-to-reason-with-llms/", category: "Official statement" },
      { title: "Seven Myths about AI and Productivity, California Management Review", url: "https://cmr.berkeley.edu/2025/10/seven-myths-about-ai-and-productivity-what-the-evidence-really-says/", category: "Analysis" },
      { title: "Aligning language models to follow instructions, OpenAI", url: "https://openai.com/index/instruction-following/", category: "Official statement" },
      { title: "Why Language Models Hallucinate, arXiv", url: "https://arxiv.org/pdf/2509.04664", category: "Academic research" },
      { title: "Large language model, Wikipedia", url: "https://en.wikipedia.org/wiki/Large_language_model", category: "Reference work" },
    ],
  },
  {
    slug: "reading-medical-research", title: "How to read a medical study", question: "How much should one new finding change your mind?",
    hub: "science", timeline: "genetics", profiles: ["national-institutes-of-health", "fda", "world-health-organization"], check: { on: "2026-12-25", covers: "the 1747 scurvy trial, the 1948 streptomycin trial, the ranking of evidence, the 1962 US drug law, the 2005 rule on registering trials, the 2005 Ioannidis paper, the three trial phases and the replication projects" },
    parts: {
      overview: "A headline usually reports one study. Knowledge in medicine comes from many studies that agree. The useful questions are how the study was done, who was in it, how large the effect was, and whether anyone has repeated it.",
      origins: "Controlled comparison is older than modern medicine. In 1747 the naval surgeon James Lind gave different remedies to sailors with scurvy and found that citrus fruit worked. The first widely recognized randomized drug trial tested streptomycin for tuberculosis and was published in 1948.",
      development: "The birth defects caused by thalidomide led the United States to require proof that drugs work, in 1962. The Nuremberg Code and the Declaration of Helsinki set rules for consent. From the 1990s, groups such as Cochrane began to combine trials systematically.",
      people: "Regulators such as the US Food and Drug Administration and the European Medicines Agency decide what can be sold. Public funders, including the National Institutes of Health, pay for basic research, while companies pay for most large drug trials. Journals and peer reviewers check papers before publication.",
      turning: "Since 2005 many journals have required trials to be registered in advance, which makes it harder to hide failures. A widely read 2005 paper by John Ioannidis argued that many published findings are false. During the COVID-19 pandemic, preprints released before review became common.",
      today: "New drugs usually pass through three phases of trials: safety and dose, then early effect and side effects, then a large comparison. Results appear in journals, in registries and often first in company press releases, which are the least detailed source.",
      perspectives: "Randomized trials are strong evidence about cause, but they can exclude older or sicker patients. Observational studies include more ordinary people but can mistake correlation for cause. Patients, regulators and insurers may reasonably weigh the same results differently.",
      evidence: "Evidence is often ranked: systematic reviews at the top, then randomized trials, observational studies, case reports and expert opinion. Look for absolute numbers. A drug that halves a risk from 2 in 1,000 to 1 in 1,000 helps one person in every thousand treated.",
      unresolved: "Large replication projects in psychology and cancer biology have failed to reproduce many results. Researchers still debate how to reward careful work over surprising work, and how to share trial data while protecting patients.",
      further: "Use the research feed to see new studies with their original abstracts, and check whether each is a preprint or peer reviewed. This page is general education and is not medical advice.",
    },
    terms: [
      { term: "Randomized controlled trial", meaning: "A study that assigns people to treatment or comparison by chance." },
      { term: "Confidence interval", meaning: "A range of effect sizes compatible with the data. A wide range means more uncertainty." },
      { term: "Preprint", meaning: "A paper shared before other scientists have formally reviewed it." },
    ],
    sources: [
      { title: "Streptomycin Treatment of Pulmonary Tuberculosis, BMJ", url: "https://doi.org/10.1136/bmj.2.4582.769", category: "Academic research" },
      { title: "Why Most Published Research Findings Are False, PLOS Medicine", url: "https://doi.org/10.1371/journal.pmed.0020124", category: "Academic research" },
      { title: "Milestones in US Food and Drug Law, US Food and Drug Administration", url: "https://www.fda.gov/about-fda/fda-history/milestones-us-food-and-drug-law", category: "Official statement" },
      { title: "Trial registration, International Committee of Medical Journal Editors", url: "https://www.icmje.org/news-and-editorials/update_2005.html", category: "Institutional report" },
      { title: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/", category: "Official statement" },
      { title: "Step 3: Clinical Research, US Food and Drug Administration", url: "https://www.fda.gov/patients/drug-development-process/step-3-clinical-research", category: "Official statement" },
      { title: "Investigating the replicability of preclinical cancer biology, eLife", url: "https://www.elifesciences.org/articles/71601", category: "Academic research" },
      { title: "James Lind and scurvy, PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3536506", category: "Academic research" },
      { title: "Evidence Hierarchy, University of Minnesota Libraries", url: "https://open.lib.umn.edu/evidencebasedpractice/chapter/evidencehierarchy/", category: "Institutional report" },
      { title: "Evidence-based medicine, Wikipedia", url: "https://en.wikipedia.org/wiki/Evidence-based_medicine", category: "Reference work" },
    ],
  },
];
/** Minutes to read the ten parts at 230 words a minute, a common average for adults reading nonfiction. */
export const readingMinutes = (x: Explainer) => Math.max(1, Math.round(Object.values(x.parts).join(" ").split(/\s+/).length / 230));
export const getExplainer = (slug: string) => explainers.find((x) => x.slug === slug);
