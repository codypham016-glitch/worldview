/** Membership of major international groups, checked against Wikipedia on the date below. */
export const MEMBERSHIPS_CHECKED = "2026-12-24";

export interface Group {
  slug: string;
  name: string;
  short: string;
  kind: "Organization" | "Informal group" | "Currency union";
  about: string;
  members: string[];
  note?: string;
  profile?: string;
}
const l = (s: string) => s.trim().split(/\s+/);

const EU = l("AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE");
const NOT_EURO = l("CZE DNK HUN POL ROU SWE");

export const groups: Group[] = [
  { slug: "eu", name: "European Union", short: "EU", kind: "Organization", profile: "european-union", about: "A shared market and law-making union.", members: EU },
  { slug: "euro-area", name: "Euro area", short: "Euro area", kind: "Currency union", profile: "european-central-bank", about: "EU members that use the euro.", members: EU.filter((c) => !NOT_EURO.includes(c)) },
  { slug: "nato", name: "NATO", short: "NATO", kind: "Organization", profile: "nato", about: "A collective defense alliance.", members: l("ALB BEL BGR CAN HRV CZE DNK EST FIN FRA DEU GRC HUN ISL ITA LVA LTU LUX MNE NLD MKD NOR POL PRT ROU SVK SVN ESP SWE TUR GBR USA") },
  { slug: "g7", name: "Group of Seven", short: "G7", kind: "Informal group", about: "Large advanced economies. The EU also takes part.", members: l("CAN FRA DEU ITA JPN GBR USA") },
  { slug: "g20", name: "Group of Twenty", short: "G20", kind: "Informal group", profile: "g20", about: "Major economies.", note: "The EU and the African Union are members in their own right.", members: l("ARG AUS BRA CAN CHN FRA DEU IND IDN ITA JPN KOR MEX RUS SAU ZAF TUR GBR USA") },
  { slug: "brics", name: "BRICS", short: "BRICS", kind: "Informal group", profile: "brics", about: "Large emerging economies.", note: "Saudi Arabia was invited but has not confirmed that it joined.", members: l("BRA RUS IND CHN ZAF EGY ETH IRN ARE IDN") },
  { slug: "oecd", name: "Organisation for Economic Co-operation and Development", short: "OECD", kind: "Organization", about: "Mostly high-income countries that compare and coordinate policy.", members: l("AUS AUT BEL CAN CHL COL CRI CZE DNK EST FIN FRA DEU GRC HUN ISL IRL ISR ITA JPN KOR LVA LTU LUX MEX NLD NZL NOR POL PRT SVK SVN ESP SWE CHE TUR GBR USA") },
  { slug: "opec", name: "Organization of the Petroleum Exporting Countries", short: "OPEC", kind: "Organization", profile: "opec", about: "Oil exporters that coordinate output.", note: "The United Arab Emirates left on 1 May 2026.", members: l("DZA COG GNQ GAB IRN IRQ KWT LBY NGA SAU VEN") },
  { slug: "asean", name: "Association of Southeast Asian Nations", short: "ASEAN", kind: "Organization", profile: "asean", about: "Southeast Asian political and economic cooperation.", members: l("BRN KHM IDN LAO MYS MMR PHL SGP THA TLS VNM") },
  { slug: "african-union", name: "African Union", short: "African Union", kind: "Organization", profile: "african-union", about: "The continental union of African states.", note: "It has 55 members. Western Sahara, its other member, has no page here.", members: l("DZA AGO BEN BWA BFA BDI CPV CMR CAF TCD COM COD COG CIV DJI EGY GNQ ERI SWZ ETH GAB GMB GHA GIN GNB KEN LSO LBR LBY MDG MWI MLI MRT MUS MAR MOZ NAM NER NGA RWA STP SEN SYC SLE SOM ZAF SSD SDN TZA TGO TUN UGA ZMB ZWE") },
  { slug: "arab-league", name: "Arab League", short: "Arab League", kind: "Organization", about: "Arabic-speaking states in the Middle East and Africa.", members: l("ARE BHR COM DJI DZA EGY IRQ JOR KWT LBN LBY MAR MRT OMN PSE QAT SAU SDN SOM SYR TUN YEM") },
  { slug: "commonwealth", name: "Commonwealth of Nations", short: "Commonwealth", kind: "Organization", about: "Mostly former parts of the British Empire.", members: l("ATG AUS BHS BGD BRB BLZ BWA BRN CMR CAN CYP DMA SWZ FJI GAB GMB GHA GRD GUY IND JAM KEN KIR LSO MWI MYS MDV MLT MUS MOZ NAM NRU NZL NGA PAK PNG RWA KNA LCA VCT WSM SYC SLE SGP SLB ZAF LKA TZA TGO TON TTO TUV UGA GBR VUT ZMB") },
];
export const groupsOf = (iso3: string) => groups.filter((g) => g.members.includes(iso3));
