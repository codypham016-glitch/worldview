export interface SiteCorrection { /** ISO date the text was fixed. */ date: string; page: { title: string; href: string }; was: string; now: string }

/** Day this log opened. Earlier edits were not recorded, and the page says so. */
export const LOG_OPENED = "2026-12-24";

/** Factual corrections to Worldview's own text, newest first. Add one whenever a published fact is fixed. Style edits do not belong here. */
export const corrections: SiteCorrection[] = [];
