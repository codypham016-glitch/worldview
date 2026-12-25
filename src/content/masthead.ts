import { PROMISE } from "./promise";

/**
 * The one line under the logo on the homepage. It now carries Worldview's promise, which is kept with the site's other
 * wording in src/content/promise.ts so it can be changed in one place.
 */
export const MASTHEAD_LINE = PROMISE;

export const mastheadLine = (): string | undefined => MASTHEAD_LINE.trim() || undefined;
