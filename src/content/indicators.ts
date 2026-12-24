import type { HubSlug } from "./types";

export type Format = "number" | "usd" | "percent" | "years" | "per1000" | "tonnes";

export interface CountryIndicator {
  slug: string;
  /** World Bank World Development Indicators code. */
  code: string;
  name: string;
  short: string;
  format: Format;
  hub: HubSlug;
  definition: string;
  why: string;
  /** Whether a rate should start its axis at zero. Totals always do. */
  zero?: boolean;
}

export const countryIndicators: CountryIndicator[] = [
  { slug: "population", code: "SP.POP.TOTL", name: "Population", short: "Population", format: "number", hub: "global-affairs", zero: true, definition: "Everyone living in a country, regardless of legal status, at mid-year.", why: "It is the base for almost every comparison between countries, and its growth or decline shapes schools, pensions and labor markets." },
  { slug: "gdp", code: "NY.GDP.MKTP.CD", name: "Gross domestic product", short: "GDP", format: "usd", hub: "business", zero: true, definition: "The value of all goods and services produced in a year, in current US dollars.", why: "It is the usual measure of an economy's size. Values are not adjusted for inflation, and exchange rates move them." },
  { slug: "gdp-per-capita", code: "NY.GDP.PCAP.CD", name: "GDP per person", short: "GDP per person", format: "usd", hub: "business", zero: true, definition: "GDP divided by population, in current US dollars.", why: "It gives a rough sense of average income, though it says nothing about how income is shared or what it buys locally." },
  { slug: "inflation", code: "FP.CPI.TOTL.ZG", name: "Inflation, consumer prices", short: "Inflation", format: "percent", hub: "business", definition: "The yearly change in the cost of a typical basket of goods and services.", why: "Rising prices reduce what wages and savings can buy, and they drive interest-rate decisions." },
  { slug: "gdp-growth", code: "NY.GDP.MKTP.KD.ZG", name: "GDP growth", short: "GDP growth", format: "percent", hub: "business", definition: "The yearly change in GDP after removing inflation.", why: "It shows whether an economy is expanding or shrinking." },
  { slug: "unemployment", code: "SL.UEM.TOTL.ZS", name: "Unemployment", short: "Unemployment", format: "percent", hub: "business", zero: true, definition: "The share of people who want work, are available and cannot find it, as modeled by the International Labour Organization.", why: "It measures wasted potential and hardship, though it leaves out people who have stopped looking." },
  { slug: "trade", code: "NE.TRD.GNFS.ZS", name: "Trade as a share of GDP", short: "Trade share", format: "percent", hub: "global-affairs", zero: true, definition: "Exports plus imports of goods and services, divided by GDP.", why: "It shows how exposed a country is to tariffs, shipping disruptions and demand abroad." },
  { slug: "life-expectancy", code: "SP.DYN.LE00.IN", name: "Life expectancy at birth", short: "Life expectancy", format: "years", hub: "science", definition: "How long a newborn would live if today's death rates stayed the same.", why: "It sums up a population's health in one number and moves sharply in wars and epidemics." },
  { slug: "child-mortality", code: "SH.DYN.MORT", name: "Child mortality", short: "Child mortality", format: "per1000", hub: "science", zero: true, definition: "Deaths before age five for every 1,000 live births.", why: "Most of these deaths can be prevented, so it reflects basic healthcare, nutrition and clean water." },
  { slug: "internet-users", code: "IT.NET.USER.ZS", name: "People using the internet", short: "Internet users", format: "percent", hub: "technology", zero: true, definition: "The share of people who used the internet in the last three months.", why: "Access affects education, work and news, and gaps between countries remain large." },
  { slug: "military-spending", code: "MS.MIL.XPND.GD.ZS", name: "Military spending as a share of GDP", short: "Military spending", format: "percent", hub: "global-affairs", zero: true, definition: "Defense budgets as a share of GDP, compiled by the Stockholm International Peace Research Institute.", why: "It shows the weight a country gives to defense, and it is central to arguments within NATO." },
  { slug: "co2-per-person", code: "EN.GHG.CO2.PC.CE.AR5", name: "CO₂ emissions per person", short: "CO₂ per person", format: "tonnes", hub: "science", zero: true, definition: "Carbon dioxide from energy and industry, in metric tons per person. Land use is excluded.", why: "It allows fair comparison between large and small countries' contributions to climate change." },
];
export const getIndicator = (slug: string) => countryIndicators.find((x) => x.slug === slug);

