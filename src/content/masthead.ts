/**
 * The one line under the logo on the homepage, in Worldview's own voice. Cody writes it.
 * While it still reads "MASTHEAD_LINE", previews show the placeholder so its place is visible, and the live site shows nothing.
 */
export const MASTHEAD_LINE = "MASTHEAD_LINE";

export const mastheadLine = (): string | undefined =>
  MASTHEAD_LINE !== "MASTHEAD_LINE" ? MASTHEAD_LINE : process.env.VERCEL_ENV === "production" ? undefined : MASTHEAD_LINE;
