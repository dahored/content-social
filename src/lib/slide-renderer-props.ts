import type { LogoConfig, ColorSubstitution, FontSubstitution } from "@/lib/slide-html";
import type { Carousel, Slide } from "@/types/carousel";
import type { EffectiveBranding } from "@/types/account";
import type { BrandColors } from "@/types/brand";
import {
  brandPaletteForTheme,
  brandFontsForTheme,
  carouselColorsForTheme,
  slideColorsForTheme,
  slideFontsForTheme,
  resolveLogoPath,
  resolveTheme,
  type ColorTheme,
} from "@/lib/color-resolution";
import { detectHtmlBase, hexBrightness } from "@/lib/theme-detection";
import { detectSlideRootBackground } from "@/lib/slide-html";

export interface SlideRendererProps {
  colorSubstitution?: ColorSubstitution;
  fontSubstitution?: FontSubstitution;
  logoConfig?: LogoConfig;
  accentOverride?: string;
  /** Final intended palette — always injected as CSS role rules regardless of colorSubstitution. */
  effectivePalette?: Record<string, string>;
}

function htmlBrightnessFromHtml(html: string | undefined): number {
  const bg = detectSlideRootBackground(html ?? "");
  if (!bg) return 0;
  return hexBrightness(bg);
}

function logoPositionForTheme(theme: ColorTheme, branding: EffectiveBranding) {
  if (theme === "light") return branding.logoPositionLight ?? branding.logoPosition ?? "bottom-center";
  if (theme === "dark")  return branding.logoPositionDark  ?? branding.logoPosition ?? "bottom-center";
  return branding.logoPosition ?? "bottom-center";
}

function logoHeightForTheme(theme: ColorTheme, branding: EffectiveBranding): number {
  if (theme === "light") return branding.logoHeightLight ?? branding.logoHeight ?? 72;
  if (theme === "dark")  return branding.logoHeightDark  ?? branding.logoHeight ?? 72;
  return branding.logoHeight ?? 72;
}

function mergeColors(
  base: BrandColors,
  carOv: Partial<BrandColors> | undefined,
  slideOv: Partial<BrandColors> | undefined
): Record<string, string> {
  const result: Record<string, string> = {
    background:              slideOv?.background              ?? carOv?.background              ?? base.background,
    title:                   slideOv?.title                   ?? carOv?.title                   ?? base.title,
    body:                    slideOv?.body                    ?? carOv?.body                    ?? base.body,
    accent:                  slideOv?.accent                  ?? carOv?.accent                  ?? base.accent,
    backgroundExtra:         slideOv?.backgroundExtra         ?? carOv?.backgroundExtra         ?? base.backgroundExtra,
    titleExtra:              slideOv?.titleExtra              ?? carOv?.titleExtra              ?? base.titleExtra,
    bodyExtra:               slideOv?.bodyExtra               ?? carOv?.bodyExtra               ?? base.bodyExtra,
    backgroundExtraAlt:      slideOv?.backgroundExtraAlt      ?? carOv?.backgroundExtraAlt      ?? base.backgroundExtraAlt,
    titleExtraAlt:           slideOv?.titleExtraAlt           ?? carOv?.titleExtraAlt           ?? base.titleExtraAlt,
    bodyExtraAlt:            slideOv?.bodyExtraAlt            ?? carOv?.bodyExtraAlt            ?? base.bodyExtraAlt,
    accesoriesOrDecorations: slideOv?.accesoriesOrDecorations ?? carOv?.accesoriesOrDecorations ?? base.accesoriesOrDecorations,
    glowOrShadows:           slideOv?.glowOrShadows           ?? carOv?.glowOrShadows           ?? base.glowOrShadows,
  };
  return result;
}

/**
 * Computes SlideRenderer/FullscreenPreview props for a single slide.
 * Uses the canonical cascade from color-resolution.ts.
 * Called identically for editor preview, filmstrip thumbnails, and export.
 */