export interface UsIndicator {
  slug: string;
  /** FRED series and, where needed, the transformation FRED should apply. */
  series: string;
  transform?: "pc1" | "chg";
  name: string;
  unit: string;
  format: "percent" | "billions" | "millions-usd" | "thousands";
  agency: string;
  frequency: string;
  definition: string;
  why: string;
}
export const usIndicators: UsIndicator[] = [
  { slug: "us-inflation", series: "CPIAUCSL", transform: "pc1", name: "Inflation", unit: "percent change from a year earlier", format: "percent", agency: "Bureau of Labor Statistics", frequency: "Monthly", definition: "Change in the consumer price index over 12 months, seasonally adjusted.", why: "The Federal Reserve aims for 2 percent on a related measure. Above that, it usually keeps interest rates higher." },
  { slug: "us-unemployment", series: "UNRATE", name: "Unemployment", unit: "percent of the labor force", format: "percent", agency: "Bureau of Labor Statistics", frequency: "Monthly", definition: "People without a job who looked for one in the past four weeks.", why: "It is half of the Federal Reserve's mandate and one of the first signs of recession." },
  { slug: "us-interest-rate", series: "FEDFUNDS", name: "Federal funds rate", unit: "percent, monthly average", format: "percent", agency: "Federal Reserve Board", frequency: "Monthly", definition: "The rate banks charge each other overnight, which the Fed steers.", why: "It feeds into mortgages, car loans, business borrowing and exchange rates." },
  { slug: "us-gdp-growth", series: "A191RL1Q225SBEA", name: "Economic growth", unit: "percent, annual rate, after inflation", format: "percent", agency: "Bureau of Economic Analysis", frequency: "Quarterly", definition: "Change in real GDP from the previous quarter, expressed as a yearly rate.", why: "It is the broadest measure of whether the economy is growing." },
  { slug: "us-jobs", series: "PAYEMS", transform: "chg", name: "Jobs added", unit: "jobs, change from the previous month", format: "thousands", agency: "Bureau of Labor Statistics", frequency: "Monthly", definition: "Monthly change in jobs outside farming, from a survey of employers.", why: "Markets watch it closely because it arrives early and is revised twice." },
  { slug: "us-debt", series: "GFDEGDQ188S", name: "Federal debt", unit: "percent of GDP", format: "percent", agency: "Office of Management and Budget and Federal Reserve Bank of St. Louis", frequency: "Quarterly", definition: "Total federal debt compared with the size of the economy.", why: "Higher debt means more of the budget goes to interest." },
  { slug: "us-trade-balance", series: "BOPGSTB", name: "Trade balance", unit: "US dollars", format: "millions-usd", agency: "Census Bureau and Bureau of Economic Analysis", frequency: "Monthly", definition: "Exports minus imports of goods and services. A negative number is a deficit.", why: "It is at the center of arguments about tariffs, though a deficit is not a loss in itself." },
  { slug: "us-housing", series: "HOUST", name: "Housing starts", unit: "homes, annual rate", format: "thousands", agency: "Census Bureau", frequency: "Monthly", definition: "New homes on which construction began.", why: "Building reacts quickly to interest rates and affects rents and prices for years." },
  { slug: "us-productivity", series: "PRS85006091", name: "Productivity", unit: "percent change from a year earlier", format: "percent", agency: "Bureau of Labor Statistics", frequency: "Quarterly", definition: "Change in output for each hour worked outside farming.", why: "Over decades it is the main source of rising living standards." },
];
export const getUsIndicator = (slug: string) => usIndicators.find((x) => x.slug === slug);
