---
name: slide-design
description: Rules for generating, reviewing, and debugging slide HTML in Open Carrusel Studio — semantic classes, color roles, multi-network dimensions, output contract
---

# Slide Design Guide

## Activation
Use this skill when: generating slide HTML, reviewing AI-generated slides, debugging preview/export mismatches, or implementing changes to `wrapSlideHtml()`.

---

## Hard Rules

1. Slides store **body-level HTML only** — no `<!DOCTYPE>`, `<html>`, `<head>`, `<body>` tags. `wrapSlideHtml()` in `src/lib/slide-html.ts` adds the full document structure. This contract is shared between iframe preview and Puppeteer export — breaking it breaks both.
2. Inline styles or `<style>` tags only — no `<link rel="stylesheet">`.
3. No `<script>` tags — iframe sandbox blocks all JS.
4. No viewport units (`100vw`, `100vh`) — use pixel values.
5. Images use `/uploads/{filename}` paths only — never absolute filesystem paths.
6. Every text, CTA, decorative, and surface element MUST carry exactly ONE `slide-*` semantic class (see table below).
7. Never add a logo `<img>` to slide HTML — the system overlays it automatically.

---

## Semantic Role Classes (MANDATORY on every element)

| Class | Use for | Inherits color role |
|-------|---------|-------------------|
| `slide-title` | Main heading, hook, hero display text | `background` (text) |
| `slide-subtitle` | Secondary heading, kicker, eyebrow label | `background` (text) |
| `slide-body` | Paragraph, description, supporting prose | `background` (text) |
| `slide-quote` | Pull quote, standalone cited phrase, slogan | `background` (text) |
| `slide-list-item` | Each bullet or numbered item | `background` (text) |
| `slide-section-title` | Title inside a card/panel/sub-block | `background` (text) |
| `slide-section-body` | Body text inside a card/panel/sub-block | `background` (text) |
| `slide-cta` | CTA text — button label, "Swipe →", urgency line | `background` (text) |
| `slide-secondary` | **ALL decorative elements**: shapes, dots, glows, borders, geometric overlays, SVGs | `secondary` (fill/border) |
| `slide-surface` | Card, panel, info-box backgrounds — any distinct sub-area with its own bg | `surface` (background) |
| `slide-accent` | Add IN ADDITION to a base class when using the accent color | `accent` |

**Rules:**
- ONE base role per element — no exceptions.
- `slide-secondary` is for decorations ONLY — never text.
- `slide-accent` is always additive: `class="slide-title slide-accent"`.
- `slide-section-*` only when content sits inside a visually distinct card (border, padding, bg). Otherwise use top-level role.

---

## Color Role Mapping

The color cascade (brand → carousel override → slide override) resolves to 5 slots:

| Role key | Used for in HTML |
|----------|-----------------|
| `primary` | Root div background-color, main layout backgrounds |
| `secondary` | Decorative shapes, dots, borders, glows — `.slide-secondary` elements |
| `accent` | CTAs, highlights — `.slide-accent` elements |
| `background` | ALL text `color:` properties — `.slide-title`, `.slide-body`, etc. |
| `surface` | Card/panel backgrounds — `.slide-surface` elements |

**Critical — never invert primary/background:** `primary` = background, `background` = text color. Inverting them makes white text on white or dark text on dark.

---

## Network Dimensions (cheat sheet)

Full catalog lives in `data/networks.json`. Common values:

| Network | Ratio | Width | Height |
|---------|-------|-------|--------|
| Instagram square | 1:1 | 1080 | 1080 |
| Instagram portrait | 4:5 | 1080 | 1350 |
| Instagram story | 9:16 | 1080 | 1920 |
| Facebook feed | 1.91:1 | 1200 | 628 |
| Facebook square | 1:1 | 1080 | 1080 |
| LinkedIn feed | 1.91:1 | 1200 | 628 |
| LinkedIn square | 1:1 | 1080 | 1080 |
| TikTok cover | 9:16 | 1080 | 1920 |
| X (Twitter) feed | 16:9 | 1600 | 900 |
| Pinterest pin | 2:3 | 1000 | 1500 |

The root div **must match the active ratio dimensions exactly**: `width:{W}px; height:{H}px; overflow:hidden`.

