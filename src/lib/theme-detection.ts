/**
 * Theme and palette detection utilities.
 * Centralizes hex brightness calculation and HTML-based palette detection.
 */
import { detectSlideRootBackground } from "@/lib/slide-html";
import type { BrandColors } from "@/types/brand";
import type { ColorTheme } from "@/lib/color-resolution";

/** Perceived brightness of a hex color (0–255). Uses the ITU-R BT.601 luminance formula. */
export function hexBrightness(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/** Detects whether a slide HTML has a light or dark background. Returns "light" or "default". */
export function detectThemeFromHtml(html: string): ColorTheme {
  const bg = detectSlideRootBackground(html);
  if (!bg) return "default";
  return hexBrightness(bg) > 128 ? "light" : "default";
}

/**
 * Detects which brand palette object was used to author a slide's HTML, by matching the
 * slide's root background color against known palette primaries/backgrounds.
 *
 * Priority order: default.primary → light.primary → dark.primary →
 *   light.background (if unique) → dark.background (if unique) → default.background → default.
 */
export function detectHtmlBase(
  html: string | undefined,
  brandDefault: BrandColors,
  brandDark?: BrandColors,
  brandLight?: BrandColors
): BrandColors {
  if (!html) return brandDefault;
  const bg = detectSlideRootBackground(html)?.toLowerCase();
  if (!bg) return brandDefault;

  if (brandDefault.background && bg === brandDefault.background.toLowerCase()) return brandDefault;
  if (brandLight?.background && bg === brandLight.background.toLowerCase()) return brandLight;
  if (brandDark?.background  && bg === brandDark.background.toLowerCase())  return brandDark;

  if (
    brandLight?.body &&
    brandLight.body.toLowerCase() !== brandDefault.body?.toLowerCase() &&
    bg === brandLight.body.toLowerCase()
  ) return brandLight;
  if (
    brandDark?.body &&
    brandDark.body.toLowerCase() !== brandDefault.body?.toLowerCase() &&
    bg === brandDark.body.toLowerCase()
  ) return brandDark;

  if (brandDefault.body && bg === brandDefault.body.toLowerCase()) return brandDefault;
  return brandDefault;
}
