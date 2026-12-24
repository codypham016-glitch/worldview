/** Public address, used for sharing previews and the sitemap. Set SITE_URL when the site has its own domain. */
export const siteUrl = (process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : process.env.URL ?? "http://localhost:3000")).replace(/\/$/, "");
