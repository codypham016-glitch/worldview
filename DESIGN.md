# Design rules

Read this before changing how Worldview looks. The values live in the first block of `src/app/globals.css`; this file says how to use them. If a rule here and the code disagree, fix one of them in the same change.

## What it should feel like

An editorial publication with an interactive atlas. The news leads. Maps, comparisons, history and data explain it. Pages are calm: a reader should see at once which story matters most, then what it connects to.

Before adding anything, try to rank, merge or cut what is there. No new colors, badges, pill tags, emoji, entrance animations or homepage sections.

## Rank

Each page has one lead, and size falls with importance. Never set two neighbors at nearly the same size.

| Rank | Size | Used for |
| --- | --- | --- |
| Homepage lead | `--h-lead`, 48px | The top stories |
| Story and research title | `--h-story`, 48px | The `h1` of a story, and of pages in `.library` |
| Page title | `--h-page`, 40px | The `h1` in `PageHead`. A country name is 64px on its own land |
| Section | `--fs-28` | Parts that tell the story: news, comparison, history, statistics. |
| Reference section | `--fs-21` | `<Section reference>`: lists to look things up in, such as directories, topics and sources |
| Story headline | 24px, 20px or `--fs-17` | Compared headlines, then lists and the live feed, then side columns. All cards in one row share a size |
| Text | `--fs-17`, `--fs-15` | Reading text, then notes |
| Details | `--fs-13` | Publisher, time, credits and sources |

- Sections that tell the story come first. Reference sections come last, just above the footer.
- Say a thing once on a page. A figure in the headline tiles is not repeated under key facts. An event appears once on the homepage.
- Long lists show the first few and link to the rest.
- Heading levels follow the outline (`h1`, `h2`, `h3`), whatever their size.

## Type

Source Serif 4 is for headlines and large figures. IBM Plex Sans is for everything else. Text lines stay under about 70 characters. Uppercase is only for the "Developing" marker.

## Color

- Reading happens on ivory paper (`--paper`), with navy ink. `--sand` is one step warmer, for a band that sets a comparison or the scale of history apart, and for the footer.
- The deep ocean (`#071a2c`, `.ocean`) is kept for the header and for places seen from above: the homepage lead, the globe, the atlas and the opening of a country page. No other page opens or closes in navy. Never put two navy bands next to each other.
- `--sun` yellow marks something: a place on a map, the main button on navy, the current page, a turning point. On paper the main button is ink. Yellow is never a background for text blocks, and a yellow dot on paper has an ink outline.
- `--c1` to `--c5` are for charts only, in that order. Map shades are `--s1` to `--s6`. Missing data is hatched, never the lowest shade.
- Color never carries meaning alone. Check both themes.

## Pictures and the atlas

- The page of a news story shows a photograph its publisher released with that report, or the place from orbit, or text only.
- In lists, `illustrate()` in `src/lib/pictures.ts` chooses. A headline that names a known person or institution may show a file photo from `data/pictures.json`. It always says "File photo", is credited on `/sources/images`, and is not repeated in the same list. Where nothing fits, the row is text only.
- Add a subject in `src/content/picture-subjects.ts`, then run `npm run data:pictures`. Only freely licensed photographs are kept.
- Cards side by side, and the homepage column beside the lead, all have pictures or all have none. A long feed may mix, with the picture always on the right in one size.
- Do not mix drawings with photographs in one row.
- The atlas is how pages connect. Wherever a country is shown, its name links to its country page: the label on a satellite picture, the globe and its list, and the map.
- `/map` is the atlas: a globe or a flat map, one layer at a time, with the chosen country beside it. Every value is also in a table.
- The homepage globe turns only when a reader points at a story. Everything on it is also in the list beside it.

## Each kind of page has its own character

The tokens, type and spacing are shared. The composition is not. Do not give two kinds of page the same opening.

- **Homepage, expressive.** The place in the news fills the opening from edge to edge (`<Picture wide>`), with the headline on the darkened land at the left. Then further stories on paper, the comparison set large on sand with the newsrooms at the left, the globe rising out of the left edge, and one large question beside a chart. Sections: Today's briefing, Across newsrooms, World at a glance, Understand the background. A section with nothing to show is left out. No date or "Updated" line there.
- **Story, quiet paper.** `StoryTop` sets the headline on paper, not on the ocean, then one wide picture, then the briefing in a column of 720px. The coverage comparison has the full width, on sand. The timeline and related evidence follow, with what the story connects to at the side.
- **Atlas, immersive.** On `/map` the globe takes the screen, with its tools at the left and the chosen country at the right. A country page opens on its own land.
- **Research, precise.** Pages in `.library` are a catalogue on paper: section names in the margin, entries on one edge, thin rules, counts and reading times lined up.
- **History, pictures first.** One large photograph and four small ones open the page, never drawings among them. Below, `Ages` draws every timeline on one scale of years, on sand. Each dot is a real event and the yellow ones are turning points.
- **Live, a ledger.** Filters stand under the title and times run down one edge in serif. Ongoing stories sit beside it.
- Header: Today, Live, Explore, Map, Research, Saved, then search and theme.

The panoramas are `public/earth/{iso}-wide.webp`, made by `scripts/build-maps.ts` with the country to the right. Below 861px the ordinary picture is used. The gradients over them are there for the contrast of the words, not as decoration.

## Comparison and evidence

- The coverage bar counts newsrooms by country. It never rates politics.
- Copies of one agency's text never count as separate confirmation.
- Figures that differ are shown only for a real conflict, each credited and timed, and are never hidden behind a click. On story pages they sit under "Unresolved questions".
- A briefing uses only whole sentences from publishers, or entries with sources. A part with nothing behind it is left out.
- Every chart has a title, units, a source under it and a table view.
- Labels are short. Methods are explained on `/how-it-works` and `/sources`, not beside each item.
- Leave out an empty section instead of showing an empty box.

## Space, shape and motion

- Use the `--sp-*` steps: 4, 8, 12, 16, 24, 32, 48, 64, 96. Sections are `--space` apart.
- Content is at most 1200px wide. Corners use `--radius`. No shadows, gradients or glass.
- Group with space first. Sections and rows of a list have no lines between them. Thin rules are for real tables, tab rows, folding parts and the catalogue in `.library`. A filled box is only for tools and figures.
- Vary long lists: open with one larger item (`.news-first`), set them side by side (`.across`) or in pairs (`.pairs`).
- On phones, the main button of a story takes the whole width and the others share the next line. A button never breaks its label over two lines.
- Transitions use `--ease`. Nothing moves by itself. The top stories change only when the reader presses an arrow, picks one or swipes, because Cody asked for that on 2026-12-25.

## Works for everyone

- Text contrast meets WCAG AA. Focus is always visible.
- Touch targets are at least 44px on phones. Nothing scrolls sideways at 390px except tab rows and wide tables.
- Icon buttons have names. Links say where they go.

## Check before finishing

1. `npx tsc --noEmit`, `npm test` and `npm run build`.
2. Start the build, then run `BASE=http://localhost:3000 node tests/e2e/smoke.mjs`.
3. Look at the changed pages at 1280px and 390px, in both themes.
