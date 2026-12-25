import { describe, expect, it } from "vitest";
import { cite, toPlain } from "@/lib/cite";
import { parseWorks, researchQuery, studiesUrl, studySource } from "@/lib/studies";

/** The shape OpenAlex's /works endpoint answers with, cut to the fields Worldview asks for. */
const answer = {
  meta: { count: 3 },
  results: [
    {
      id: "https://openalex.org/W1", doi: "https://doi.org/10.1016/j.jmoneco.2020.01.001", display_name: "Monetary policy and <i>inflation</i> expectations", publication_year: 2021, cited_by_count: 42,
      authorships: [{ author: { display_name: "Ana López" } }, { author: { display_name: "Wei Chen" } }, { author: { display_name: "Sam Okafor" } }, { author: { display_name: "Jo Park" } }],
      primary_location: { landing_page_url: "https://www.sciencedirect.com/science/article/pii/X", source: { display_name: "Journal of Monetary Economics" } },
      open_access: { is_oa: true, oa_url: "https://repository.example.edu/paper.pdf" },
      biblio: { volume: "118", issue: "2", first_page: "1", last_page: "20" },
    },
    { id: "https://openalex.org/W2", doi: null, display_name: "", publication_year: 2020, authorships: [], primary_location: null },
    { id: "https://openalex.org/W3", doi: null, display_name: "Floods in the Congo basin", publication_year: null, cited_by_count: 0, authorships: null, primary_location: { landing_page_url: "http://example.org/floods", source: null }, open_access: { is_oa: false, oa_url: null } },
  ],
};

describe("studies from OpenAlex", () => {
  it("reads title, authors, journal, a free copy and the DOI", () => {
    const [first, second, ...rest] = parseWorks(answer);
    expect(rest).toEqual([]);
    expect(first).toMatchObject({ title: "Monetary policy and inflation expectations", authors: ["Ana López", "Wei Chen", "Sam Okafor", "Jo Park"], year: 2021, venue: "Journal of Monetary Economics", doi: "10.1016/j.jmoneco.2020.01.001", url: "https://doi.org/10.1016/j.jmoneco.2020.01.001", openAccess: "https://repository.example.edu/paper.pdf", pages: "1-20" });
    expect(second).toMatchObject({ title: "Floods in the Congo basin", url: "https://example.org/floods", authors: [], year: undefined, venue: undefined, openAccess: undefined });
  });
  it("gives nothing for an answer it cannot read", () => {
    expect(parseWorks(null)).toEqual([]);
    expect(parseWorks({ error: "Rate limited" })).toEqual([]);
  });
  it("keeps to the limit", () => {
    expect(parseWorks(answer, 1)).toHaveLength(1);
  });
  it("cites a study as a journal article", () => {
    const [first] = parseWorks(answer);
    expect(toPlain(cite(studySource(first!), "apa", new Date(2026, 11, 25)))).toBe("López, A., Chen, W., Okafor, S., & Park, J. (2021). Monetary policy and inflation expectations. Journal of Monetary Economics, 118(2), 1-20. https://doi.org/10.1016/j.jmoneco.2020.01.001");
  });
  it("searches with the subject of a headline, not its news verbs or numbers", () => {
    expect(researchQuery("Floods kill 27 in Kinshasa as heavy rains hit the city")).toBe("Floods Kinshasa heavy rains city");
    expect(researchQuery("Fed says it will hold interest rates steady")).toBe("Fed hold interest rates steady");
  });
  it("asks only for articles and reviews that are not retracted", () => {
    const url = new URL(studiesUrl("inflation"));
    expect(url.origin + url.pathname).toBe("https://api.openalex.org/works");
    expect(url.searchParams.get("filter")).toBe("type:article|review,is_retracted:false,has_doi:true");
    expect(url.searchParams.get("search")).toBe("inflation");
    expect(url.searchParams.has("mailto")).toBe(false);
  });
});
