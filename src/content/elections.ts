/** Electors per state for each apportionment period. */
const EV: Record<string, string> = {
  "1992": "AL9 AK3 AZ8 AR6 CA54 CO8 CT8 DE3 DC3 FL25 GA13 HI4 ID4 IL22 IN12 IA7 KS6 KY8 LA9 ME4 MD10 MA12 MI18 MN10 MS7 MO11 MT3 NE5 NV4 NH4 NJ15 NM5 NY33 NC14 ND3 OH21 OK8 OR7 PA23 RI4 SC8 SD3 TN11 TX32 UT5 VT3 VA13 WA11 WV5 WI11 WY3",
  "2004": "AL9 AK3 AZ10 AR6 CA55 CO9 CT7 DE3 DC3 FL27 GA15 HI4 ID4 IL21 IN11 IA7 KS6 KY8 LA9 ME4 MD10 MA12 MI17 MN10 MS6 MO11 MT3 NE5 NV5 NH4 NJ15 NM5 NY31 NC15 ND3 OH20 OK7 OR7 PA21 RI4 SC8 SD3 TN11 TX34 UT5 VT3 VA13 WA11 WV5 WI10 WY3",
  "2012": "AL9 AK3 AZ11 AR6 CA55 CO9 CT7 DE3 DC3 FL29 GA16 HI4 ID4 IL20 IN11 IA6 KS6 KY8 LA8 ME4 MD10 MA11 MI16 MN10 MS6 MO10 MT3 NE5 NV6 NH4 NJ14 NM5 NY29 NC15 ND3 OH18 OK7 OR7 PA20 RI4 SC9 SD3 TN11 TX38 UT6 VT3 VA13 WA12 WV5 WI10 WY3",
  "2024": "AL9 AK3 AZ11 AR6 CA54 CO10 CT7 DE3 DC3 FL30 GA16 HI4 ID4 IL19 IN11 IA6 KS6 KY8 LA8 ME4 MD10 MA11 MI15 MN10 MS6 MO10 MT4 NE5 NV6 NH4 NJ14 NM5 NY28 NC16 ND3 OH17 OK7 OR8 PA19 RI4 SC9 SD3 TN11 TX40 UT6 VT3 VA13 WA12 WV4 WI10 WY3",
};
const parse = (s: string) => Object.fromEntries(s.split(" ").map((x) => [x.slice(0, 2), Number(x.slice(2))])) as Record<string, number>;

export interface Election {
  year: number;
  democrat: { name: string; votes: number; share: number; electors: number };
  republican: { name: string; votes: number; share: number; electors: number };
  electors: Record<string, number>;
  /** States carried statewide by the Democratic ticket. All others went Republican. */
  demStates: string[];
  /** Electors a state awarded to the party that lost it statewide. */
  split?: Record<string, { to: "D" | "R"; count: number }>;
  note?: string;
}
const l = (s: string) => s.split(" ");

export const elections: Election[] = [
  { year: 2024, democrat: { name: "Kamala Harris", votes: 75_017_613, share: 48.3, electors: 226 }, republican: { name: "Donald Trump", votes: 77_302_580, share: 49.8, electors: 312 }, electors: parse(EV["2024"]!), demStates: l("CA CO CT DE DC HI IL ME MD MA MN NH NJ NM NY OR RI VT VA WA"), split: { ME: { to: "R", count: 1 }, NE: { to: "D", count: 1 } } },
  { year: 2020, democrat: { name: "Joe Biden", votes: 81_283_501, share: 51.3, electors: 306 }, republican: { name: "Donald Trump", votes: 74_223_975, share: 46.8, electors: 232 }, electors: parse(EV["2012"]!), demStates: l("AZ CA CO CT DE DC GA HI IL ME MD MA MI MN NV NH NJ NM NY OR PA RI VT VA WA WI"), split: { ME: { to: "R", count: 1 }, NE: { to: "D", count: 1 } } },
  { year: 2016, democrat: { name: "Hillary Clinton", votes: 65_853_514, share: 48.2, electors: 227 }, republican: { name: "Donald Trump", votes: 62_984_828, share: 46.1, electors: 304 }, electors: parse(EV["2012"]!), demStates: l("CA CO CT DE DC HI IL ME MD MA MN NV NH NJ NM NY OR RI VT VA WA"), split: { ME: { to: "R", count: 1 } }, note: "States awarded 232 electors to Clinton and 306 to Trump. Seven electors voted for other people." },
  { year: 2012, democrat: { name: "Barack Obama", votes: 65_915_795, share: 51.1, electors: 332 }, republican: { name: "Mitt Romney", votes: 60_933_504, share: 47.2, electors: 206 }, electors: parse(EV["2012"]!), demStates: l("CA CO CT DE DC FL HI IL IA ME MD MA MI MN NV NH NJ NM NY OH OR PA RI VT VA WA WI") },
  { year: 2008, democrat: { name: "Barack Obama", votes: 69_498_516, share: 52.9, electors: 365 }, republican: { name: "John McCain", votes: 59_948_323, share: 45.7, electors: 173 }, electors: parse(EV["2004"]!), demStates: l("CA CO CT DE DC FL HI IL IN IA ME MD MA MI MN NV NH NJ NM NY NC OH OR PA RI VT VA WA WI"), split: { NE: { to: "D", count: 1 } } },
  { year: 2004, democrat: { name: "John Kerry", votes: 59_028_444, share: 48.3, electors: 251 }, republican: { name: "George W. Bush", votes: 62_040_610, share: 50.7, electors: 286 }, electors: parse(EV["2004"]!), demStates: l("CA CT DE DC HI IL ME MD MA MI MN NH NJ NY OR PA RI VT WA WI"), note: "One Minnesota elector voted for John Edwards, so Kerry received 251 of the 252 electors he won." },
  { year: 2000, democrat: { name: "Al Gore", votes: 50_999_897, share: 48.4, electors: 266 }, republican: { name: "George W. Bush", votes: 50_456_002, share: 47.9, electors: 271 }, electors: parse(EV["1992"]!), demStates: l("CA CT DE DC HI IL IA ME MD MA MI MN NJ NM NY OR PA RI VT WA WI"), note: "One elector from Washington, D.C. abstained, so Gore received 266 of the 267 electors he won." },
];

export const STATE_NAMES: Record<string, string> = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
