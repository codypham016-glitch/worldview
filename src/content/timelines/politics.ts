import type { Timeline } from "../types";

export const electoralSystem: Timeline = {
  slug: "us-electoral-system",
  title: "How Americans came to elect a president",
  hub: "politics",
  wiki: "United States Electoral College",
  summary:
    "The United States chooses its president through electors allocated to states. The rules, and who gets to vote under them, have changed repeatedly since 1787.",
  origins:
    "Delegates at the 1787 Constitutional Convention disagreed about whether Congress, state legislatures or the people should choose the president. Electors, chosen in a manner each state legislature decides, were the compromise.",
  early:
    "The first contests exposed gaps in the design. Electors originally cast two votes without separating president from vice president, which produced a tie in 1800 and a constitutional amendment four years later. Over the following decades states moved from legislative appointment to popular voting for electors.",
  consequences:
    "Because most states award all their electors to the statewide winner, campaigns concentrate on closely divided states, and a candidate can win the presidency while losing the national popular vote. That has happened in 1824, 1876, 1888, 2000 and 2016.",
  today:
    "There are 538 electors and 270 are needed to win. Forty-eight states and Washington, D.C. use winner-take-all; Maine and Nebraska award some electors by congressional district.",
  next:
    "The next presidential election is on 7 November 2028. Debate continues over the National Popular Vote Interstate Compact, how districts may be drawn after Louisiana v. Callais, and mail and early voting rules. The 2030 census will change the map used in 2032.",
  sources: [{ title: "2024 Electoral College results, National Archives", url: "https://www.archives.gov/electoral-college/2024", category: "Official statement" }, { title: "Electoral College questions and answers, National Archives", url: "https://www.archives.gov/electoral-college/faq", category: "Official statement" }, { title: "Historical Background on Electors, Constitution Annotated, US Congress", url: "https://constitution.congress.gov/browse/essay/artII-S1-C2-2/ALDE_00013799/", category: "Official statement" }],
  profiles: ["united-states-congress", "supreme-court-of-the-united-states", "democratic-party", "republican-party", "federal-election-commission"],
  subtopics: ["elections", "political-history", "presidents"],
  related: ["federal-reserve", "cold-war"],
  events: [
    {
      slug: "constitutional-convention",
      date: "1787-05-25",
      end: "1787-09-17",
      title: "The Constitutional Convention creates the Electoral College",
      place: "Philadelphia, Pennsylvania",
      summary:
        "Delegates replace the Articles of Confederation with a new constitution. Late in the summer they settle on electors, equal in number to each state's senators and representatives, to choose the president.",
      significance: "The allocation formula still sets how many electoral votes each state holds.",
      wiki: "Constitutional Convention (United States)",
      turning: true,
      sources: [{ title: "Constitution of the United States, National Archives", url: "https://www.archives.gov/founding-docs/constitution", category: "Official statement" }],
    },
    {
      slug: "election-of-1800",
      date: "1800",
      title: "A tied election goes to the House",
      place: "United States",
      summary:
        "Thomas Jefferson and his running mate Aaron Burr receive the same number of electoral votes. The House of Representatives takes 36 ballots to choose Jefferson.",
      significance: "The deadlock led directly to the Twelfth Amendment.",
      wiki: "1800 United States presidential election",
    },
    {
      slug: "twelfth-amendment",
      date: "1804-06-15",
      title: "The Twelfth Amendment separates the two offices",
      place: "United States",
      summary: "Ratification requires electors to cast distinct votes for president and vice president.",
      significance: "It made party tickets workable and remains the procedure in use.",
      wiki: "Twelfth Amendment to the United States Constitution",
    },
    {
      slug: "election-of-1824",
      date: "1824",
      title: "The popular vote leader loses in the House",
      place: "United States",
      summary:
        "Andrew Jackson leads in popular and electoral votes but lacks a majority. The House elects John Quincy Adams.",
      significance: "Anger over the outcome helped build the modern Democratic Party and mass campaigning.",
      wiki: "1824 United States presidential election",
    },
    {
      slug: "fifteenth-amendment",
      date: "1870-02-03",
      title: "The Fifteenth Amendment bars racial discrimination in voting",
      place: "United States",
      summary:
        "The amendment prohibits denying the vote because of race, color or previous condition of servitude.",
      significance:
        "Southern states later used poll taxes, literacy tests and violence to evade it, a gap that lasted into the 1960s.",
      wiki: "Fifteenth Amendment to the United States Constitution",
      turning: true,
      sources: [{ title: "15th Amendment, National Archives milestone documents", url: "https://www.archives.gov/milestone-documents/15th-amendment", category: "Official statement" }],
    },
    {
      slug: "disputed-election-of-1876",
      date: "1876",
      title: "A disputed count ends Reconstruction",
      place: "United States",
      summary:
        "Contested returns from several states leave the winner unclear. A special commission awards the presidency to Rutherford B. Hayes over Samuel Tilden.",
      significance:
        "Within two months Hayes ordered federal troops away from the statehouses of South Carolina and Louisiana, which ended federal protection of their Reconstruction governments. Congress later passed the Electoral Count Act of 1887 to govern disputes.",
      wiki: "1876 United States presidential election",
    },
    {
      slug: "nineteenth-amendment",
      date: "1920-08-18",
      title: "Women win the constitutional right to vote",
      place: "United States",
      summary: "Tennessee becomes the 36th state to ratify the Nineteenth Amendment, completing ratification.",
      significance: "It was the largest single expansion of the American electorate.",
      wiki: "Nineteenth Amendment to the United States Constitution",
      turning: true,
      sources: [{ title: "19th Amendment, National Archives milestone documents", url: "https://www.archives.gov/milestone-documents/19th-amendment", category: "Official statement" }],
    },
    {
      slug: "voting-rights-act",
      date: "1965-08-06",
      title: "The Voting Rights Act becomes law",
      place: "Washington, D.C.",
      summary:
        "President Lyndon Johnson signs a law banning literacy tests and requiring some jurisdictions to clear election changes with the federal government.",
      significance: "Black voter registration in the South rose sharply in the years that followed.",
      wiki: "Voting Rights Act of 1965",
      turning: true,
      sources: [{ title: "Voting Rights Act, National Archives milestone documents", url: "https://www.archives.gov/milestone-documents/voting-rights-act", category: "Official statement" }],
    },
    {
      slug: "twenty-sixth-amendment",
      date: "1971-07-01",
      title: "The voting age falls to 18",
      place: "United States",
      summary: "The Twenty-sixth Amendment is ratified about three months after Congress proposed it.",
      significance: "Ratification was the fastest of any amendment.",
      wiki: "Twenty-sixth Amendment to the United States Constitution",
    },
    {
      slug: "bush-v-gore",
      date: "2000-12-12",
      title: "Bush v. Gore ends the Florida recount",
      place: "Washington, D.C.",
      summary:
        "The Supreme Court halts a recount in Florida, where George W. Bush's certified margin was 537 votes. Bush wins the presidency while losing the national popular vote.",
      significance: "It prompted the Help America Vote Act of 2002, which funded new voting equipment.",
      wiki: "Bush v. Gore",
      people: ["supreme-court-of-the-united-states"],
    },
    {
      slug: "shelby-county-v-holder",
      date: "2013-06-25",
      title: "Shelby County v. Holder suspends federal preclearance",
      place: "Washington, D.C.",
      summary:
        "The Supreme Court strikes down the formula that decided which jurisdictions needed federal approval before changing voting rules.",
      significance: "States formerly covered could change election law without prior review.",
      wiki: "Shelby County v. Holder",
      people: ["supreme-court-of-the-united-states"],
    },
    {
      slug: "electoral-count-reform-act",
      date: "2022-12-29",
      title: "Congress rewrites the rules for counting electoral votes",
      place: "Washington, D.C.",
      summary:
        "After the January 6, 2021 attack on the Capitol, Congress clarifies that the vice president's role in the count is ceremonial and raises the threshold for objections.",
      significance: "It replaced procedures dating from 1887 and first applied to the 2024 election.",
      wiki: "Electoral Count Reform and Presidential Transition Improvement Act of 2022",
      people: ["united-states-congress"],
    },
    {
      slug: "louisiana-v-callais",
      date: "2026-04-29",
      title: "Louisiana v. Callais limits race-conscious districts",
      place: "Washington, D.C.",
      summary:
        "In a 6–3 decision the Supreme Court rules that a Louisiana map drawn with a second majority-Black district is an unconstitutional racial gerrymander.",
      significance: "It narrowed how Section 2 of the Voting Rights Act can be used to challenge district maps.",
      wiki: "Louisiana v. Callais",
      turning: true,
      people: ["supreme-court-of-the-united-states"],
    },
    {
      slug: "2026-midterms",
      date: "2026-11-03",
      title: "Democrats win both chambers in the midterms",
      place: "United States",
      summary:
        "Voters choose all 435 House members and 35 senators. Democrats win majorities in the House and the Senate, and a majority of governorships for the first time since 2010.",
      significance: "It was the third midterm in a row in which the president's party lost the House.",
      wiki: "2026 United States elections",
      people: ["democratic-party", "republican-party", "united-states-congress"],
    },
  ],
};
