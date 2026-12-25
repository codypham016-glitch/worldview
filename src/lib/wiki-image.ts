import type { ImageInfo } from "./snapshot";
import { readableCaption } from "./text";

/** A file page as the Wikipedia API returns it. */
export interface Page {
  title: string;
  imageinfo?: { thumburl?: string; url: string; thumbwidth?: number; thumbheight?: number; width: number; height: number; descriptionurl: string; extmetadata?: Record<string, { value: string }> }[];
}

const plain = (html?: string) => (html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();

/** A picture with its credit, or nothing when no free license is stated. */
export function toImage(page: Page | undefined): ImageInfo | undefined {
  const info = page?.imageinfo?.[0];
  const license = plain(info?.extmetadata?.LicenseShortName?.value);
  // Without a stated free license the image is not used at all.
  if (!info || !license || info.extmetadata?.NonFree?.value === "true") return undefined;
  return {
    src: (info.thumburl ?? info.url).split("?")[0]!, width: info.thumbwidth ?? info.width, height: info.thumbheight ?? info.height,
    artist: plain(info.extmetadata?.Artist?.value).slice(0, 120) || "Unknown author", license, licenseUrl: info.extmetadata?.LicenseUrl?.value,
    page: info.descriptionurl, caption: readableCaption(plain(info.extmetadata?.ImageDescription?.value)), date: plain(info.extmetadata?.DateTimeOriginal?.value).slice(0, 40) || undefined,
  };
}
