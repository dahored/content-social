"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Moon, Sun, Sparkles, AlignLeft, AlignCenter, AlignRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ColorPicker } from "@/components/brand/ColorPicker";
import { FontSelector, loadGoogleFont } from "@/components/brand/FontSelector";
import { detectSlideRootBackground } from "@/lib/slide-html";
import { useI18n } from "@/lib/i18n/context";
import { BRAND_COLOR_GROUPS } from "@/lib/brand-color-groups";
import type { CarouselBrandingOverride, Slide, SlideColorSet } from "@/types/carousel";
import type { BrandFonts, LogoPosition, WatermarkMode } from "@/types/brand";

const LOGO_POSITIONS: { value: LogoPosition; Icon: React.ElementType }[] = [
  { value: "bottom-left",   Icon: AlignLeft },
  { value: "bottom-center", Icon: AlignCenter },
  { value: "bottom-right",  Icon: AlignRight },
];

type ColorSet = {
  background: string; title: string; body: string; accent: string;
  backgroundExtra: string; titleExtra: string; bodyExtra: string;
  backgroundExtraAlt: string; titleExtraAlt: string; bodyExtraAlt: string;
  accesoriesOrDecorations: string; glowOrShadows: string;
};
type FontSet = BrandFonts;
type LogoOption = { path: string; label: string };
type ContentTab = "colors" | "fonts" | "logo";

const DEFAULT_LIGHT: ColorSet = {
  background: "#ffffff", title: "#1a1a2e", body: "#1a1a2e", accent: "#7f22fe",
  backgroundExtra: "#f8f8f8", titleExtra: "#1a1a2e", bodyExtra: "#1a1a2e",
  backgroundExtraAlt: "#e8e8e8", titleExtraAlt: "#1a1a2e", bodyExtraAlt: "#1a1a2e",
  accesoriesOrDecorations: "#f0f0f0", glowOrShadows: "#7f22fe",
};

/** Per-theme logo options. Each key is optional — only show picker when there are options. */
export interface ThemeLogos {
  default?: LogoOption[];
  dark?: LogoOption[];
  light?: LogoOption[];
}

/**
 * Per-theme auto-selected logo path — mirrors logoForTheme() in slide-renderer-props.ts.
 * Used so the picker can highlight the correct brand default (not just the first option).
 */
export interface BrandDefaultLogoPaths {
  default?: string;
  dark?: string;
  light?: string;
}

interface StyleOverridePanelProps {
  brandColors: ColorSet;
  brandColorsDark?: ColorSet;
  brandColorsLight?: ColorSet;
  brandFonts: FontSet;
  brandFontsDark?: FontSet;
  brandFontsLight?: FontSet;
  brandWatermarkMode?: WatermarkMode;
  brandWatermarkText?: string;
  brandWatermarkTextColor?: string;
  brandWatermarkTextColorDark?: string;
  brandWatermarkTextColorLight?: string;
  themeLogos?: ThemeLogos;
  brandDefaultLogoPaths?: BrandDefaultLogoPaths;
  override: CarouselBrandingOverride;
  onCarouselOverrideChange?: (override: CarouselBrandingOverride) => void;
  onClose: () => void;
  activeSlide?: Slide;
  onSlideOverrideChange?: (slideId: string, override: NonNullable<Slide["styleOverride"]>) => void;
  initialSlideTheme?: "dark" | "light" | "default";
}

