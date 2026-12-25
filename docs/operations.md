# Running Worldview's news

## How news reaches a page

1. **Read.** `readFeeds` in `src/lib/public-data.ts` reads every feed in `src/content/sources.ts`. Requests time out after 8 seconds. Builds and jobs try a busy source up to twice more, with growing waits. A failed address is left alone for at least a minute.
2. **Normalize.** `parseFeed` in `src/lib/feeds.ts` keeps the headline, link, author, times and a short summary. Items without a title, link or date are dropped.
3. **Fill gaps.** `withRecord` adds headlines from the news record that a feed no longer lists, with their original times.
4. **Group and compare.** `src/lib/cluster.ts` groups reports by event. `src/lib/compare.ts` finds shared agency text and figures that differ.
5. **Show.** Pages are rebuilt at most every 10 to 15 minutes, when visited. No news text is generated.

## The news record

Two jobs keep a record of what the feeds said. The site reads the one on Vercel, and GitHub's when that one is missing or cannot be read.

### The timer on Vercel

`vercel.json` runs `src/app/api/record-news/route.ts` twice an hour on the live site. It reads every feed anew, compares it with the last record and saves the next one as a single private file in Vercel Blob.

- **Storage:** a private Blob store named `worldview-news-record`, connected to the project on 2026-12-25. To set it up again, open **Storage** in the Vercel project, create a **private** Blob store, connect it and redeploy. No key has to be copied. Without a store the timer runs and saves nothing, and the site keeps using GitHub's record.
- The first run continues from GitHub's record, so no history is lost. After that the two records are separate.
- **Why twice an hour:** the free plan allows 2,000 uploads a month and each run is one upload, about 1,490 in all. Every 15 minutes would be about 2,980, and going over blocks the store for up to 30 days. Runs start up to 15 minutes after the set time.
- A run saves nothing when every feed fails, when the stored file is damaged or cannot be read, or when the record is under 10 minutes old. If two runs overlap, only the first can save and the other is logged as an error.
- Failed runs are not repeated. The next one makes up for them.
- Runs are listed in Vercel under **Observability**, **Schedules**. The function has no public address, and previews never save.

### The job on GitHub

`.github/workflows/news-record.yml` is set to run at 7, 22, 37 and 52 minutes past each hour. It reads the feeds, compares them with the last record, and replaces the single commit on the `news-record` branch. It then visits the site, which renews the site's own copies.

- GitHub ran it by itself only once in its first 12 hours (2026-12-25), which is why the timer on Vercel exists. It stays as a second copy.
- It starts by itself once the workflow is on `main`. To start it at once, open **Actions**, **News record**, **Run workflow**.
- It needs no keys. GitHub may delay or skip runs when busy.
- GitHub turns off scheduled jobs in public repositories after 60 days without repository activity. If "Feeds last compared" on `/corrections` is old, open **Actions** and enable the workflow again.
- The record holds headlines, links, times and casualty counts for 7 days, and changes for 90 days. It is public, like the repository. Publishers' summaries are never stored.
- Deleting the branch erases the history of changes. The next run starts a new record.

## How often sources are read

| Source | Interval |
| --- | --- |
| Publisher feeds | After 10 minutes, when visited, and about every 30 minutes by the timer on Vercel once its store is connected |
| Wikipedia Current Events | 15 minutes for recent days, 6 to 24 hours for older ones |
| Federal Register | 1 hour |
| FRED, Congress.gov, arXiv, PubMed | 6 hours |
| Election calendar | 12 hours |
| World Bank, Wikipedia reference text | By script: `npm run data:indicators` and `npm run data:wikipedia` |

FRED often refuses Vercel between builds. The site then shows the copy saved at the last deployment, with its date.

## Watching it

- `/api/status` lists every feed, when it was last read and why it failed. It answers 503 when more than half the feeds are missing or over three hours old, so any uptime checker can watch it.
- `/sources` shows the same to readers.
- Each run of the workflow lists unread feeds and changes in its summary. It fails only when no feed can be read or the record is damaged.
- `npm run check:sources` reads every source once from your own computer.

## Adding a publisher

Read its terms first. Add it to `src/content/sources.ts` with `terms` set to what they allow, run `npm run check:sources`, and check `/sources`. Do not add a publisher whose terms forbid showing headlines on another site.

It must also meet `sourceStandard` in the same file, which is printed on `/sources`. Set `corrections` once you have read how the publisher handles mistakes, and leave it out until then.

## Checking timelines and explainers

`src/content/checks.ts` lists the timeline events that were compared with an original source. To add one, open the source, find the date and main facts there, and record the source, the day and anything it does not settle in `open`. Wikipedia does not count as an original source. Never add an entry without opening the source, because the page tells readers it was compared.

Facts that go out of date, such as interest rates under "today", need reading again. Update the text and the source together.

## Correcting Worldview's own text

Fix the text and add an entry to `src/content/corrections.ts` in the same change. It appears on `/corrections`.

## Settings

| Name | Where | Needed |
| --- | --- | --- |
| `NEWS_RECORD_URL` | Host | Only outside Vercel |
| `BLOB_READ_WRITE_TOKEN` or `BLOB_STORE_ID` | Added by Vercel when the Blob store is connected | For the timer on Vercel. Never copy the token into the repository |
| `CONGRESS_API_KEY` | Host | Optional. Raises a low shared limit |
| `SITE_URL` | Host, and GitHub Actions variables | Only if the address changes |
