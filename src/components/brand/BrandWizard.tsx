"use client";

import { useState, useEffect, useCallback } from "react";
import { Check, Palette, Moon, Sun, Sparkles, AlignLeft, AlignCenter, AlignRight, Droplets, Type, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ColorPicker } from "./ColorPicker";
import { FontSelector, loadGoogleFont } from "./FontSelector";
import { LogoUpload } from "./LogoUpload";
import { useI18n } from "@/lib/i18n/context";
import { BRAND_COLOR_GROUPS } from "@/lib/brand-color-groups";
import type { Brand, BrandColors, BrandFonts, LogoPosition, WatermarkMode } from "@/types/brand";

interface BrandWizardProps {
  onComplete: (brand: Brand) => void;
  brandId?: string;
  initialBrand?: Brand;
}

const STYLE_OPTIONS = [
  "minimal", "bold", "playful", "corporate", "luxury",
  "vintage", "modern", "elegant", "creative", "professional",
] as const;
type StyleKeyword = typeof STYLE_OPTIONS[number];
const STYLE_LABEL_KEYS: Record<StyleKeyword, `styleKeyword${Capitalize<StyleKeyword>}`> = {
  minimal: "styleKeywordMinimal", bold: "styleKeywordBold", playful: "styleKeywordPlayful",
  corporate: "styleKeywordCorporate", luxury: "styleKeywordLuxury", vintage: "styleKeywordVintage",
  modern: "styleKeywordModern", elegant: "styleKeywordElegant", creative: "styleKeywordCreative",
  professional: "styleKeywordProfessional",
};

const DEFAULT_COLORS: BrandColors = {
  background: "#1a1a2e", title: "#ffffff", body: "#ffffff", accent: "#7f22fe",
  backgroundExtra: "#1e2a4a", titleExtra: "#ffffff", bodyExtra: "#ffffff",
  backgroundExtraAlt: "#162040", titleExtraAlt: "#ffffff", bodyExtraAlt: "#e0e0ff",
  accesoriesOrDecorations: "#16213e", glowOrShadows: "#7f22fe",
};
const DEFAULT_COLORS_LIGHT: BrandColors = {
  background: "#ffffff", title: "#1a1a2e", body: "#1a1a2e", accent: "#7f22fe",
  backgroundExtra: "#f5f5f5", titleExtra: "#1a1a2e", bodyExtra: "#1a1a2e",
  backgroundExtraAlt: "#e8e8e8", titleExtraAlt: "#333333", bodyExtraAlt: "#333333",
  accesoriesOrDecorations: "#f0f0f0", glowOrShadows: "#7f22fe",
};
const DEFAULT_FONTS: BrandFonts = { heading: "Inter", body: "Inter" };

const LOGO_POSITIONS: { value: LogoPosition; Icon: React.ElementType }[] = [
  { value: "bottom-left",   Icon: AlignLeft },
  { value: "bottom-center", Icon: AlignCenter },
  { value: "bottom-right",  Icon: AlignRight },
];

type ThemeTab = "default" | "dark" | "light";
type ContentTab = "colors" | "fonts" | "logo" | "style";

const DEFAULT_DRAFT = {
  name: "",
  colors: DEFAULT_COLORS,
  colorsDark: undefined as BrandColors | undefined,
  colorsLight: DEFAULT_COLORS_LIGHT,
  fonts: DEFAULT_FONTS,
  fontsDark: undefined as BrandFonts | undefined,
  fontsLight: undefined as BrandFonts | undefined,
  logoPath: null as string | null,
  logoPathLight: null as string | null,
  logoPathDark: null as string | null,
  logoPosition: "bottom-center" as LogoPosition,
  logoHeight: 72,
  logoPositionDark: undefined as LogoPosition | undefined,
  logoHeightDark: undefined as number | undefined,
  logoPositionLight: undefined as LogoPosition | undefined,
  logoHeightLight: undefined as number | undefined,
  watermarkMode: "logo" as WatermarkMode,
  watermarkText: "" as string,
  watermarkTextColor: "#ffffff" as string,
  watermarkTextColorDark: undefined as string | undefined,
  watermarkTextColorLight: undefined as string | undefined,
  styleKeywords: [] as string[],
};

