export interface BrandColors {
  // main base
  background: string;           // slide background
  title: string;                // title / label text color
  body: string;                 // main body text color
  accent: string;               // accent word color (highlights in body text)

  // extras — panels, CTAs, grid items
  backgroundExtra: string;      // background for CTAs, grid, list
  titleExtra: string;           // title color for CTAs, grid, list
  bodyExtra: string;            // body text color for CTAs, grid, list

  backgroundExtraAlt: string;   // alternate background for CTAs, grid, list
  titleExtraAlt: string;        // alt title color for CTAs, grid, list
  bodyExtraAlt: string;         // alt body text for CTAs, grid, list

  // accessories / decoration
  accesoriesOrDecorations: string;  // shapes, dots, borders — NEVER text
  glowOrShadows: string;            // glow / shadow effects
}

export interface BrandFonts {
  heading: string;
  body: string;
  extra?: string; // CTAs, pills, grids, list items
  headingWeight?: string;
  headingItalic?: boolean;
  bodyWeight?: string;
  bodyItalic?: boolean;
  extraWeight?: string;
  extraItalic?: boolean;
}

export interface CustomFont {
  name: string;
  path: string;
}

export type LogoPosition = "bottom-left" | "bottom-center" | "bottom-right";
export type WatermarkMode = "logo" | "text" | "none";

export interface BrandConfig {
  name: string;
  colors: BrandColors;
  colorsDark?: BrandColors;
  colorsLight?: BrandColors;
  fonts: BrandFonts;
  fontsDark?: BrandFonts;
  fontsLight?: BrandFonts;
  customFonts: CustomFont[];
  logoPath: string | null;
  logoPathDark?: string | null;
  logoPathLight?: string | null;
  logoPosition?: LogoPosition;
  logoHeight?: number;
  logoPositionDark?: LogoPosition;
  logoHeightDark?: number;
  logoPositionLight?: LogoPosition;
  logoHeightLight?: number;
  watermarkMode?: WatermarkMode;        // "logo" | "text" | "none" — default "logo"
  watermarkText?: string;               // used when watermarkMode === "text"
  watermarkTextColor?: string;          // default theme text color
  watermarkTextColorDark?: string;      // dark theme text color
  watermarkTextColorLight?: string;     // light theme text color
  styleKeywords: string[];
  createdAt: string;
  updatedAt: string;
}

// Multi-brand entity (used in Fase 3+)
export interface Brand {
  id: string;
  name: string;
  colors: BrandColors;
  colorsDark?: BrandColors;
  colorsLight?: BrandColors;
  fonts: BrandFonts;
  fontsDark?: BrandFonts;
  fontsLight?: BrandFonts;
  logoPath: string | null;
  logoPathDark?: string | null;
  logoPathLight?: string | null;
  logoPosition?: LogoPosition;
  logoHeight?: number;
  logoPositionDark?: LogoPosition;
  logoHeightDark?: number;
  logoPositionLight?: LogoPosition;
  logoHeightLight?: number;
  watermarkMode?: WatermarkMode;
  watermarkText?: string;
  watermarkTextColor?: string;
  watermarkTextColorDark?: string;
  watermarkTextColorLight?: string;
  styleKeywords: string[];
  createdAt: string;
  updatedAt: string;
}

export interface BrandsData {
  brands: Brand[];
}

export const DEFAULT_BRAND: BrandConfig = {
  name: "",
  colors: {
    background: "#1a1a2e",
    title: "#ffffff",
    body: "#ffffff",
    accent: "#7f22fe",
    backgroundExtra: "#16213e",
    titleExtra: "#ffffff",
    bodyExtra: "#e0e0e0",
    backgroundExtraAlt: "#e8e8e8",
    titleExtraAlt: "#1a1a2e",
    bodyExtraAlt: "#1a1a2e",
    accesoriesOrDecorations: "#16213e",
    glowOrShadows: "#7f22fe",
  },
  fonts: {
    heading: "Inter",
    body: "Inter",
  },
  customFonts: [],
  logoPath: null,
  styleKeywords: [],
  createdAt: "",
  updatedAt: "",
};
