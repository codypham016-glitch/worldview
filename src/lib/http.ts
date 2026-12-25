/** Every outside request goes through here. It never throws, so one source failing cannot take a page down. */

export type Fetched<T> =
  | { ok: true; data: T; fetchedAt: string }
  | { ok: false; reason: string };

export interface FetchOptions {
  /** Seconds before the cached copy is refreshed. */
  revalidate: number;
  timeoutMs?: number;
  retries?: number;
  /** Asks the source now, ignoring saved copies, and waits for a slow one. For scheduled jobs, never for pages. */
  fresh?: boolean;
}

const USER_AGENT = "WorldviewSite/0.1 (educational news and reference site)";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A build can afford to wait for a slow source. A reader cannot. */
const patient = () => process.env.NEXT_PHASE === "phase-production-build" || process.env.WORLDVIEW_PATIENT === "1";
const READER_TIMEOUT = 6000;
/**
 * How long a build keeps retrying one site after its first failure. Next.js abandons a page after 60 seconds and stops
 * the build, and one page may make several requests in a row, so this covers the site and not each request. Pages
 * built without the source say so, and fill in by themselves once it answers.
 */
const BUILD_PATIENCE = 20_000;
const TROUBLE_LASTS = 120_000;
const troubled = new Map<string, number>();
function troubleSince(host: string): number | undefined {
  const since = troubled.get(host);
  if (since !== undefined && Date.now() - since > TROUBLE_LASTS) troubled.delete(host);
  return troubled.get(host);
}

/**
 * Next.js keeps serving the last good copy while it refreshes, so a failure only reaches this code when no copy exists.
 * Remembering it for a short time spares the source, and spares the next readers the same wait.
 */
const failed = new Map<string, { until: number; reason: string }>();
const running = new Map<string, Promise<Fetched<string>>>();

/** A job that asks for a fresh copy must not be handed the answer a page is waiting for. */
const keyOf = (url: string, fresh = false) => (fresh ? `fresh ${url}` : url);

async function request(url: string, { revalidate, timeoutMs = 10_000, retries = 0, fresh = false }: FetchOptions): Promise<Fetched<string>> {
  let reason = "No response";
  let hold = 60;
  const { host } = new URL(url);
  const unhurried = fresh || patient();
  const attempts = unhurried ? retries : 0;
  /** Waits before another attempt, or answers false when the site has had its time. */
  const again = async (attempt: number, ms: number) => {
    const since = troubleSince(host) ?? Date.now();
    troubled.set(host, since);
    if (attempt >= attempts || Date.now() + ms - since > BUILD_PATIENCE) return false;
    await wait(ms);
    return true;
  };
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": USER_AGENT, accept: "*/*" },
        ...(fresh ? { cache: "no-store" as const } : { next: { revalidate } }),
        signal: AbortSignal.timeout(unhurried && troubleSince(host) === undefined ? timeoutMs : Math.min(timeoutMs, READER_TIMEOUT)),
      } as RequestInit);
      if (res.ok) {
        const date = res.headers.get("date");
        return { ok: true, data: await res.text(), fetchedAt: new Date(date ?? Date.now()).toISOString() };
      }
      reason = res.status === 429 ? "The source is limiting how often it can be read" : `The source answered with status ${res.status}`;
      const asked = Number(res.headers.get("retry-after")) || 0;
      if (res.status === 429) hold = Math.min(Math.max(asked, 30), 300);
      if (res.status !== 429 && res.status < 500) break;
      if (!(await again(attempt, (asked || 2 ** attempt * 2) * 1000 + Math.random() * 1000))) break;
    } catch (error) {
      reason = error instanceof Error && error.name === "TimeoutError" ? "The source took too long to answer" : "The source could not be reached";
      if (!(await again(attempt, 1000))) break;
    }
  }
  failed.set(keyOf(url, fresh), { until: Date.now() + hold * 1000, reason });
  return { ok: false, reason };
}

export async function getText(url: string, options: FetchOptions): Promise<Fetched<string>> {
  const key = keyOf(url, options.fresh);
  const recent = failed.get(key);
  if (recent) {
    if (recent.until > Date.now()) return { ok: false, reason: recent.reason };
    failed.delete(key);
  }
  const shared = running.get(key);
  if (shared) return shared;
  const started = request(url, options).finally(() => running.delete(key));
  running.set(key, started);
  return started;
}

export async function getJson<T>(url: string, options: FetchOptions): Promise<Fetched<T>> {
  const res = await getText(url, options);
  if (!res.ok) return res;
  try {
    return { ok: true, data: JSON.parse(res.data) as T, fetchedAt: res.fetchedAt };
  } catch {
    return { ok: false, reason: "The source sent something other than data" };
  }
}
