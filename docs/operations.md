# Running Worldview's news

## How news reaches a page

1. **Read.** `readFeeds` in `src/lib/public-data.ts` reads every feed in `src/content/sources.ts`. Requests time out after 8 seconds. Builds and jobs try a busy source up to twice more, with growing waits. A failed address is left alone for at least a minute.
2. **Normalize.** `parseFeed` in `src/lib/feeds.ts` keeps the headline, link, author, times and a short summary. Items without a title, link or date are dropped.
3. **Bridge outages.** When a feed fails, `src/lib/last-good.ts` supplies what it said the last time it answered, for up to 24 hours, with the time it was really read. The next good reading replaces the copy at once.
4. **Fill gaps.** `withRecord` adds headlines from the news record that a feed no longer lists, with their original times.
5. **Group and compare.** `src/lib/cluster.ts` groups reports by event. `src/lib/compare.ts` finds shared agency text and figures that differ.
6. **Show.** Pages are rebuilt at most every 10 to 15 minutes, when visited. No news text is generated.

## The news record

`.github/workflows/news-record.yml` runs at 7, 22, 37 and 52 minutes past each hour. It reads the feeds, compares them with the last record, and replaces the single commit on the `news-record` branch. It then visits the site, which renews the site's own copies.

- It starts by itself once the workflow is on `main`. To start it at once, open **Actions**, **News record**, **Run workflow**.
- It needs no keys. GitHub may delay or skip runs when busy.
- GitHub turns off scheduled jobs in public repositories after 60 days without repository activity. If "Feeds last compared" on `/corrections` is old, open **Actions** and enable the workflow again.
- The record holds headlines, links, times and casualty counts for 7 days, and changes for 90 days. It is public, like the repository. Publishers' summaries are never stored.
- Deleting the branch erases the history of changes. The next run starts a new record.

## The last good copies

Copies hold what the feed itself offers for display: headline, link, author, times and a short summary. They are kept in the server's memory and in Vercel's Runtime Cache, which visitors cannot read. All feeds are saved together at most once an hour. If the Runtime Cache is full, paused or unavailable, pages work as they would without copies.

- `/sources` and `/live` say when a last copy is shown. In `/api/status` those feeds have `lastCopy: true` and a `reason`.
- The scheduled job never uses copies, so an outage cannot be recorded as a reading.
- To drop all copies after a publisher asks for removal, open the project's **Runtime Cache** in Vercel and purge it, then redeploy.

## How often sources are read

| Source | Interval |
| --- | --- |
| Publisher feeds | After 10 minutes, when visited, and about every 15 minutes by the scheduled job |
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

## Correcting Worldview's own text

Fix the text and add an entry to `src/content/corrections.ts` in the same change. It appears on `/corrections`.

## Settings

| Name | Where | Needed |
| --- | --- | --- |
| `NEWS_RECORD_URL` | Host | Only outside Vercel |
| `CONGRESS_API_KEY` | Host | Optional. Raises a low shared limit |
| `SITE_URL` | Host, and GitHub Actions variables | Only if the address changes |
