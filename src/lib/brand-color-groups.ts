import type { TranslationKey } from "@/lib/i18n/en";
import type { BrandColors } from "@/types/brand";

export type ColorGroupDef = {
  groupKey: TranslationKey;
  hintKey: TranslationKey;
  fields: Array<{ key: keyof BrandColors; labelKey: TranslationKey }>;
};

/**
 * Single source of truth for brand color group order and labels.
 * Used in both BrandWizard (edit brand) and StyleOverridePanel (edit post/slide).
 */
export const BRAND_COLOR_GROUPS: ColorGroupDef[] = [
  {
    groupKey: "colorGroupBackgrounds",
    hintKey: "colorGroupBackgroundsHint",
    fields: [
      { key: "background",  labelKey: "slideColorPrimary" },
      { key: "title",       labelKey: "slideColorHeading" },
      { key: "body",        labelKey: "slideColorBackground" },
      { key: "accent",      labelKey: "slideColorAccent" },
    ],
  },
  {
    groupKey: "colorGroupTexts",
    hintKey: "colorGroupTextsHint",
    fields: [
      { key: "backgroundExtra",    labelKey: "slideColorSurface" },
      { key: "titleExtra",         labelKey: "slideColorTitleExtra" },
      { key: "bodyExtra",          labelKey: "slideColorItemText" },
      { key: "backgroundExtraAlt", labelKey: "slideColorSurfaceAlt" },
      { key: "titleExtraAlt",      labelKey: "slideColorTitleExtraAlt" },
      { key: "bodyExtraAlt",       labelKey: "slideColorItemAltText" },
    ],
  },
  {
    groupKey: "colorGroupAccents",
    hintKey: "colorGroupAccentsHint",
    fields: [
      { key: "accesoriesOrDecorations", labelKey: "slideColorSecondary" },
      { key: "glowOrShadows",           labelKey: "slideColorGlow" },
    ],
  },
];
