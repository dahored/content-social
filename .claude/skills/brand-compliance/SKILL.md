---
name: brand-compliance
description: Brand identity enforcement for slide generation — how color, font, logo, and theme values cascade from Brand → Account override → Carousel override → Slide override
---

# Brand Compliance Guide

## Activation
Use this skill when: building or modifying the color/font/logo resolution pipeline, debugging theme mismatches, implementing `StyleOverridePanel`, or writing/updating `chat-system-prompt.ts`.

---

## Color Cascade (single source of truth)

The canonical resolution order is: **Brand defaults → Carousel override → Slide override**, with theme (default / dark / light) applied at each level.

```
resolveColors(base, carouselOverride, slideOverride, theme) → ColorSet
```

This function lives in `src/lib/color-resolution.ts` and is the **only** place where cascade logic lives. Do NOT inline cascade logic in components, prompts, or export pipelines.

### Theme resolution per level

| Theme | Brand source | Cascade rule |
|-------|-------------|-------------|
| `default` | `brand.colors` | Base palette |
| `dark` | `brand.colorsDark ?? brand.colors` | Falls back to default palette |
| `light` | `brand.colorsLight ?? brand.colors` | Falls back to default palette |

### Carousel override

`carousel.brandingOverride` can override **for the active theme only**:
```typescript
type CarouselBrandingOverride = {
  theme: "default" | "dark" | "light"
  colors?: Partial<ColorSet>   // patches the active theme's resolved palette
  fonts?: Partial<FontSet>
  logoHeight?: number
  logoPosition?: LogoPosition
}
```

Do NOT store separate `colors` + `colorsDark` + `colorsLight` on carousel — the active theme's override is a single `colors` patch on top of the resolved brand palette for that theme.

### Slide override

`slide.styleOverride` can further override per-slide:
```typescript
type SlideStyleOverride = {
  theme?: "default" | "dark" | "light"   // if set, overrides carousel theme for this slide
  colors?: Partial<ColorSet>
  fonts?: Partial<FontSet>
  logoPath?: string
  logoHeight?: number
  logoPosition?: LogoPosition
  customBackground?: string
}
```

---

## Color Roles (5 slots)

| Key | Meaning in UI | Used in HTML as |
|-----|--------------|----------------|
| `primary` | "Fondo del slide" | `background-color` on root div and main containers |
| `secondary` | "Accesorios / Decoración" | Fill/border on `.slide-secondary` elements only — never text |
| `accent` | "Acento / Énfasis" | Text/bg on `.slide-accent` elements |
| `background` | "Color de texto" | `color:` on all text elements (`.slide-title`, `.slide-body`, etc.) |
| `surface` | "Panel / Superficie" | `background-color` on `.slide-surface` elements |

**Critical invariant:** `primary` = background color, `background` = text color. The naming is intentionally inverted relative to CSS convention — `background` is the text foreground. Never swap these.

---

## Font Cascade

```
brand.fonts (heading + body)
  ← brand.fontsDark? / brand.fontsLight?  (per-theme brand default)
  ← carousel.brandingOverride.fonts?       (carousel-level override)
  ← slide.styleOverride.fonts?             (slide-level override)
```

Resolved by `resolveFonts(brand, carouselOverride, slideOverride, theme)` in `src/lib/color-resolution.ts`.

Font role → HTML class mapping:
- `heading` font → elements with `slide-title`, `slide-quote`, `slide-section-title`, `slide-cta`
- `body` font → elements with `slide-body`, `slide-list-item`, `slide-section-body`
- `subtitle` defaults to heading; use body for kicker lines

---

## Logo Resolution

```
logoForTheme(brand, theme) → string | "none"
```

| Theme | Logo variant | Rationale |
|-------|-------------|-----------|
| `default` | `brand.logoPath ?? "none"` | Generic |
| `dark` | `brand.logoPathLight ?? brand.logoPath ?? "none"` | Light logo on dark bg |
| `light` | `brand.logoPathDark ?? brand.logoPath ?? "none"` | Dark logo on light bg |

If a theme variant is missing and the generic `logoPath` is also missing, the logo overlay is skipped silently. The editor should show a warning in this case.

Logo is **never** included in slide HTML — `wrapSlideHtml()` injects it as an absolute-positioned overlay at the bottom safe zone.

---

## Generation Palette

When the AI generates slide HTML, the hex values written into the HTML come from the **active resolved palette at generation time**. This snapshot must be saved as `carousel.generationPalette` so color substitution always knows the correct `from` values, even if the brand palette is updated later.

```
carousel.generationPalette = resolveColors(brand, carouselOverride, null, activeTheme)
```

Save this **every time** slides are generated or regenerated via AI (in the chat API handler, after persisting the new slide HTML).

---

## Theme Panel in Editor

`StyleOverridePanel` shows tabs: Default | Dark | Light. The active tab must be initialized from `carousel.brandingOverride.theme`, not from the slide's `styleOverride.theme`. If the carousel has no override, default to `"default"`.

When the user switches tabs:
- DO NOT change `carousel.brandingOverride.theme` — the tab is a preview of what that theme WOULD look like.
- Only update `carousel.brandingOverride.theme` when the user clicks "Apply this theme".

---

## Decision Gates

**When should a component call `resolveColors()`?**
→ Any time it needs the effective palette to display colors or pass to `wrapSlideHtml()`. Never compute the cascade inline.

**When should `generationPalette` be updated?**
→ After every successful AI generation that creates or replaces slide HTML. Not when the user manually edits a slide.

**When should the logo be `"none"`?**
→ When neither the theme variant nor the generic `logoPath` is set on the brand. Show a warning in the editor so the user knows no logo will appear.

---

## References

- `src/lib/color-resolution.ts` — canonical cascade functions
- `src/lib/slide-renderer-props.ts` — `computeSlideRendererProps()` (uses color-resolution)
- `src/components/editor/StyleOverridePanel.tsx` — theme tab UI
- `src/lib/slide-html.ts` — `wrapSlideHtml()` consumes resolved colors
- `src/lib/chat-system-prompt.ts` — injects resolved palette into AI prompt
- `[[slide-design]]` — how color roles map to HTML classes
