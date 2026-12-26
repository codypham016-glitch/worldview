# Worldview

Current events, history, research and data in one place, with every report linked to its publisher.

## Run it

Needs Node.js 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. No keys or database are needed. `.env.example` lists two optional settings.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/content/` | Written content: subjects, timelines, profiles, explainers, papers, indicators, publishers |
| `data/` | Dated snapshots of Wikipedia text and image credits, World Bank statistics and US indicators |
| `src/lib/` | Reading and grouping news, search, charts data |
| `src/components/` | Shared parts: cards, charts, maps, timeline, header |
| `src/app/` | One folder per page |

The sources in use are listed on `/sources`, how the site works is on `/how-it-works`, and planned features are on `/about#roadmap`.

How news is read, recorded, compared and monitored is described in [docs/operations.md](docs/operations.md).

## Keep it current

News, US statistics, government records and new research refresh by themselves. These do not:

| What | How |
| --- | --- |
| Country facts, leaders, profiles, background text | `npm run data:wikipedia` |
| World Bank statistics | `npm run data:indicators` |
| US indicators from FRED, shown when FRED does not answer | `npm run data:us`. Hosting services also run it before each build |
| Timelines, explainers, AI models, group memberships | Edit the files in `src/content/` |

Refresh the snapshots about once a month. Leaders change, and pages show the snapshot's date.

## Add a subject

1. Add its slug to `HUB_SLUGS` in `src/content/types.ts`.
2. Add an entry to `hubs` in `src/content/hubs.ts`, and remove it from `plannedCategories`.
3. Give it an illustration in `src/components/motif.tsx` and its own page layout in `src/components/hubs/`, listed in `src/app/explore/[hub]/page.tsx`.
4. Add timelines, profiles and papers that use the slug. Search, navigation and filters pick them up.

## Design

The rules for type, color, pictures and the order of a page are in [DESIGN.md](DESIGN.md). Read it before changing how a page looks.

Colors, type sizes and spacing are variables at the top of `src/app/globals.css`, once for the dark theme and once for the light one. Change them there and every page follows.

- Source Serif 4 is for headlines and figures. IBM Plex Sans is for everything else.
- The site is white paper and deep ocean. The `.ocean` colors stand behind the header, the opening of every page and the footer, in both themes. `.mist` is the pale ground for figures.
- `--sun` yellow is the one bold color. It marks a place on a map, the coverage comparison, the main button and the current page in the menu. Chart colors `--c1` to `--c5` are for charts only.
- Up to four stories take turns at the top of the homepage, each from a different country (`src/components/rotator.tsx`). They stop for a reader who chooses, pauses or asks for less motion.
- The line at the top of the homepage is `mastheadLine` in `src/content/masthead.ts`.
- Explanations of method go on `/how-it-works`, not beside each story.
- A news story shows a photograph only when its publisher released it with that report. Otherwise it shows its country from orbit, or type alone. The row of top stories on the homepage is always type alone, because neighbors often share a country and the same picture would repeat. Tiles on `/live` always have a picture, with the drawing of the subject as the last resort. The satellite pictures in `public/earth` are drawn by `scripts/build-maps.ts` from NASA's Blue Marble.
- Subject labels come from `confidentHubs` in `src/lib/classify.ts`. When the words do not settle a subject, the label is "Other".
- `src/lib/front.ts` keeps an event from appearing twice on the homepage and names earlier counts of the dead.
- The coverage bar counts newsrooms by the country they are based in. It never rates their politics.
- The labels and figures in the coverage comparison come from the fixed rules in `src/lib/compare.ts`, which `tests/unit/compare.test.ts` covers.
- A picture that needs its own page's context, such as human remains, gets `ownPageOnly: true` in its timeline, and no other page will use it.

## Checks

```bash
npm test
```

```bash
npm run check:sources
```

With the site running, and [Playwright](https://playwright.dev) installed, this opens every page and tests links, accessibility and main features:

```bash
BASE=http://localhost:3000 npm run test:e2e
```

## Rules the site keeps

- No sample or invented data. If a source is down, the page says so.
- Only headlines, short summaries, dates and links are taken from publishers.
- Images appear only with a stated free license, and always with credit.
- How It Works says which text was drafted with AI and what has been checked. Pages do not repeat it.