export function BrandWizard({ onComplete, brandId, initialBrand }: BrandWizardProps) {
  const { t } = useI18n();
  const isEdit = Boolean(brandId);
  const [draft, setDraft] = useState(DEFAULT_DRAFT);
  const [saving, setSaving] = useState(false);
  const [themeTab, setThemeTab] = useState<ThemeTab>("default");
  const [contentTab, setContentTab] = useState<ContentTab>("colors");

  useEffect(() => {
    loadGoogleFont(draft.fonts.heading);
    loadGoogleFont(draft.fonts.body);
    if (draft.fonts.extra) loadGoogleFont(draft.fonts.extra);
  }, [draft.fonts.heading, draft.fonts.body, draft.fonts.extra]);

  useEffect(() => {
    if (initialBrand) {
      setDraft({
        name: initialBrand.name,
        colors: { ...DEFAULT_COLORS, ...initialBrand.colors },
        colorsDark: initialBrand.colorsDark ? { ...DEFAULT_COLORS, ...initialBrand.colorsDark } : undefined,
        colorsLight: { ...DEFAULT_COLORS_LIGHT, ...(initialBrand.colorsLight ?? {}) },
        fonts: { ...initialBrand.fonts },
        fontsDark: initialBrand.fontsDark ? { ...initialBrand.fontsDark } : undefined,
        fontsLight: initialBrand.fontsLight ? { ...initialBrand.fontsLight } : undefined,
        logoPath: initialBrand.logoPath ?? null,
        logoPathLight: initialBrand.logoPathLight ?? null,
        logoPathDark: initialBrand.logoPathDark ?? null,
        logoPosition: initialBrand.logoPosition ?? "bottom-center",
        logoHeight: initialBrand.logoHeight ?? 72,
        logoPositionDark: initialBrand.logoPositionDark,
        logoHeightDark: initialBrand.logoHeightDark,
        logoPositionLight: initialBrand.logoPositionLight,
        logoHeightLight: initialBrand.logoHeightLight,
        watermarkMode: initialBrand.watermarkMode ?? "logo",
        watermarkText: initialBrand.watermarkText ?? "",
        watermarkTextColor: initialBrand.watermarkTextColor ?? "#ffffff",
        watermarkTextColorDark: initialBrand.watermarkTextColorDark,
        watermarkTextColorLight: initialBrand.watermarkTextColorLight,
        styleKeywords: [...initialBrand.styleKeywords],
      });
    }
  }, [initialBrand]);

  const activeColors: BrandColors =
    themeTab === "light" ? (draft.colorsLight ?? DEFAULT_COLORS_LIGHT)
    : themeTab === "dark"  ? (draft.colorsDark  ?? DEFAULT_COLORS)
    : draft.colors;

  const activeFonts: BrandFonts =
    themeTab === "light" ? (draft.fontsLight ?? draft.fonts)
    : themeTab === "dark"  ? (draft.fontsDark  ?? draft.fonts)
    : draft.fonts;

  const activeLogoPath =
    themeTab === "dark"  ? draft.logoPathLight
    : themeTab === "light" ? draft.logoPathDark
    : draft.logoPath;

  const activeLogoPosition: LogoPosition =
    themeTab === "light" ? (draft.logoPositionLight ?? draft.logoPosition)
    : themeTab === "dark"  ? (draft.logoPositionDark  ?? draft.logoPosition)
    : draft.logoPosition;

  const activeLogoHeight: number =
    themeTab === "light" ? (draft.logoHeightLight ?? draft.logoHeight)
    : themeTab === "dark"  ? (draft.logoHeightDark  ?? draft.logoHeight)
    : draft.logoHeight;

  const activeWatermarkTextColor: string =
    themeTab === "light" ? (draft.watermarkTextColorLight ?? draft.watermarkTextColor)
    : themeTab === "dark"  ? (draft.watermarkTextColorDark  ?? draft.watermarkTextColor)
    : draft.watermarkTextColor;

  const setWatermarkTextColor = (color: string) => {
    if (themeTab === "dark")        setDraft((d) => ({ ...d, watermarkTextColorDark:  color }));
    else if (themeTab === "light")  setDraft((d) => ({ ...d, watermarkTextColorLight: color }));
    else                            setDraft((d) => ({ ...d, watermarkTextColor: color }));
  };

  const hasFontOverride = themeTab === "dark" ? !!draft.fontsDark : themeTab === "light" ? !!draft.fontsLight : true;
  const hasLogoPositionOverride =
    themeTab === "dark"  ? draft.logoPositionDark  !== undefined
    : themeTab === "light" ? draft.logoPositionLight !== undefined
    : true;
  const hasLogoHeightOverride =
    themeTab === "dark"  ? draft.logoHeightDark  !== undefined
    : themeTab === "light" ? draft.logoHeightLight !== undefined
    : true;

  const setColor = (key: keyof BrandColors, value: string) => {
    if (themeTab === "light") {
      setDraft((d) => ({ ...d, colorsLight: { ...(d.colorsLight ?? DEFAULT_COLORS_LIGHT), [key]: value } }));
    } else if (themeTab === "dark") {
      setDraft((d) => ({ ...d, colorsDark: { ...(d.colorsDark ?? DEFAULT_COLORS), [key]: value } }));
    } else {
      setDraft((d) => ({ ...d, colors: { ...d.colors, [key]: value } }));
    }
  };

  const setFont = (key: keyof BrandFonts, value: string | boolean | undefined) => {
    if (themeTab === "light") {
      setDraft((d) => ({ ...d, fontsLight: { ...(d.fontsLight ?? d.fonts), [key]: value } }));
    } else if (themeTab === "dark") {
      setDraft((d) => ({ ...d, fontsDark: { ...(d.fontsDark ?? d.fonts), [key]: value } }));
    } else {
      setDraft((d) => ({ ...d, fonts: { ...d.fonts, [key]: value } }));
    }
  };

  const clearFontOverride = () => {
    if (themeTab === "dark")  setDraft((d) => ({ ...d, fontsDark:  undefined }));
    if (themeTab === "light") setDraft((d) => ({ ...d, fontsLight: undefined }));
  };

  const setLogoPath = (path: string | null) => {
    if (themeTab === "dark")        setDraft((d) => ({ ...d, logoPathLight: path }));
    else if (themeTab === "light")  setDraft((d) => ({ ...d, logoPathDark:  path }));
    else                            setDraft((d) => ({ ...d, logoPath: path }));
  };

  const setLogoPosition = (pos: LogoPosition) => {
    if (themeTab === "dark")        setDraft((d) => ({ ...d, logoPositionDark:  pos }));
    else if (themeTab === "light")  setDraft((d) => ({ ...d, logoPositionLight: pos }));
    else                            setDraft((d) => ({ ...d, logoPosition: pos }));
  };

  const setLogoHeight = (h: number) => {
    if (themeTab === "dark")        setDraft((d) => ({ ...d, logoHeightDark:  h }));
    else if (themeTab === "light")  setDraft((d) => ({ ...d, logoHeightLight: h }));
    else                            setDraft((d) => ({ ...d, logoHeight: h }));
  };

  const clearLogoOverride = () => {
    if (themeTab === "dark")        setDraft((d) => ({ ...d, logoPositionDark:  undefined, logoHeightDark:  undefined }));
    else if (themeTab === "light")  setDraft((d) => ({ ...d, logoPositionLight: undefined, logoHeightLight: undefined }));
  };

  const handleSave = useCallback(async () => {
    if (!draft.name.trim()) return;
    setSaving(true);
    try {
      const url = isEdit ? `/api/brands/${brandId}` : "/api/brands";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        const saved: Brand = await res.json();
        onComplete(saved);
      }
    } finally {
      setSaving(false);
    }
  }, [draft, isEdit, brandId, onComplete]);

  const previewBg = `radial-gradient(ellipse at 70% 30%, ${activeColors.accent}55 0%, transparent 60%), ${activeColors.background}`;

  const InheritedBadge = () => (
    <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-normal">
      {t("themeDefault")}
    </span>
  );

  const GROUP_ICONS = [Droplets, Type, Zap];
  const colorGroups = BRAND_COLOR_GROUPS.map((group, i) => ({
    icon: GROUP_ICONS[i],
    title: t(group.groupKey),
    hint: t(group.hintKey),
    fields: group.fields.map(f => ({ key: f.key, label: t(f.labelKey) })),
  }));

  const CONTENT_TABS: { id: ContentTab; label: string }[] = [
    { id: "colors", label: t("colors") },
    { id: "fonts",  label: t("fonts") },
    { id: "logo",   label: t("logoWatermark") },
    { id: "style",  label: t("stepStyle") },
  ];

  const THEME_TABS: { id: ThemeTab; Icon: React.ElementType; label: string }[] = [
    { id: "default", Icon: Sparkles, label: t("themeDefault") },
    { id: "dark",    Icon: Moon,     label: t("themeDark") },
    { id: "light",   Icon: Sun,      label: t("themeLight") },
  ];

  const hasThemeSelector = contentTab !== "style";

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 w-full">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
          <Palette className="h-5 w-5 text-accent" />
        </div>
        <div>
          <h1 className="text-xl font-bold">{isEdit ? t("editBrand") : t("setupBrand")}</h1>
          <p className="text-sm text-muted-foreground">{t("brandNameHelp")}</p>
        </div>
      </div>

      <div className="space-y-8">

        {/* ── Name ── */}
        <section>
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">{t("stepBrandName")}</h2>
          <Input
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder={t("brandNamePlaceholder")}
            className="text-base h-11 max-w-sm"
            autoFocus
          />
        </section>

        <div className="border-t border-border" />

        {/* ── Theme tabs — always on top, only for Colores / Fuentes / Logo ── */}
        {hasThemeSelector && (
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("theme")}</span>
            <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-lg">
              {THEME_TABS.map(({ id, Icon, label }) => (
                <button
                  key={id}
                  onClick={() => setThemeTab(id)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    themeTab === id
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Content tabs (primary nav — always visible) ── */}
        <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-lg self-start">
          {CONTENT_TABS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setContentTab(id)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                contentTab === id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* ── Main grid: controls + preview (only for non-style tabs) ── */}
        {contentTab !== "style" && (
        <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-6 md:gap-8 items-start">

          {/* Left: tab content */}
          <div className="space-y-7">

            {/* ── COLORES ── */}
            {contentTab === "colors" && colorGroups.map(({ icon: Icon, title, hint, fields }) => (
              <div key={title}>
                <div className="flex items-center gap-2 mb-3">
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</h3>
                  <span className="text-[11px] text-muted-foreground/60 hidden sm:inline">— {hint}</span>
                </div>
                <div className="space-y-2.5">
                  {fields.map(({ key, label }) => (
                    <ColorPicker
                      key={key}
                      label={label}
                      value={activeColors[key] ?? "#000000"}
                      onChange={(v) => setColor(key, v)}
                    />
                  ))}
                </div>
              </div>
            ))}

            {/* ── FUENTES ── */}
            {contentTab === "fonts" && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("fonts")}</h3>
                  {themeTab !== "default" && !hasFontOverride && <InheritedBadge />}
                  {themeTab !== "default" && hasFontOverride && (
                    <button
                      onClick={clearFontOverride}
                      className="text-[10px] text-muted-foreground hover:text-accent transition-colors cursor-pointer"
                    >
                      ↩ {t("themeDefault")}
                    </button>
                  )}
                </div>
                <div className="space-y-4">
                  <FontSelector label={t("headingFont")} value={activeFonts.heading} onChange={(v) => setFont("heading", v)} />
                  <div className="flex items-center gap-2 -mt-1 mb-2">
                    <select
                      value={activeFonts.headingWeight ?? ""}
                      onChange={(e) => setFont("headingWeight", e.target.value || undefined)}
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
                      onClick={() => setFont("headingItalic", !activeFonts.headingItalic)}
                      className={`h-7 w-7 rounded-md border text-xs font-bold italic transition-colors cursor-pointer ${
                        activeFonts.headingItalic
                          ? "bg-accent/15 border-accent text-accent"
                          : "border-border text-muted-foreground hover:border-foreground"
                      }`}
                      title="Italic"
                    >
                      I
                    </button>
                  </div>
                  <FontSelector label={t("bodyFont")}    value={activeFonts.body}    onChange={(v) => setFont("body",    v)} />
                  <div className="flex items-center gap-2 -mt-1 mb-2">
                    <select
                      value={activeFonts.bodyWeight ?? ""}
                      onChange={(e) => setFont("bodyWeight", e.target.value || undefined)}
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
                      onClick={() => setFont("bodyItalic", !activeFonts.bodyItalic)}
                      className={`h-7 w-7 rounded-md border text-xs font-bold italic transition-colors cursor-pointer ${
                        activeFonts.bodyItalic
                          ? "bg-accent/15 border-accent text-accent"
                          : "border-border text-muted-foreground hover:border-foreground"
                      }`}
                      title="Italic"
                    >
                      I
                    </button>
                  </div>
                  <FontSelector label={t("slideFontExtra")} value={activeFonts.extra ?? activeFonts.body} onChange={(v) => setFont("extra", v)} />
                  <div className="flex items-center gap-2 -mt-1 mb-2">
                    <select
                      value={activeFonts.extraWeight ?? ""}
                      onChange={(e) => setFont("extraWeight", e.target.value || undefined)}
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
                      onClick={() => setFont("extraItalic", !activeFonts.extraItalic)}
                      className={`h-7 w-7 rounded-md border text-xs font-bold italic transition-colors cursor-pointer ${
                        activeFonts.extraItalic
                          ? "bg-accent/15 border-accent text-accent"
                          : "border-border text-muted-foreground hover:border-foreground"
                      }`}
                      title="Italic"
                    >
                      I
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── LOGO ── */}
            {contentTab === "logo" && (
              <div>
                <div className="mb-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("logoWatermark")}</h3>
                  <p className="text-[11px] text-muted-foreground/70 mt-0.5">{t("logoWatermarkHint")}</p>
                </div>

                {/* Watermark mode switcher */}
                <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-lg mb-4 self-start w-fit">
                  {(["logo", "text", "none"] as WatermarkMode[]).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setDraft((d) => ({ ...d, watermarkMode: mode }))}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        draft.watermarkMode === mode
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {mode === "logo" ? t("watermarkModeLogo") : mode === "text" ? t("watermarkModeText") : t("watermarkModeNone")}
                    </button>
                  ))}
                </div>

                {/* Logo image upload — always visible */}
                <div className={`mb-4 ${draft.watermarkMode !== "logo" ? "opacity-40 pointer-events-none" : ""}`}>
                  <label className="text-xs text-muted-foreground block mb-1.5">{t("watermarkModeLogo")}</label>
                  {themeTab !== "default" && draft.watermarkMode === "logo" && (
                    <p className="text-[11px] text-muted-foreground mb-2">
                      {themeTab === "dark" ? t("logoDarkThemeLabel") : t("logoLightThemeLabel")}
                      {" — "}
                      {themeTab === "dark" ? t("logoDark") : t("logoLight")}
                    </p>
                  )}
                  <LogoUpload hideLabel value={activeLogoPath ?? null} onChange={setLogoPath} />
                </div>

                {/* Text watermark input + color — always visible */}
                <div className={`mb-4 ${draft.watermarkMode !== "text" ? "opacity-40 pointer-events-none" : ""}`}>
                  <label className="text-xs text-muted-foreground block mb-1.5">{t("watermarkModeText")}</label>
                  <div className="flex items-center gap-2 max-w-xs">
                    <Input
                      value={draft.watermarkText}
                      onChange={(e) => setDraft((d) => ({ ...d, watermarkText: e.target.value }))}
                      placeholder={t("watermarkTextPlaceholder")}
                      className="h-9 text-sm flex-1"
                    />
                    <div className="relative shrink-0">
                      <input
                        type="color"
                        value={activeWatermarkTextColor}
                        onChange={(e) => setWatermarkTextColor(e.target.value)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        aria-label="watermark text color"
                      />
                      <div className="h-9 w-9 rounded-lg border border-border shadow-sm cursor-pointer" style={{ backgroundColor: activeWatermarkTextColor }} />
                    </div>
                  </div>
                </div>

                <div className="flex items-end gap-4 mt-4">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <label className="text-xs text-muted-foreground">{t("position")}</label>
                      {themeTab !== "default" && !hasLogoPositionOverride && <InheritedBadge />}
                    </div>
                    <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-md">
                      {LOGO_POSITIONS.map(({ value, Icon }) => (
                        <button
                          key={value}
                          onClick={() => setLogoPosition(value)}
                          className={`flex items-center justify-center h-8 w-8 rounded transition-colors cursor-pointer ${
                            activeLogoPosition === value
                              ? "bg-background text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                          title={value}
                        >
                          <Icon className="h-4 w-4" />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <label className="text-xs text-muted-foreground">{t("logoHeight")}</label>
                      {themeTab !== "default" && !hasLogoHeightOverride && <InheritedBadge />}
                    </div>
                    <input
                      type="number" min={24} max={120}
                      value={activeLogoHeight}
                      onChange={(e) => setLogoHeight(Math.min(120, Math.max(24, Number(e.target.value))))}
                      className="w-20 h-9 rounded-md border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                  {themeTab !== "default" && (hasLogoPositionOverride || hasLogoHeightOverride) && (
                    <button
                      onClick={clearLogoOverride}
                      className="text-[10px] text-muted-foreground hover:text-accent transition-colors cursor-pointer pb-2"
                    >
                      ↩ {t("themeDefault")}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right: live preview (sticky on desktop, inline on mobile) — only shown for Colores/Fuentes/Logo */}
          <div className="static md:sticky md:top-4 space-y-3 max-w-72 md:max-w-none mx-auto md:mx-0 w-full">
            <div
              className="rounded-xl overflow-hidden shadow-lg flex flex-col justify-between w-full"
              style={{ aspectRatio: "4/5", background: previewBg }}
            >
              <div className="p-4 flex flex-col justify-center flex-1 gap-2">
                <div>
                  <p
                    className="text-[9px] font-semibold tracking-widest uppercase mb-1.5 opacity-60"
                    style={{ color: activeColors.body, fontFamily: activeFonts.body }}
                  >
                    // {draft.name || "Brand"}
                  </p>
                  <div className="w-5 h-px mb-3" style={{ backgroundColor: activeColors.accent }} />
                </div>
                <p
                  className="text-[17px] leading-tight"
                  style={{
                    color: activeColors.title ?? activeColors.body,
                    fontFamily: activeFonts.heading,
                    fontWeight: activeFonts.headingWeight ?? "900",
                    fontStyle: activeFonts.headingItalic ? "italic" : "normal",
                  }}
                >
                  {t("brandPreviewTagline")}
                </p>
                <p
                  className="text-[10px] leading-relaxed opacity-60 mt-1"
                  style={{
                    color: activeColors.body,
                    fontFamily: activeFonts.body,
                    fontWeight: activeFonts.bodyWeight ?? "normal",
                    fontStyle: activeFonts.bodyItalic ? "italic" : "normal",
                  }}
                >
                  {t("brandPreviewDesc")}
                </p>
                <div className="w-5 h-px mt-2" style={{ backgroundColor: activeColors.accent }} />
              </div>

              {activeLogoPath && (
                <div
                  className={`px-3 pb-3 flex ${
                    activeLogoPosition === "bottom-center" ? "justify-center"
                    : activeLogoPosition === "bottom-right" ? "justify-end"
                    : "justify-start"
                  }`}
                >
                  <img
                    src={activeLogoPath}
                    alt="logo"
                    style={{ height: Math.round(activeLogoHeight * 0.35), maxWidth: "65%", objectFit: "contain" }}
                  />
                </div>
              )}

              <div className="px-3 pb-2.5 flex flex-wrap gap-1">
                {(["background","body","title","accent","backgroundExtra","titleExtra","bodyExtra","backgroundExtraAlt","titleExtraAlt","bodyExtraAlt","accesoriesOrDecorations","glowOrShadows"] as (keyof BrandColors)[]).map((k) => (
                  activeColors[k] ? (
                    <div
                      key={k}
                      className="h-2 w-2 rounded-full border border-white/20"
                      style={{ backgroundColor: activeColors[k] }}
                      title={k}
                    />
                  ) : null
                ))}
              </div>
            </div>

            <div
              className="rounded-lg p-3 text-[10px] leading-snug border border-border"
              style={{ background: activeColors.backgroundExtra }}
            >
              <p className="mb-0.5" style={{ color: activeColors.titleExtra ?? activeColors.title, fontFamily: activeFonts.heading, fontWeight: activeFonts.headingWeight ?? "600", fontStyle: activeFonts.headingItalic ? "italic" : "normal" }}>
                slide-section-title
              </p>
              <p style={{ color: activeColors.bodyExtra ?? activeColors.body, fontFamily: activeFonts.extra ?? activeFonts.body, fontWeight: activeFonts.extraWeight ?? "normal", fontStyle: activeFonts.extraItalic ? "italic" : "normal" }}>
                slide-item-text
              </p>
            </div>
            <div
              className="rounded-lg p-3 text-[10px] leading-snug border border-border"
              style={{ background: activeColors.backgroundExtraAlt ?? activeColors.backgroundExtra }}
            >
              <p className="mb-0.5" style={{ color: activeColors.titleExtraAlt ?? activeColors.titleExtra, fontFamily: activeFonts.heading, fontWeight: activeFonts.headingWeight ?? "600", fontStyle: activeFonts.headingItalic ? "italic" : "normal" }}>
                slide-surface-alt
              </p>
              <p style={{ color: activeColors.bodyExtraAlt ?? activeColors.body, fontFamily: activeFonts.extra ?? activeFonts.body, fontWeight: activeFonts.extraWeight ?? "normal", fontStyle: activeFonts.extraItalic ? "italic" : "normal" }}>
                slide-item-alt-text
              </p>
            </div>
          </div>
        </div>
        )}

        {/* ── ESTILO tab ── */}
        {contentTab === "style" && (
          <section>
            <p className="text-xs text-muted-foreground mb-4">{t("brandStyleHelp")}</p>
            <div className="flex flex-wrap gap-2">
              {STYLE_OPTIONS.map((keyword) => (
                <button
                  key={keyword}
                  onClick={() => {
                    const keywords = draft.styleKeywords.includes(keyword)
                      ? draft.styleKeywords.filter((k) => k !== keyword)
                      : [...draft.styleKeywords, keyword];
                    setDraft({ ...draft, styleKeywords: keywords });
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border cursor-pointer ${
                    draft.styleKeywords.includes(keyword)
                      ? "bg-accent text-accent-foreground border-accent"
                      : "bg-transparent text-foreground border-border hover:border-muted-foreground"
                  }`}
                >
                  {t(STYLE_LABEL_KEYS[keyword])}
                </button>
              ))}
            </div>
          </section>
        )}

        <div className="border-t border-border" />

        {/* ── Save ── */}
        <div className="flex justify-end pb-4">
          <Button variant="accent" onClick={handleSave} disabled={saving || !draft.name.trim()}>
            {saving ? t("saving") : (
              <>
                <Check className="h-4 w-4" />
                {isEdit ? t("saveChanges") : t("completeSetup")}
              </>
            )}
          </Button>
        </div>

      </div>
    </div>
  );
}
