import { describe, expect, it } from "vitest";
import { cite, initials, newsAuthors, splitName, toHtml, toPlain, type CiteSource } from "@/lib/cite";

const on = new Date(2026, 11, 25);
const both = (src: CiteSource) => ({ mla: toPlain(cite(src, "mla", on)), apa: toPlain(cite(src, "apa", on)) });
const article = (authors?: string[], date: string | null = "2026-12-24T15:30:00Z"): CiteSource => ({ kind: "article", title: "Floods force thousands from homes in Kinshasa", container: "BBC News", authors, date: date ?? undefined, url: "https://www.bbc.com/news/articles/abc123" });

describe("names", () => {
  it("splits and shortens names", () => {
    expect(splitName("Jane Q. Doe")).toEqual({ given: "Jane Q.", family: "Doe" });
    expect(splitName("Martin Luther King Jr.")).toEqual({ given: "Martin Luther", family: "King Jr." });
    expect(initials("Jean-Paul Marie")).toBe("J.-P. M.");
    expect(initials("Ludwig van")).toBe("L.");
  });
  it("only takes people's names from a feed's author field", () => {
    expect(newsAuthors("By Jane Doe and John Smith")).toEqual(["Jane Doe", "John Smith"]);
    expect(newsAuthors("Ana María López, Wei Chen")).toEqual(["Ana María López", "Wei Chen"]);
    expect(newsAuthors("BBC News")).toEqual([]);
    expect(newsAuthors("Reuters")).toEqual([]);
    expect(newsAuthors("Jane Doe and Staff")).toEqual([]);
    expect(newsAuthors(undefined)).toEqual([]);
  });
});

describe("news articles", () => {
  it("starts with the title when there is no author", () => {
    expect(both(article())).toEqual({
      mla: "“Floods force thousands from homes in Kinshasa.” BBC News, 24 Dec. 2026, www.bbc.com/news/articles/abc123. Accessed 25 Dec. 2026.",
      apa: "Floods force thousands from homes in Kinshasa. (2026, December 24). BBC News. https://www.bbc.com/news/articles/abc123",
    });
  });
  it("puts the publication in italics", () => {
    expect(toHtml(cite(article(), "mla", on))).toContain("<i>BBC News</i>");
    expect(cite(article(), "apa", on).filter((p) => p.italic).map((p) => p.text)).toEqual(["BBC News"]);
  });
  it("names one, two and three authors", () => {
    expect(both(article(["Jane Q. Doe"]))).toMatchObject({ mla: expect.stringMatching(/^Doe, Jane Q\. “Floods/), apa: expect.stringMatching(/^Doe, J\. Q\. \(2026, December 24\)\. Floods/) });
    expect(both(article(["Jane Doe", "John Smith"]))).toMatchObject({ mla: expect.stringMatching(/^Doe, Jane, and John Smith\. “/), apa: expect.stringMatching(/^Doe, J\., & Smith, J\. \(2026/) });
    expect(both(article(["Jane Doe", "John Smith", "Wei Chen"]))).toMatchObject({ mla: expect.stringMatching(/^Doe, Jane, et al\. “/), apa: expect.stringMatching(/^Doe, J\., Smith, J\., & Chen, W\. \(2026/) });
  });
  it("leaves out a missing date, and APA says n.d.", () => {
    const { mla, apa } = both(article(undefined, null));
    expect(mla).toBe("“Floods force thousands from homes in Kinshasa.” BBC News, www.bbc.com/news/articles/abc123. Accessed 25 Dec. 2026.");
    expect(apa).toContain("(n.d.)");
  });
  it("does not add a full stop after a question", () => {
    const src: CiteSource = { kind: "article", title: "What happens next?", container: "NPR", url: "https://npr.org/x", date: "2026-05-01" };
    expect(both(src)).toEqual({ mla: "“What happens next?” NPR, 1 May 2026, npr.org/x. Accessed 25 Dec. 2026.", apa: "What happens next? (2026, May 1). NPR. https://npr.org/x" });
  });
});

describe("datasets", () => {
  it("cites the agency and the database", () => {
    const fred: CiteSource = { kind: "dataset", author: "U.S. Bureau of Labor Statistics", title: "Consumer Price Index for All Urban Consumers", container: "FRED", publisher: "Federal Reserve Bank of St. Louis", url: "https://fred.stlouisfed.org/series/CPIAUCSL" };
    expect(both(fred)).toEqual({
      mla: "U.S. Bureau of Labor Statistics. “Consumer Price Index for All Urban Consumers.” FRED, Federal Reserve Bank of St. Louis, fred.stlouisfed.org/series/CPIAUCSL. Accessed 25 Dec. 2026.",
      apa: "U.S. Bureau of Labor Statistics. (n.d.). Consumer Price Index for All Urban Consumers [Data set]. FRED, Federal Reserve Bank of St. Louis. Retrieved December 25, 2026, from https://fred.stlouisfed.org/series/CPIAUCSL",
    });
    const wb: CiteSource = { kind: "dataset", author: "World Bank", title: "GDP (current US$)", container: "World Development Indicators", url: "https://data.worldbank.org/indicator/NY.GDP.MKTP.CD" };
    expect(both(wb).mla).toBe("World Bank. “GDP (current US$).” World Development Indicators, data.worldbank.org/indicator/NY.GDP.MKTP.CD. Accessed 25 Dec. 2026.");
    expect(cite(wb, "apa", on).find((p) => p.italic)?.text).toBe("GDP (current US$)");
  });
});

describe("research papers", () => {
  const paper = (authors: string[]): CiteSource => ({ kind: "paper", title: "Monetary policy and inflation expectations", authors, venue: "Journal of Monetary Economics", year: 2021, volume: "118", issue: "2", pages: "1-20", doi: "10.1016/j.jmoneco.2020.01.001" });
  it("uses the DOI link and journal details", () => {
    expect(both(paper(["Ana López", "Wei Chen", "Sam Okafor"]))).toEqual({
      mla: "López, Ana, et al. “Monetary policy and inflation expectations.” Journal of Monetary Economics, vol. 118, no. 2, 2021, pp. 1-20, https://doi.org/10.1016/j.jmoneco.2020.01.001.",
      apa: "López, A., Chen, W., & Okafor, S. (2021). Monetary policy and inflation expectations. Journal of Monetary Economics, 118(2), 1-20. https://doi.org/10.1016/j.jmoneco.2020.01.001",
    });
  });
  it("lists up to 20 authors in APA, then the first 19 and the last", () => {
    const names = Array.from({ length: 21 }, (_, n) => `${String.fromCharCode(65 + n)}. ${String.fromCharCode(65 + n)}ee`);
    const apa = toPlain(cite(paper(names), "apa", on));
    expect(apa).toMatch(/^Aee, A\., Bee, B\.,/);
    expect(apa).toContain("See, S., . . . Uee, U. (2021)");
    expect(apa).not.toContain("Tee, T.");
    expect(toPlain(cite(paper(names.slice(0, 20)), "apa", on))).toContain("See, S., & Tee, T. (2021)");
  });
  it("copes with no year and no journal", () => {
    const src: CiteSource = { kind: "paper", title: "A working paper", authors: ["Jo Park"], url: "https://example.org/wp" };
    expect(both(src)).toEqual({ mla: "Park, Jo. “A working paper.” example.org/wp.", apa: "Park, J. (n.d.). A working paper. https://example.org/wp" });
  });
});