---

## Safe Zone & Logo Clearance

- Padding on root div: `10%` sides, `10%` top, `18%+ bottom` (logo strip is at 18% from bottom).
- Logo zone (bottom ~18% of height) must be **empty** — no text, no separators, no `<hr>`, no 1-3px full-width lines.
- Empty space via padding only — never a visual divider in the logo zone.

---

## Decorative Elements Rules

- ALL decorative elements must have `class="slide-secondary"` — this is how the theme system remaps them.
- Never create large solid rectangles as decoration — they block content. Use: small dots, thin lines, small circles, SVG shapes, dot grids.
- Decorative absolute-positioned elements must come FIRST in DOM (before content divs) and get `z-index:0`. Content elements get `position:relative; z-index:1`.
- Decorative symbols (quotation marks, stars, arrows): use inline SVG or CSS — never Unicode characters (render as boxes in Puppeteer).

---

## Typography Rules

- Max 2 font families per carousel.
- `slide-title`, `slide-quote`, `slide-section-title`, `slide-cta` → heading font.
- `slide-body`, `slide-list-item`, `slide-section-body` → body font.
- `slide-subtitle` → heading font by default; body font for kicker lines under hero text.
- Line height: `1.2` for headings, `1.5` for body.
- Minimum font sizes (system enforces these): hook/hero 80px, section headings 52px, body 32px, labels 24px.
- Always add `'Noto Color Emoji'` to font-family when using emoji characters.

---

## Paired / Two-Column Layouts

When a slide has multiple paired items (label + description, rule + consequence, etc.), ALL pairs MUST use a single `display:grid` container — never individual flexbox rows per pair.

```html
<!-- ✅ CORRECT -->
<div style="display:grid; grid-template-columns: 1fr 2fr; gap: 24px 16px; align-items:start;">
  <div class="slide-section-title slide-accent">Label 1</div>
  <div class="slide-body">Description 1</div>
  <div class="slide-section-title slide-accent">Label 2</div>
  <div class="slide-body">Description 2</div>
</div>

<!-- ❌ WRONG — widths vary row to row -->
<div style="display:flex;gap:12px;"><div>Label 1</div><div>Description 1</div></div>
<div style="display:flex;gap:12px;"><div>Label 2 longer</div><div>Description 2</div></div>
```

---

## Output Contract (for AI generation)

When the AI generates or updates slide HTML, it must return structured output so the API handler can validate before saving:

```json
{
  "html": "<style>...</style><div class=\"slide\">...</div>",
  "warnings": ["font 'Montserrat' not in brand fonts", "slide has no slide-cta"]
}
```

`warnings` is an array — empty `[]` is valid. The handler logs warnings but does not block saving.

---

## Debugging Preview vs Export Mismatches

1. **Fonts differ**: Check `extractFontFamilies()` in `src/lib/slide-html.ts` — it must detect the font name exactly. Font family string in HTML must match Google Fonts name exactly (e.g. `'Playfair Display'`, not `'playfair-display'`).
2. **Colors differ**: Puppeteer export uses the same `wrapSlideHtml()` call as preview. If colors differ, the `colorSubstitution` object passed to the two calls is different — check `computeSlideRendererProps()` in `src/lib/slide-renderer-props.ts`.
3. **Logo size differs**: Logo is sized at runtime with `height * 0.18` — preview and export should call `wrapSlideHtml()` with the same `logoConfig`. Verify both paths pass `logoConfig` consistently.
4. **Emoji render as boxes in export**: Add `'Noto Color Emoji'` to the font-family in the HTML — `injectNotoEmojiFont()` in `slide-html.ts` does this automatically for all existing `font-family` declarations, but newly added elements must also include it inline.

---

## Carousel Narrative Arc (8 slides)

1. **Hook** — provocative question, bold stat, or contrarian claim (≤8 words, huge text)
2. **Problem** — establish the problem or context
3. **Agitate** — deepen the problem
4. **Value 1** — first key insight
5. **Value 2** — second key insight
6. **Value 3** — third key insight
7. **Summary** — transformation or key takeaway
8. **CTA** — "Follow for more" / "Save this" / "Share with someone who needs this"
