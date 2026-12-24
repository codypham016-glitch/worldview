import { NextResponse, type NextRequest } from "next/server";
import { countryIndicators } from "@/content/indicators";
import { getCountry, hasIndicator, seriesFor } from "@/lib/snapshot";

/** Every yearly series for one place, so a browser never has to download all countries at once. */
export function GET(request: NextRequest) {
  const iso = (request.nextUrl.searchParams.get("place") ?? "").toUpperCase();
  if (iso !== "WLD" && !getCountry(iso)) return NextResponse.json({ error: "Unknown place" }, { status: 404 });
  const data = Object.fromEntries(countryIndicators.filter((i) => hasIndicator(i.code)).map((i) => [i.slug, seriesFor(i.code, iso)]));
  return NextResponse.json(data, { headers: { "cache-control": "public, max-age=3600, s-maxage=86400" } });
}
