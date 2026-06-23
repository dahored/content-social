/**
 * Canonical color/font/logo cascade for all rendering contexts.
 *
 * Single source of truth — imported by:
 *   slide-renderer-props.ts  (preview + export)
 *   chat-system-prompt.ts    (AI generation prompt)
 *   carousel editor page     (generationPalette snapshot)
 *
 * Never duplicate this cascade logic inline. Always call these functions.
 */
import type { BrandColors, BrandFonts } from "@/types/brand";
import type { CarouselBrandingOverride } from "@/types/carousel";

export type ColorTheme = "default" | "dark" | "light";

/** Brand palette for a given theme. Falls back to default colors when the variant is absent. */
export function brandPaletteForTheme(
  colors: BrandColors,
  colorsDark: BrandColors | undefined,
  colorsLight: BrandColors | undefined,
  theme: ColorTheme
): BrandColors {
  if (theme === "light") return colorsLight ?? colors;
  if (theme === "dark")  return colorsDark  ?? colors;
  return colors;
}

/**
 * Carousel-level color override for a given theme.
 * CarouselBrandingOverride has two slots:
 *   colors      → used for default AND dark themes
 *   colorsLight → used for light theme only
 */
export function carouselColorsForTheme(
  override: Pick<CarouselBrandingOverride, "colors" | "colorsLight"> | undefined,
  theme: ColorTheme
): Partial<BrandColors> | undefined {
  if (!override) return undefined;
  if (theme === "light") return override.colorsLight;
  return override.colors;
}

/**
 * Slide-level color override for a given theme.
 * Slide.styleOverride has three independent slots: colors / colorsDark / colorsLight — each is independent.
 */
export function slideColorsForTheme(
  styleOverride:
    | { colors?: Partial<BrandColors>; colorsDark?: Partial<BrandColors>; colorsLight?: Partial<BrandColors> }
    | undefined,
  theme: ColorTheme
): Partial<BrandColors> | undefined {
  if (!styleOverride) return undefined;
  if (theme === "light") return styleOverride.colorsLight;
  if (theme === "dark")  return styleOverride.colorsDark;
  return styleOverride.colors;
}

/**
 * Full 3-level color cascade: brand base → carousel override → slide override.
 * Returns a complete BrandColors for the given theme.
 */
export function resolveColors(
  colors: BrandColors,
  colorsDark: BrandColors | undefined,
  colorsLight: BrandColors | undefined,
  carouselOverride: Pick<CarouselBrandingOverride, "colors" | "colorsLight"> | undefined,
  slideColorOverride: Partial<BrandColors> | undefined,
  theme: ColorTheme
): BrandColors {
  const base  = brandPaletteForTheme(colors, colorsDark, colorsLight, theme);
  const carOv = carouselColorsForTheme(carouselOverride, theme);
  return {
    background:              slideColorOverride?.background              ?? carOv?.background              ?? base.background,
    title:                   slideColorOverride?.title                   ?? carOv?.title                   ?? base.title,
    body:                    slideColorOverride?.body                    ?? carOv?.body                    ?? base.body,
    accent:                  slideColorOverride?.accent                  ?? carOv?.accent                  ?? base.accent,
    backgroundExtra:         slideColorOverride?.backgroundExtra         ?? carOv?.backgroundExtra         ?? base.backgroundExtra,
    titleExtra:              slideColorOverride?.titleExtra              ?? carOv?.titleExtra              ?? base.titleExtra,
    bodyExtra:               slideColorOverride?.bodyExtra               ?? carOv?.bodyExtra               ?? base.bodyExtra,
    backgroundExtraAlt:      slideColorOverride?.backgroundExtraAlt      ?? carOv?.backgroundExtraAlt      ?? base.backgroundExtraAlt,
    titleExtraAlt:           slideColorOverride?.titleExtraAlt           ?? carOv?.titleExtraAlt           ?? base.titleExtraAlt,
    bodyExtraAlt:            slideColorOverride?.bodyExtraAlt            ?? carOv?.bodyExtraAlt            ?? base.bodyExtraAlt,
    accesoriesOrDecorations: slideColorOverride?.accesoriesOrDecorations ?? carOv?.accesoriesOrDecorations ?? base.accesoriesOrDecorations,
    glowOrShadows:           slideColorOverride?.glowOrShadows           ?? carOv?.glowOrShadows           ?? base.glowOrShadows,
  };
}

/** Brand fonts for a given theme. Falls back to default fonts when the variant is absent. */
export function brandFontsForTheme(
  fonts: BrandFonts,
  fontsDark: BrandFonts | undefined,
  fontsLight: BrandFonts | undefined,
  theme: ColorTheme
): BrandFonts {
  if (theme === "light") return fontsLight ?? fonts;
  if (theme === "dark")  return fontsDark  ?? fonts;
  return fonts;
}

/**
 * Slide-level font override for a given theme.
 * Dark falls back to fonts when fontsDark is absent.
 */
type SlideFontSet = { heading?: string; body?: string; extra?: string; headingWeight?: string; headingItalic?: boolean; bodyWeight?: string; bodyItalic?: boolean; extraWeight?: string; extraItalic?: boolean };

export function slideFontsForTheme(
  styleOverride:
    | { fonts?: SlideFontSet; fontsDark?: SlideFontSet; fontsLight?: SlideFontSet }
    | undefined,
  theme: ColorTheme
): SlideFontSet | undefined {
  if (!styleOverride) return undefined;
  if (theme === "light") return styleOverride.fontsLight ?? styleOverride.fonts;
  if (theme === "dark")  return styleOverride.fontsDark  ?? styleOverride.fonts;
  return styleOverride.fonts;
}

/** Full 3-level font cascade: brand → carousel override → slide override. */
export function resolveFonts(
  fonts: BrandFonts,
  fontsDark: BrandFonts | undefined,
  fontsLight: BrandFonts | undefined,
  carouselFontsOverride: { heading?: string; body?: string } | undefined,
  slideFontOverride: { heading?: string; body?: string } | undefined,
  theme: ColorTheme
): BrandFonts {
  const base = brandFontsForTheme(fonts, fontsDark, fontsLight, theme);
  return {
    heading: slideFontOverride?.heading ?? carouselFontsOverride?.heading ?? base.heading,
    body:    slideFontOverride?.body    ?? carouselFontsOverride?.body    ?? base.body,
  };
}

/**
 * Logo path for a given theme, with slide-level override taking priority.
 *   dark    → logoPathLight (light-colored logo, readable on dark bg)
 *   light   → logoPathDark  (dark-colored logo, readable on light bg)
 *   default → logoPath      (generic brand logo)
 */
export function resolveLogoPath(
  logoPath: string | null | undefined,
  logoPathDark: string | null | undefined,
  logoPathLight: string | null | undefined,
  theme: ColorTheme,
  slideLogoOverride?: string | null
): string | null {
  if (slideLogoOverride != null) return slideLogoOverride || null;
  if (theme === "light") return logoPathDark  ?? logoPath ?? null;
  if (theme === "dark")  return logoPathLight ?? logoPath ?? null;
  return logoPath ?? null;
}

/** Returns the active theme for a slide: slide override > carousel override > "default". */
export function resolveTheme(
  carouselTheme: ColorTheme | undefined,
  slideTheme: ColorTheme | undefined
): ColorTheme {
  return slideTheme ?? carouselTheme ?? "default";
}
