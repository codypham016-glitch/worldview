import "server-only";
import { get, put } from "@vercel/blob";
import { unstable_cache } from "next/cache";
import { readRecord, type NewsRecord } from "./record";

/*
 * Where the timer on Vercel keeps the news record: one private file that is replaced on each run. Without a connected
 * store the site reads the copy GitHub keeps, as it did before the timer existed.
 */

const FILE = "news-record/record.json";

export const storeConnected = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

export interface StoredRecord { record: NewsRecord; etag: string }

/** The newest record, or nothing if none was ever saved. Throws when the store fails or the file is damaged. */
export async function loadStored(): Promise<StoredRecord | undefined> {
  const res = await get(FILE, { access: "private", useCache: false, abortSignal: AbortSignal.timeout(10_000) });
  if (!res) return undefined;
  if (res.statusCode !== 200) throw new Error(`The store answered with status ${res.statusCode}`);
  const record = readRecord(await new Response(res.stream).text());
  if (!record) throw new Error("The stored file is not a news record");
  return { record, etag: res.blob.etag };
}

/** Saves the record only if nobody else saved one since `etag` was read. Throws otherwise. */
export async function saveStored(record: NewsRecord, etag: string | undefined): Promise<void> {
  await put(FILE, JSON.stringify(record), {
    access: "private", contentType: "application/json", cacheControlMaxAge: 60, abortSignal: AbortSignal.timeout(20_000),
    ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
  });
}

/** The record as pages read it, at most ten minutes behind the store. */
const loadForPages = unstable_cache(async () => (await loadStored())?.record ?? null, ["news-record"], { revalidate: 600 });

export async function storedRecord(): Promise<NewsRecord | undefined> {
  if (!storeConnected()) return undefined;
  try {
    return (await loadForPages()) ?? undefined;
  } catch (error) {
    console.warn(`[record] The stored record could not be read: ${error instanceof Error ? error.message : error}`);
    return undefined;
  }
}