export function computeSlideRendererProps(
  branding: EffectiveBranding,
  carousel: Carousel,
  slide: Slide
): SlideRendererProps {
  const carouselOverride = carousel.brandingOverride;

  // No explicit branding intent — use brand base palette for CSS role injection only (no hex substitution).
  if (!carouselOverride && !slide.styleOverride) {
    const isLight = htmlBrightnessFromHtml(slide.html) > 128;
    const detectedTheme: ColorTheme = isLight ? "light" : "dark";
    const baseColors = brandPaletteForTheme(branding.colors, branding.colorsDark, branding.colorsLight, detectedTheme);
    const logoPath = resolveLogoPath(
      branding.logoPath, branding.logoPathDark, branding.logoPathLight,
      detectedTheme
    );
    const brandMode = branding.watermarkMode ?? "logo";
    const brandText = branding.watermarkText;
    const brandTextColor =
      detectedTheme === "dark"  ? (branding.watermarkTextColorDark  ?? branding.watermarkTextColor)
      : detectedTheme === "light" ? (branding.watermarkTextColorLight ?? branding.watermarkTextColor)
      : branding.watermarkTextColor;
    const detectedPosition = logoPositionForTheme(detectedTheme, branding);
    const detectedHeight = logoHeightForTheme(detectedTheme, branding);
    return {
      effectivePalette: { ...baseColors },
      logoConfig: (logoPath || brandMode === "text" || brandMode === "none")
        ? { path: logoPath ?? "none", position: detectedPosition, height: detectedHeight, mode: brandMode, text: brandText, textColor: brandTextColor }
        : undefined,
    };
  }

  const slideTheme = resolveTheme(carouselOverride?.theme, slide.styleOverride?.theme);

  const baseForSlide = brandPaletteForTheme(branding.colors, branding.colorsDark, branding.colorsLight, slideTheme);
  const carOvColors  = carouselColorsForTheme(carouselOverride, slideTheme);
  const slideOvColors = slideColorsForTheme(slide.styleOverride, slideTheme);
  const mergedColors = mergeColors(baseForSlide, carOvColors, slideOvColors);

  // Prefer stored generationPalette so substitution works even if brand palette was updated later.
  const sHtmlBase: BrandColors = carousel.generationPalette
    ?? detectHtmlBase(slide.html, branding.colors, branding.colorsDark, branding.colorsLight);

  // Logo
  const brandLogoPosition = logoPositionForTheme(slideTheme, branding);
  const brandLogoHeight   = logoHeightForTheme(slideTheme, branding);
  const logoPosition = slide.styleOverride?.logoPosition ?? carouselOverride?.logoPosition ?? brandLogoPosition;
  const logoHeight   = slide.styleOverride?.logoHeight   ?? carouselOverride?.logoHeight   ?? brandLogoHeight;
  const sLogoOverride =
    slideTheme === "light"  ? slide.styleOverride?.logoPathLight
    : slideTheme === "dark" ? slide.styleOverride?.logoPathDark
    : slide.styleOverride?.logoPath;
  const sLogoPath = resolveLogoPath(
    branding.logoPath, branding.logoPathDark, branding.logoPathLight,
    slideTheme,
    sLogoOverride
  );

  // Fonts
  const brandFonts = brandFontsForTheme(branding.fonts, branding.fontsDark, branding.fontsLight, slideTheme);
  const sFontOv    = slideFontsForTheme(slide.styleOverride, slideTheme);
  const activeHeading = sFontOv?.heading ?? carouselOverride?.fonts?.heading ?? brandFonts.heading;
  const activeBody    = sFontOv?.body    ?? carouselOverride?.fonts?.body    ?? brandFonts.body;
  const activeExtra   = sFontOv?.extra   ?? carouselOverride?.fonts?.extra   ?? brandFonts.extra;
  const activeHeadingWeight = sFontOv?.headingWeight ?? carouselOverride?.fonts?.headingWeight ?? brandFonts.headingWeight;
  const activeHeadingItalic = sFontOv?.headingItalic ?? carouselOverride?.fonts?.headingItalic ?? brandFonts.headingItalic;
  const activeBodyWeight    = sFontOv?.bodyWeight    ?? carouselOverride?.fonts?.bodyWeight    ?? brandFonts.bodyWeight;
  const activeBodyItalic    = sFontOv?.bodyItalic    ?? carouselOverride?.fonts?.bodyItalic    ?? brandFonts.bodyItalic;
  const activeExtraWeight   = sFontOv?.extraWeight   ?? carouselOverride?.fonts?.extraWeight   ?? brandFonts.extraWeight;
  const activeExtraItalic   = sFontOv?.extraItalic   ?? carouselOverride?.fonts?.extraItalic   ?? brandFonts.extraItalic;

  // Determine which brand font was used at generation time to get the correct `from` for substitution.
  const htmlAuthFonts =
    sHtmlBase === branding.colorsDark  ? brandFontsForTheme(branding.fonts, branding.fontsDark, branding.fontsLight, "dark")
    : sHtmlBase === branding.colorsLight ? brandFontsForTheme(branding.fonts, branding.fontsDark, branding.fontsLight, "light")
    : branding.fonts;

  return {
    colorSubstitution: { from: { ...sHtmlBase }, to: mergedColors },
    effectivePalette: mergedColors,
    accentOverride: mergedColors.accent,
    fontSubstitution: {
      heading: { from: htmlAuthFonts.heading, to: activeHeading, weight: activeHeadingWeight, italic: activeHeadingItalic },
      body:    { from: htmlAuthFonts.body,    to: activeBody,    weight: activeBodyWeight,    italic: activeBodyItalic    },
      extra:   { from: htmlAuthFonts.extra ?? htmlAuthFonts.body, to: activeExtra ?? activeBody },
      extraWeight: activeExtraWeight,
      extraItalic: activeExtraItalic,
    },
    logoConfig: (() => {
      const effectiveMode = carouselOverride?.watermarkMode ?? branding.watermarkMode ?? "logo";
      const effectiveText = carouselOverride?.watermarkText ?? branding.watermarkText;
      const effectiveTextColor =
        slideTheme === "dark"
          ? (carouselOverride?.watermarkTextColorDark  ?? branding.watermarkTextColorDark  ?? carouselOverride?.watermarkTextColor ?? branding.watermarkTextColor)
          : slideTheme === "light"
          ? (carouselOverride?.watermarkTextColorLight ?? branding.watermarkTextColorLight ?? carouselOverride?.watermarkTextColor ?? branding.watermarkTextColor)
          : (carouselOverride?.watermarkTextColor ?? branding.watermarkTextColor);
      if (sLogoPath || effectiveMode === "text" || effectiveMode === "none") {
        return { path: sLogoPath ?? "none", position: logoPosition, height: logoHeight, mode: effectiveMode, text: effectiveText, textColor: effectiveTextColor };
      }
      return undefined;
    })(),
  };
}
