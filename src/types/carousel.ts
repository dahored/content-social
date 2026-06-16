export type AspectRatio = "1:1" | "4:5" | "9:16";
export type ContentKind = "post" | "carousel";

import type { LogoPosition, BrandColors, WatermarkMode } from "./brand";

export type SlideColorSet = {
  background?: string;
  title?: string;
  body?: string;
  accent?: string;
  backgroundExtra?: string;
  titleExtra?: string;
  bodyExtra?: string;
  backgroundExtraAlt?: string;
  titleExtraAlt?: string;
  bodyExtraAlt?: string;
  accesoriesOrDecorations?: string;
  glowOrShadows?: string;
};

export interface CarouselBrandingOverride {
  theme?: "dark" | "light" | "default";
  logoPosition?: LogoPosition;
  logoHeight?: number;
  watermarkMode?: WatermarkMode;
  watermarkText?: string;
  watermarkTextColor?: string;
  watermarkTextColorDark?: string;
  watermarkTextColorLight?: string;
  colors?: SlideColorSet;      // override for default + dark themes
  colorsLight?: SlideColorSet; // override for light theme only
  fonts?: {
    heading?: string;
    body?: string;
    extra?: string;
    headingWeight?: string;
    headingItalic?: boolean;
    bodyWeight?: string;
    bodyItalic?: boolean;
    extraWeight?: string;
    extraItalic?: boolean;
  };
}

export interface PublishHistoryEntry {
  destination: string;
  timestamp: string;
  success: boolean;
  error?: string;
};

export interface Slide {
  id: string;
  html: string;
  previousVersions: string[];
  order: number;
  notes: string;
  styleOverride?: {
    theme?: "dark" | "light" | "default";
    colors?: SlideColorSet;      // default theme overrides
    colorsDark?: SlideColorSet;  // dark theme overrides (independent from default)
    colorsLight?: SlideColorSet; // light theme overrides
    fonts?: { heading?: string; body?: string; extra?: string; headingWeight?: string; headingItalic?: boolean; bodyWeight?: string; bodyItalic?: boolean; extraWeight?: string; extraItalic?: boolean };      // default theme font overrides
    fontsDark?: { heading?: string; body?: string; extra?: string; headingWeight?: string; headingItalic?: boolean; bodyWeight?: string; bodyItalic?: boolean; extraWeight?: string; extraItalic?: boolean };  // dark theme font overrides
    fontsLight?: { heading?: string; body?: string; extra?: string; headingWeight?: string; headingItalic?: boolean; bodyWeight?: string; bodyItalic?: boolean; extraWeight?: string; extraItalic?: boolean }; // light theme font overrides
    logoPath?: string;       // logo override for default theme
    logoPathDark?: string;   // logo override for dark theme (light-colored logo on dark bg)
    logoPathLight?: string;  // logo override for light theme (dark-colored logo on light bg)
    logoPosition?: LogoPosition;
    logoHeight?: number;
    customBackground?: string;
  };
}

export interface ReferenceImage {
  id: string;
  url: string;       // e.g. "/uploads/abc.png"
  absPath: string;    // absolute path for Claude to Read
  name: string;       // original filename or description
  addedAt: string;
}

export interface Carousel {
  id: string;
  name: string;
  kind: ContentKind;
  accountId?: string;
  networkId?: string;
  aspectRatio: AspectRatio;
  slides: Slide[];
  referenceImages: ReferenceImage[];
  caption?: string;
  hashtags?: string[];
  publishHistory?: PublishHistoryEntry[];
  brandingOverride?: CarouselBrandingOverride;
  chatSessionId: string | null;
  isTemplate: boolean;
  tags: string[];
  /** Source template id when this carousel was created from one. */
  templateId?: string;
  /** When true, chat edits are routed through the slot-fill flow to preserve HTML structure. */
  templateLocked?: boolean;
  /** Grid that originated this carousel via the Masivo (bulk) flow. */
  sourceGridId?: string;
  /** Unique ID for a single bulk generation run. All carousels from the same run share this. */
  bulkRunId?: string;
  /**
   * The merged brand palette that was active when slides were last AI-generated.
   * Used as the `from` base for color substitution so the correct hex values are
   * replaced even if the brand palette is updated after generation.
   */
  generationPalette?: BrandColors;
  /** Planned publication date/time (ISO 8601). Time portion is optional. */
  scheduledAt?: string;
  /** Desired number of slides the user selected at creation time — used as the AI generation target. */
  targetSlideCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CarouselsData {
  carousels: Carousel[];
}

export const DIMENSIONS: Record<AspectRatio, { width: number; height: number }> = {
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
  "9:16": { width: 1080, height: 1920 },
};

export const MAX_SLIDES = 20;
export const MAX_VERSIONS = 5;
