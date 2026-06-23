---
name: carousel-workflow
description: Workflow for implementing carousel generation, editing, slot operations, and template saving in Open Carrusel Studio
---

# Carousel Workflow Guide

## Activation
Use this skill when: implementing carousel creation/editing flows, working on the chat API handler for carousels, fixing template save/apply bugs, or implementing slot-based content replacement.

---

## Carousel Data Flow

```
User message → /api/chat (SSE)
  → buildSystemPrompt(brand, carousel, network, ...)
  → Claude CLI subprocess
  → Claude calls curl to /api/carousels/{id}/slides (POST or PUT)
  → API handler saves slide HTML
  → API handler MUST: update carousel.generationPalette
  → SSE stream ends → editor re-fetches carousel
```

After any AI generation that writes slide HTML, the API handler **must** persist `generationPalette`:

```typescript
// In the slide create/update handler:
const resolved = resolveColors(brand.colors, carousel.brandingOverride?.colors, null, carousel.brandingOverride?.theme ?? "default");
await updateCarousel(carouselId, { generationPalette: resolved });
```

---

## Slot Schema

Slots are semantic elements in slide HTML identified by `slide-*` role classes. The slot extractor (`src/lib/slot-extractor.ts`) detects them for two purposes:

1. **Chat context** — The system prompt shows the AI what text is in each slot, so it knows what to update without fetching HTML.
2. **Template anonymization** — When saving as template, slots are replaced with Lorem Ipsum of similar length.

### Slot roles (in priority order for extraction)
`slide-title` > `slide-subtitle` > `slide-section-title` > `slide-quote` > `slide-cta` > `slide-body` > `slide-section-body` > `slide-list-item`

### Rules for slot operations

- `fillSlots(html, fills)` replaces text content of slots while preserving ALL styles, classes, and structure.
- `slide-accent` fragments inside a slot are preserved — the accent span stays, only its text changes.
- A slot is identified by its role, not its position — if two `slide-body` elements exist, they are separate slots ordered by DOM appearance.
- Do NOT use `innerHTML` replacement that could wipe child elements — use cheerio's text manipulation to target text nodes only.

---

## Template Save Contract

When saving a carousel as a template (`src/lib/templates.ts`):

### What MUST be preserved in the template
1. `brandingOverride.theme` — the template is inherently tied to a theme (dark, light, default).
2. Per-slide `styleOverride.theme` — if individual slides have their own theme, preserve it.
3. Slide structure (slot schema) — role classes, count, order.
4. `generationPalette` — stored as `template.sourcePalette`. Used as the `from` palette when applying the template to a new brand, so color substitution works correctly.

### What is anonymized
- All slot text is replaced with Lorem Ipsum of similar character length.
- Image `src` attributes are replaced with placeholder paths.
- `carousel.generationPalette` is preserved (NOT anonymized) — it's needed for color substitution.

### Detecting the theme when `brandingOverride` is absent
```typescript
function detectTemplateTheme(carousel: Carousel): "default" | "dark" | "light" {
  // 1. Prefer explicit carousel-level override
  if (carousel.brandingOverride?.theme) return carousel.brandingOverride.theme;
  // 2. Check first slide's styleOverride
  const firstSlideTheme = carousel.slides[0]?.styleOverride?.theme;
  if (firstSlideTheme) return firstSlideTheme;
  // 3. Heuristic: check root background brightness
  const bg = detectSlideRootBackground(carousel.slides[0]?.html ?? "");
  if (bg) return hexBrightness(bg) > 128 ? "light" : "default";
  return "default";
}
```

---

## Applying a Template to a New Carousel

When the user clicks a template to create a new carousel:

1. Copy all slide HTML from template.
2. Determine `from` palette: use `template.sourcePalette` (the generation palette saved when template was created). Fall back to detecting from HTML background.
3. Determine `to` palette: `resolveColors(newBrand.colors, null, null, template.theme)`.
4. Apply color substitution: `applyColorSubstitution(slideHtml, { from, to })` for each slide.
5. Apply font substitution: `applyFontSubstitution(slideHtml, { heading: { from: template.heading, to: newBrand.fonts.heading }, body: { from: template.body, to: newBrand.fonts.body } })`.
6. Set `carousel.brandingOverride.theme = template.theme`.
7. Set `carousel.generationPalette = to` (the resolved palette for the new brand).

---

## Template Locked Mode

When `carousel.templateLocked = true`:
- The AI is instructed to preserve the slot schema (roles, count, order).
- Freely allowed: text, colors, fonts, layout details, decorative elements.
- Forbidden: add/remove/reorder `slide-*` role-classed elements, change role classes, add new content blocks.
- The lock icon in the toolbar toggles `carousel.templateLocked`.

---

## Carousel Slide Ordering

`PUT /api/carousels/{id}/slides` with body `{ slideIds: string[] }` reorders slides.
- The `order` field on each slide must be updated to match the new array index.
- Validate that all IDs in the request belong to this carousel before saving.

---

## Regenerate / Variation Contract

When the user asks to regenerate or create a variation:
1. The AI reads the current slide HTML first (`GET /api/carousels/{id}`).
2. Preserves the exact structural layout: slot roles, count, positions.
3. Refreshes decorative elements, colors within brand palette, text if asked.
4. PUTs the updated HTML — does NOT create a new slide.
5. After regeneration, the API handler updates `carousel.generationPalette`.

If a slide uses individual flexbox rows per pair (multiple `display:flex` rows, one per label+description), upgrade to a single `display:grid` container silently — this is a technical improvement, not a structural change.

---

## Decision Gates

**Should I update `generationPalette` after every slide edit?**
→ Only when the edit is AI-generated (via the chat handler). User manual edits (e.g., direct HTML via the editor) do NOT update `generationPalette` — the palette didn't change.

**Should a slide override its theme independent of the carousel?**
→ Yes, but only when the user explicitly sets it via the Style Panel. The AI should not set slide-level theme overrides in the HTML — it should follow the carousel-level theme.

**Is a template `sourcePalette` ever null?**
→ Yes, for templates created before this feature was added. In that case, fall back to `detectHtmlBase()` heuristic from the first slide's HTML.

---

## References

- `src/lib/templates.ts` — template save/apply pipeline
- `src/lib/slot-extractor.ts` — slot detection and fill
- `src/lib/carousels.ts` — Carousel CRUD
- `src/lib/color-resolution.ts` — canonical `resolveColors()`
- `src/lib/slide-html.ts` — `wrapSlideHtml()`, `applyColorSubstitution()`
- `src/lib/chat-system-prompt.ts` — prompt builder (uses slot context)
- `[[slide-design]]` — HTML rules for individual slides
- `[[brand-compliance]]` — color/font/logo cascade
