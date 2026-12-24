import raw from "world-countries";

/** Wikipedia article title where it differs from the common name. */
const WIKI: Record<string, string> = {
  GEO: "Georgia (country)", IRL: "Republic of Ireland", FSM: "Federated States of Micronesia", COD: "Democratic Republic of the Congo",
  TUR: "Turkey", GMB: "The Gambia", BHS: "The Bahamas", CZE: "Czech Republic", TLS: "Timor-Leste",
};
/** Name used inside "History of …" titles. */
const TOPIC_NAME: Record<string, string> = {
  GEO: "Georgia (country)", USA: "the United States", GBR: "the United Kingdom", ARE: "the United Arab Emirates", NLD: "the Netherlands",
  PHL: "the Philippines", MDV: "the Maldives", MHL: "the Marshall Islands", SLB: "Solomon Islands", COM: "the Comoros", CZE: "the Czech Republic",
  CAF: "the Central African Republic", DOM: "the Dominican Republic", COD: "the Democratic Republic of the Congo", COG: "the Republic of the Congo",
  BHS: "the Bahamas", GMB: "the Gambia", FSM: "the Federated States of Micronesia", IRL: "the Republic of Ireland", TUR: "Turkey", TLS: "Timor-Leste",
};
/** Shorter or more familiar names than the dataset uses. */
const NAME: Record<string, string> = { COD: "DR Congo", COG: "Congo (Republic)", TUR: "Türkiye" };

export interface CountryBase {
  iso3: string;
  iso2: string;
  numeric: string;
  name: string;
  official: string;
  capital: string[];
  region: string;
  subregion: string;
  languages: string[];
  currencies: string[];
  borders: string[];
  area: number;
  latlng: [number, number];
  landlocked: boolean;
  unMember: boolean;
  demonym: string;
  wiki: string;
  topicName: string;
}

/** The 193 UN members, both observer states, Taiwan and Kosovo. Inclusion is not a position on status. */
const EXTRA = new Set(["PSE", "VAT", "TWN", "UNK", "XKX"]);

export const countryBases: CountryBase[] = raw
  .filter((c) => c.unMember || EXTRA.has(c.cca3))
  .map((c) => {
    const iso3 = c.cca3 === "UNK" ? "XKX" : c.cca3;
    const name = NAME[iso3] ?? c.name.common;
    return {
      iso3,
      iso2: c.cca2,
      numeric: c.ccn3,
      name,
      official: c.name.official,
      capital: c.capital ?? [],
      region: c.region,
      subregion: c.subregion,
      languages: Object.values(c.languages ?? {}),
      currencies: Object.values(c.currencies ?? {}).map((x) => (x as { name: string }).name),
      borders: c.borders.map((b) => (b === "UNK" ? "XKX" : b)),
      area: c.area,
      latlng: [c.latlng[0]!, c.latlng[1]!] as [number, number],
      landlocked: c.landlocked,
      unMember: Boolean(c.unMember) && !EXTRA.has(c.cca3),
      demonym: c.demonyms?.eng?.m ?? "",
      wiki: WIKI[iso3] ?? c.name.common,
      topicName: TOPIC_NAME[iso3] ?? c.name.common,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));