export function StyleOverridePanel({
  brandColors,
  brandColorsDark,
  brandColorsLight,
  brandFonts,
  brandFontsDark,
  brandFontsLight,
  brandWatermarkMode,
  brandWatermarkText,
  brandWatermarkTextColor,
  brandWatermarkTextColorDark,
  brandWatermarkTextColorLight,
  themeLogos,
  brandDefaultLogoPaths,
  override,
  onCarouselOverrideChange,
  onClose,
  activeSlide,
  onSlideOverrideChange,
  initialSlideTheme,
}: StyleOverridePanelProps) {
  const { t } = useI18n();
  const [themeTab, setThemeTab] = useState<"dark" | "light" | "default">(initialSlideTheme ?? "default");
  const [contentTab, setContentTab] = useState<ContentTab>("colors");

  useEffect(() => { setThemeTab(initialSlideTheme ?? "default"); }, [initialSlideTheme]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setThemeTab(initialSlideTheme ?? "default"); }, [activeSlide?.id]);

  const baseDefault = brandColors;
  const baseDark    = brandColorsDark ?? brandColors;
  const baseLight   = brandColorsLight ?? DEFAULT_LIGHT;

  const brandFontsForTab =
    themeTab === "light" ? (brandFontsLight ?? brandFonts)
    : themeTab === "dark"  ? (brandFontsDark  ?? brandFonts)
    : brandFonts;

  const carouselHeading = override.fonts?.heading ?? brandFontsForTab.heading;
  const carouselBody    = override.fonts?.body    ?? brandFontsForTab.body;
  const carouselExtra   = override.fonts?.extra   ?? brandFontsForTab.extra;

  const slideFontsForTab =
    themeTab === "dark"  ? (activeSlide?.styleOverride?.fontsDark  ?? activeSlide?.styleOverride?.fonts)
    : themeTab === "light" ? (activeSlide?.styleOverride?.fontsLight ?? activeSlide?.styleOverride?.fonts)
    : activeSlide?.styleOverride?.fonts;

  const slideEffectiveHeading = slideFontsForTab?.heading ?? carouselHeading;
  const slideEffectiveBody    = slideFontsForTab?.body    ?? carouselBody;
  const slideEffectiveExtra   = slideFontsForTab?.extra   ?? carouselExtra;
  const slideEffectiveHeadingWeight = slideFontsForTab?.headingWeight ?? override.fonts?.headingWeight;
  const slideEffectiveHeadingItalic = slideFontsForTab?.headingItalic ?? override.fonts?.headingItalic;
  const slideEffectiveBodyWeight    = slideFontsForTab?.bodyWeight    ?? override.fonts?.bodyWeight;
  const slideEffectiveBodyItalic    = slideFontsForTab?.bodyItalic    ?? override.fonts?.bodyItalic;
  const slideEffectiveExtraWeight   = slideFontsForTab?.extraWeight   ?? override.fonts?.extraWeight;
  const slideEffectiveExtraItalic   = slideFontsForTab?.extraItalic   ?? override.fonts?.extraItalic;

  useEffect(() => { if (slideEffectiveHeading) loadGoogleFont(slideEffectiveHeading); }, [slideEffectiveHeading]);
  useEffect(() => { if (slideEffectiveBody)    loadGoogleFont(slideEffectiveBody);    }, [slideEffectiveBody]);
  useEffect(() => { if (slideEffectiveExtra)   loadGoogleFont(slideEffectiveExtra);   }, [slideEffectiveExtra]);

  const slideOverride = activeSlide?.styleOverride ?? {};

  const handleThemeChange = (tab: "dark" | "light" | "default") => {
    setThemeTab(tab);
    if (!activeSlide || !onSlideOverrideChange) return;
    onSlideOverrideChange(activeSlide.id, { ...slideOverride, theme: tab });
  };

  const handleSlideColorChange = (key: keyof ColorSet, value: string) => {
    if (!activeSlide || !onSlideOverrideChange) return;
    if (themeTab === "light") {
      onSlideOverrideChange(activeSlide.id, { ...slideOverride, colorsLight: { ...slideOverride.colorsLight, [key]: value } });
    } else if (themeTab === "dark") {
      onSlideOverrideChange(activeSlide.id, { ...slideOverride, colorsDark: { ...slideOverride.colorsDark, [key]: value } });
    } else {
      onSlideOverrideChange(activeSlide.id, { ...slideOverride, colors: { ...slideOverride.colors, [key]: value } });
    }
  };

  const handleSlideFontChange = (key: keyof FontSet | string, value: string | boolean | undefined) => {
    if (!activeSlide || !onSlideOverrideChange) return;
    if (themeTab === "light") {
      onSlideOverrideChange(activeSlide.id, { ...slideOverride, fontsLight: { ...slideOverride.fontsLight, [key]: value } });
    } else if (themeTab === "dark") {
      onSlideOverrideChange(activeSlide.id, { ...slideOverride, fontsDark: { ...slideOverride.fontsDark, [key]: value } });
    } else {
      onSlideOverrideChange(activeSlide.id, { ...slideOverride, fonts: { ...slideOverride.fonts, [key]: value } });
    }
  };

  const handleSlideLogoChange = (path: string | null) => {
    if (!activeSlide || !onSlideOverrideChange) return;
    if (themeTab === "light") {
      onSlideOverrideChange(activeSlide.id, { ...slideOverride, logoPathLight: path ?? undefined });
    } else if (themeTab === "dark") {
      onSlideOverrideChange(activeSlide.id, { ...slideOverride, logoPathDark: path ?? undefined });
    } else {
      onSlideOverrideChange(activeSlide.id, { ...slideOverride, logoPath: path ?? undefined });
    }
  };

  const handleResetTheme = () => {
    if (!activeSlide || !onSlideOverrideChange) return;

    const next = { ...slideOverride } as NonNullable<Slide["styleOverride"]>;
    next.theme = themeTab;
    if (themeTab === "default") {
      delete next.colors; delete next.fonts; delete next.logoPath;
    } else if (themeTab === "dark") {
      delete next.colorsDark; delete next.fontsDark; delete next.logoPathDark;
    } else {
      delete next.colorsLight; delete next.fontsLight; delete next.logoPathLight;
    }
    onSlideOverrideChange(activeSlide.id, next);

    if (onCarouselOverrideChange) {
      const carouselNext = { ...override };
      if (themeTab === "light") {
        delete carouselNext.colorsLight;
      } else if (themeTab === "default") {
        // carousel.colors covers default+dark themes — only clear on default tab restore
        delete carouselNext.colors;
        delete carouselNext.fonts;
      }
      // dark tab: carousel.colors is shared with default, don't touch it
      onCarouselOverrideChange(carouselNext);
    }
  };

  const detectedBg = useMemo(
    () => (activeSlide ? detectSlideRootBackground(activeSlide.html) : null),
    [activeSlide?.html] // eslint-disable-line react-hooks/exhaustive-deps
  );
  void detectedBg;

  const carouselActiveOverride = themeTab === "light" ? override.colorsLight : override.colors;
  const slideActiveOverride: Partial<SlideColorSet> | undefined =
    themeTab === "light" ? slideOverride.colorsLight
    : themeTab === "dark" ? slideOverride.colorsDark
    : slideOverride.colors;
  const activeBase = themeTab === "light" ? baseLight : themeTab === "dark" ? baseDark : baseDefault;

  const resolveSlideColor = (key: keyof ColorSet): string => {
    const resolved = slideActiveOverride?.[key] ?? carouselActiveOverride?.[key] ?? activeBase[key];
    if (resolved != null) return resolved;
    if (key === "bodyExtra") return activeBase.body;
    if (key === "backgroundExtraAlt") return activeBase.backgroundExtra;
    if (key === "bodyExtraAlt") return activeBase.body;
    if (key === "titleExtra") return activeBase.title;
    if (key === "titleExtraAlt") return activeBase.title;
    if (key === "glowOrShadows") return activeBase.accent;
    return "#000000";
  };

  const activeLogoOptions: LogoOption[] = themeLogos?.[themeTab] ?? [];
  const logoOverridePath =
    themeTab === "light" ? slideOverride.logoPathLight
    : themeTab === "dark" ? slideOverride.logoPathDark
    : slideOverride.logoPath;
  const brandFallbackLogoPath = brandDefaultLogoPaths?.[themeTab] ?? activeLogoOptions[0]?.path;
  const effectiveLogoPath = logoOverridePath ?? brandFallbackLogoPath;

  const colorGroups = BRAND_COLOR_GROUPS.map(group => ({
    labelKey: group.groupKey,
    fields: group.fields.map(f => ({ key: f.key as keyof ColorSet, translationKey: f.labelKey })),
  }));

  const CONTENT_TABS: { id: ContentTab; label: string }[] = [
    { id: "colors", label: t("colors") },
    { id: "fonts",  label: t("fonts") },
    { id: "logo",   label: t("logoWatermark") },
  ];

  return (
    <div className="oc-fade fixed top-14 bottom-0 right-0 z-40 w-[85vw] max-w-72 tb:static tb:top-auto tb:bottom-auto tb:right-auto tb:z-auto tb:w-72 tb:max-w-none border-l border-border shrink-0 flex flex-col overflow-hidden bg-background">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <span className="text-sm font-semibold">{t("slideStyle")}</span>
        <div className="flex items-center gap-2">
          {activeSlide && onSlideOverrideChange && (
            <button
              onClick={handleResetTheme}
              className="text-xs text-muted-foreground hover:text-accent transition-colors cursor-pointer"
            >
              {t("slideStyleRestore")}
            </button>
          )}
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {!activeSlide ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <p className="text-sm text-muted-foreground">{t("slideSelectPrompt")}</p>
        </div>
      ) : (
        <>
          {/* Content tabs */}
          <div className="flex items-center gap-0.5 p-1 border-b border-border shrink-0">
            {CONTENT_TABS.map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setContentTab(id)}
                className={`flex-1 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  contentTab === id
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5">

            {/* ── COLORES ── */}
            {contentTab === "colors" && (
              <section>
                {/* Theme selector */}
                <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-md mb-4">
                  {(["default", "dark", "light"] as const).map((tab) => {
                    const Icon = tab === "default" ? Sparkles : tab === "dark" ? Moon : Sun;
                    const label = tab === "default" ? t("themeDefault") : tab === "dark" ? t("slideThemeDark") : t("slideThemeLight");
                    return (
                      <button
                        key={tab}
                        onClick={() => handleThemeChange(tab)}
                        className={`flex-1 flex items-center justify-center gap-1 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                          themeTab === tab ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Icon className="h-2.5 w-2.5" />
                        {label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-col gap-4">
                  {colorGroups.map((group) => (
                    <div key={group.labelKey}>
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">{t(group.labelKey)}</p>
                      <div className="flex flex-col gap-2.5">
                        {group.fields.map(({ key, translationKey }) => (
                          <ColorPicker
                            key={`slide-${themeTab}-${key}`}
                            label={t(translationKey)}
                            value={resolveSlideColor(key)}
                            onChange={(v) => handleSlideColorChange(key, v)}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ── FUENTES ── */}
            {contentTab === "fonts" && (
              <section>
                <div className="flex flex-col gap-4">
                  <FontSelector label={t("slideFontHeading")} value={slideEffectiveHeading} onChange={(v) => handleSlideFontChange("heading", v)} />
                  <div className="flex items-center gap-2 -mt-2">
                    <select
                      value={slideEffectiveHeadingWeight ?? ""}
                      onChange={(e) => handleSlideFontChange("headingWeight", e.target.value || undefined)}
                      className="h-7 rounded-md border border-border bg-background text-xs px-2 focus:outline-none focus:ring-1 focus:ring-ring"
                    >
                      <option value="">Auto</option>
                      <option value="100">100 · Thin</option>
                      <option value="200">200 · ExtraLight</option>
                      <option value="300">300 · Light</option>
                      <option value="400">400 · Regular</option>
                      <option value="500">500 · Medium</option>
                      <option value="600">600 · SemiBold</option>
                      <option value="700">700 · Bold</option>
                      <option value="800">800 · ExtraBold</option>
                      <option value="900">900 · Black</option>
                    </select>
                    <button
                      onClick={() => handleSlideFontChange("headingItalic", !slideEffectiveHeadingItalic)}
                      className={`h-7 w-7 rounded-md border text-xs font-bold italic transition-colors cursor-pointer ${
                        slideEffectiveHeadingItalic
                          ? "bg-accent/15 border-accent text-accent"
                          : "border-border text-muted-foreground hover:border-foreground"
                      }`}
                      title="Italic"
                    >
                      I
                    </button>
                  </div>
                  <FontSelector label={t("slideFontBody")}    value={slideEffectiveBody}    onChange={(v) => handleSlideFontChange("body",    v)} />
                  <div className="flex items-center gap-2 -mt-2">
                    <select
                      value={slideEffectiveBodyWeight ?? ""}
                      onChange={(e) => handleSlideFontChange("bodyWeight", e.target.value || undefined)}
                      className="h-7 rounded-md border border-border bg-background text-xs px-2 focus:outline-none focus:ring-1 focus:ring-ring"
                    >
                      <option value="">Auto</option>
                      <option value="100">100 · Thin</option>
                      <option value="200">200 · ExtraLight</option>
                      <option value="300">300 · Light</option>
                      <option value="400">400 · Regular</option>
                      <option value="500">500 · Medium</option>
                      <option value="600">600 · SemiBold</option>
                      <option value="700">700 · Bold</option>
                      <option value="800">800 · ExtraBold</option>
                      <option value="900">900 · Black</option>
                    </select>
                    <button
                      onClick={() => handleSlideFontChange("bodyItalic", !slideEffectiveBodyItalic)}
                      className={`h-7 w-7 rounded-md border text-xs font-bold italic transition-colors cursor-pointer ${
                        slideEffectiveBodyItalic
                          ? "bg-accent/15 border-accent text-accent"
                          : "border-border text-muted-foreground hover:border-foreground"
                      }`}
                      title="Italic"
                    >
                      I
                    </button>
                  </div>
                  <FontSelector
                    label={t("slideFontExtra")}
                    value={slideEffectiveExtra ?? slideEffectiveBody}
                    onChange={(v) => handleSlideFontChange("extra", v)}
                  />
                  <div className="flex items-center gap-2 -mt-2">
                    <select
                      value={slideEffectiveExtraWeight ?? ""}
                      onChange={(e) => handleSlideFontChange("extraWeight", e.target.value || undefined)}
                      className="h-7 rounded-md border border-border bg-background text-xs px-2 focus:outline-none focus:ring-1 focus:ring-ring"
                    >
                      <option value="">Auto</option>
                      <option value="100">100 · Thin</option>
                      <option value="200">200 · ExtraLight</option>
                      <option value="300">300 · Light</option>
                      <option value="400">400 · Regular</option>
                      <option value="500">500 · Medium</option>
                      <option value="600">600 · SemiBold</option>
                      <option value="700">700 · Bold</option>
                      <option value="800">800 · ExtraBold</option>
                      <option value="900">900 · Black</option>
                    </select>
                    <button
                      onClick={() => handleSlideFontChange("extraItalic", !slideEffectiveExtraItalic)}
                      className={`h-7 w-7 rounded-md border text-xs font-bold italic transition-colors cursor-pointer ${
                        slideEffectiveExtraItalic
                          ? "bg-accent/15 border-accent text-accent"
                          : "border-border text-muted-foreground hover:border-foreground"
                      }`}
                      title="Italic"
                    >
                      I
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* ── LOGO ── */}
            {contentTab === "logo" && (
              <section>
                {/* Watermark mode */}
                {(() => {
                  const effectiveMode = override.watermarkMode ?? brandWatermarkMode ?? "logo";
                  const effectiveText = override.watermarkText ?? brandWatermarkText ?? "";
                  const brandColorForTab =
                    themeTab === "dark"  ? (brandWatermarkTextColorDark  ?? brandWatermarkTextColor ?? "#ffffff")
                    : themeTab === "light" ? (brandWatermarkTextColorLight ?? brandWatermarkTextColor ?? "#ffffff")
                    : (brandWatermarkTextColor ?? "#ffffff");
                  const overrideColorForTab =
                    themeTab === "dark"  ? (override.watermarkTextColorDark  ?? override.watermarkTextColor)
                    : themeTab === "light" ? (override.watermarkTextColorLight ?? override.watermarkTextColor)
                    : override.watermarkTextColor;
                  const effectiveColor = overrideColorForTab ?? brandColorForTab;
                  const setMode = (m: WatermarkMode) => onCarouselOverrideChange?.({ ...override, watermarkMode: m });
                  const setText = (v: string) => onCarouselOverrideChange?.({ ...override, watermarkText: v });
                  const setColor = (v: string) => {
                    if (themeTab === "dark")        onCarouselOverrideChange?.({ ...override, watermarkTextColorDark:  v });
                    else if (themeTab === "light")  onCarouselOverrideChange?.({ ...override, watermarkTextColorLight: v });
                    else                            onCarouselOverrideChange?.({ ...override, watermarkTextColor: v });
                  };
                  return (
                    <div className="mb-4">
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">{t("logoWatermark")}</label>
                      <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-md mb-3">
                        {(["logo", "text", "none"] as WatermarkMode[]).map((mode) => (
                          <button
                            key={mode}
                            onClick={() => setMode(mode)}
                            className={`flex-1 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                              effectiveMode === mode ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {mode === "logo" ? t("watermarkModeLogo") : mode === "text" ? t("watermarkModeText") : t("watermarkModeNone")}
                          </button>
                        ))}
                      </div>
                      <div className={`mb-2 ${effectiveMode !== "text" ? "opacity-40 pointer-events-none" : ""}`}>
                        <label className="text-[10px] text-muted-foreground block mb-1">{t("watermarkModeText")}</label>
                        <div className="flex items-center gap-2">
                          <Input
                            value={effectiveText}
                            onChange={(e) => setText(e.target.value)}
                            placeholder={t("watermarkTextPlaceholder")}
                            className="h-8 text-xs flex-1"
                          />
                          <div className="relative shrink-0">
                            <input
                              type="color"
                              value={effectiveColor}
                              onChange={(e) => setColor(e.target.value)}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              aria-label="watermark text color"
                            />
                            <div className="h-8 w-8 rounded-md border border-border shadow-sm cursor-pointer" style={{ backgroundColor: effectiveColor }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {activeLogoOptions.length > 0 && (
                  <div className="mb-3">
                    <label className="text-xs text-muted-foreground mb-1.5 block">{t("variant")}</label>
                    <div className="flex flex-wrap gap-2">
                      {activeLogoOptions.map(({ path, label }) => {
                        const isEffective = effectiveLogoPath === path;
                        const isOverride  = logoOverridePath  === path;
                        return (
                          <button
                            key={path}
                            onClick={() => handleSlideLogoChange(isOverride ? null : path)}
                            title={label}
                            className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-colors cursor-pointer ${
                              isOverride
                                ? "border-accent bg-accent/5"
                                : isEffective
                                  ? "border-accent/40 bg-accent/5"
                                  : "border-border hover:border-muted-foreground/50"
                            }`}
                          >
                            <div className="w-16 h-8 flex items-center justify-center bg-muted/50 rounded">
                              <img src={path} alt={label} className="max-h-7 max-w-full object-contain" />
                            </div>
                            <span className="text-[10px] text-muted-foreground">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {logoOverridePath && (
                      <button
                        onClick={() => handleSlideLogoChange(null)}
                        className="mt-2 text-xs text-muted-foreground hover:text-accent transition-colors cursor-pointer"
                      >
                        {t("slideRestoreAutoLogo")}
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-end gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">{t("position")}</label>
                    <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-md">
                      {LOGO_POSITIONS.map(({ value, Icon }) => (
                        <button
                          key={value}
                          onClick={() => {
                            if (!activeSlide || !onSlideOverrideChange) return;
                            onSlideOverrideChange(activeSlide.id, { ...slideOverride, logoPosition: value });
                          }}
                          className={`flex items-center justify-center h-7 w-7 rounded transition-colors cursor-pointer ${
                            (slideOverride.logoPosition ?? "bottom-center") === value
                              ? "bg-background text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                          title={value}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">{t("logoHeight")}</label>
                    <input
                      type="number"
                      min={24}
                      max={120}
                      value={slideOverride.logoHeight ?? 72}
                      onChange={(e) => {
                        if (!activeSlide || !onSlideOverrideChange) return;
                        onSlideOverrideChange(activeSlide.id, {
                          ...slideOverride,
                          logoHeight: Math.min(120, Math.max(24, Number(e.target.value))),
                        });
                      }}
                      className="w-16 h-7 rounded-md border border-border bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </div>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
