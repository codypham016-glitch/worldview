import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyRecord } from "@/lib/record";

/** Stands in for Vercel Blob. Downloads are compressed, so they carry a weak ETag that a conditional write refuses. */
const blob = vi.hoisted(() => {
  class BlobNotFoundError extends Error {}
  let file: { body: string; version: number } | undefined, stale: string | undefined;
  const etag = () => `"v${file!.version}"`;
  return {
    BlobNotFoundError,
    reset: () => { file = undefined; stale = undefined; },
    write: (body: string) => { file = { body, version: (file?.version ?? 0) + 1 }; },
    serveOldCopy: (body: string) => { stale = body; },
    body: () => file?.body,
    head: async () => {
      if (!file) throw new BlobNotFoundError();
      return { etag: etag(), size: Buffer.byteLength(file.body) };
    },
    get: async () => file ? { statusCode: 200, stream: new Response(stale ?? file.body).body, blob: { etag: `W/${etag()}` } } : null,
    put: async (_: string, body: string, o: { allowOverwrite: boolean; ifMatch?: string }) => {
      if (file && !o.allowOverwrite) throw new Error("This blob already exists");
      if (o.ifMatch && (!file || o.ifMatch !== etag())) throw new Error("Precondition failed: ETag mismatch.");
      file = { body, version: (file?.version ?? 0) + 1 };
    },
  };
});
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ unstable_cache: (f: unknown) => f }));
vi.mock("@vercel/blob", () => blob);

import { loadStored, saveStored } from "@/lib/record-store";

const first = emptyRecord("2026-12-25T12:00:00.000Z"), second = { ...first, updatedAt: "2026-12-25T12:30:00.000Z" };

describe("the store for the news record", () => {
  beforeEach(blob.reset);
  it("has nothing before the first save", async () => {
    expect(await loadStored()).toBeUndefined();
  });
  it("replaces the record it read, run after run", async () => {
    await saveStored(first, undefined);
    for (const record of [second, first]) {
      await saveStored(record, (await loadStored())!.etag);
      expect((await loadStored())!.record).toEqual(record);
    }
  });
  it("refuses to replace a record that somebody else saved meanwhile", async () => {
    await saveStored(first, undefined);
    const { etag } = (await loadStored())!;
    blob.write(JSON.stringify(second));
    await expect(saveStored(first, etag)).rejects.toThrow("Precondition failed");
    expect(blob.body()).toBe(JSON.stringify(second));
  });
  it("does not continue from an old copy", async () => {
    await saveStored(first, undefined);
    blob.serveOldCopy(JSON.stringify({ ...first, note: "older" }));
    await expect(loadStored()).rejects.toThrow("changed while it was being read");
  });
});
