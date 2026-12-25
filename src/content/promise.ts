/**
 * The words that say what Worldview is for, kept in one place so they can be changed without touching any page.
 * Worldview is where students go to understand a news story and cite it: for debate, Model UN, economics
 * competitions, essays and class projects.
 */

/** The one line at the top of the homepage, and the start of the site's title. */
export const PROMISE = "Understand any story. Cite every source.";

/** One sentence under the promise. Set it to "" to show none. */
export const PROMISE_SUPPORT = "See how different newsrooms report it, get the background and the research, and copy citations in MLA or APA.";

/** The site's description for search engines and link previews. */
export const SITE_DESCRIPTION = "Free help for students to understand a news story and cite it: coverage compared across newsrooms, background, data, research studies and ready-made MLA and APA citations.";

/** The main search on the homepage. The header search goes to the same results. */
export const MAIN_SEARCH = {
  label: "Search a topic, country or study",
  placeholder: "Try a topic, a country or a research question",
  examples: ["Inflation", "Taiwan", "Climate change", "Artificial intelligence"],
};

/** Names of the groups on the search results page. */
export const RESULT_LABELS = { stories: "Stories", studies: "Studies" };

export const SECTIONS = {
  compare: "One story, several newsrooms",
  developing: "Developing stories",
  numbers: "In numbers",
  world: "The world at a glance",
  more: "More top stories",
  moreLink: "All news",
  studies: "Go deeper: related studies",
  /** Follows "Found through OpenAlex," under the studies. */
  studiesNote: "a free index of research. Read each study before you cite it.",
};

export const CITE = {
  button: "Cite",
  story: "Cite sources",
  copy: "Copy",
  copyAll: "Copy all",
  copied: "Copied",
  styleGroup: "Citation style",
  styles: { mla: "MLA 9", apa: "APA 7" } as const,
  note: "Check the details against your teacher's or tournament's rules before you hand it in.",
};
