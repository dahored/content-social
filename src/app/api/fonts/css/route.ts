import { NextResponse } from "next/server";
import { getInlinedFontCSS } from "@/lib/fonts";

/**
 * Proxy that serves Google Fonts CSS with woff2 binaries base64-inlined.
 * Responses are cached on disk by getInlinedFontCSS, so subsequent requests
 * are served from memory/disk without any network round-trip.
 *
 * Used by wrapSlideHtml when rendering slides in the browser (preview iframes).
 * This eliminates ERR_NETWORK_CHANGED errors caused by direct Google Fonts requests.
 *
 * Query params:
 *   families=Family1,Family2,...   (comma-separated, URL-encoded)
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("families") ?? "";
  const families = raw
    .split(",")
    .map((f) => f.trim())
    .filter(Boolean);

  if (families.length === 0) {
    return new NextResponse("/* no families requested */", {
      headers: { "Content-Type": "text/css" },
    });
  }

  const css = await getInlinedFontCSS(families);

  return new NextResponse(css || "/* fonts unavailable */", {
    headers: {
      "Content-Type": "text/css",
      // Cache aggressively — font binaries never change for a given family name
      "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400",
    },
  });
}
