---
name: code-review
description: Code review checklist for Next.js 16 + React 19 + TypeScript + Tailwind v4 — specific to this project's architecture, color cascade, theme system, and template pipeline
---

# Code Review Checklist

## Storage & data integrity
- [ ] All JSON writes go through `writeData()` in `src/lib/data.ts` — never raw `writeFile` for data files
- [ ] `readDataSafe()` used for reads that need a fallback, `readData()` only when missing file is an error
- [ ] Mutex locking is implicit in `writeData()` — no need to add extra locks
- [ ] Atomic writes: `.tmp` → `rename` pattern is already in `writeData()`; don't bypass it

## API routes (`src/app/api/`)
- [ ] Routes return `NextResponse.json()` — no raw `Response` unless streaming (SSE)
- [ ] Error responses include a `{ error: string }` body
- [ ] SSE routes (`/api/chat`) must set `Content-Type: text/event-stream` and handle client disconnect
- [ ] No direct filesystem access for user data — must go through `src/lib/*.ts` helpers

## Slide HTML contract
- [ ] Slides store BODY-level HTML only — no `<html>`, `<head>`, `<body>`, `<!DOCTYPE>`
- [ ] `wrapSlideHtml()` in `src/lib/slide-html.ts` is the ONLY function that wraps slides for preview or export — never duplicate this logic
- [ ] Slides reference images as `/uploads/{filename}` — never absolute paths in HTML
- [ ] No `<script>` tags in slide HTML (iframe sandbox blocks JS execution)
- [ ] Inline styles or `<style>` tags only — no external CSS links in slides
- [ ] Every text, CTA, decorative, and surface element has exactly one `slide-*` semantic class

## Color cascade (most common bug source)
- [ ] Color resolution uses `resolveColors()` from `src/lib/color-resolution.ts` — never inline cascade logic
- [ ] `StyleOverridePanel`, `computeSlideRendererProps()`, and `buildSystemPrompt()` all call the same `resolveColors()` — not their own cascade
- [ ] `carousel.generationPalette` is updated after every AI-generated slide (in the API handler, not the client)
- [ ] `carousel.brandingOverride.colors` is a patch for the **active theme only** — not a separate dark/light slot
- [ ] `primary` = slide background color, `background` = text color — these are NOT inverted by mistake
- [ ] `slide-secondary` elements are decorative only — no text element uses this class

## Theme system
- [ ] `StyleOverridePanel` tab is initialized from `carousel.brandingOverride.theme`, not from `slide.styleOverride.theme`
- [ ] Switching theme tab in the panel does NOT immediately change `carousel.brandingOverride.theme` — only "Apply theme" does
- [ ] `detectThemeFromHtml()` from `src/lib/theme-detection.ts` is used wherever theme detection is needed (not inlined)
- [ ] Logo resolution uses `logoForTheme()` helper — light logo on dark bg, dark logo on light bg

## Template pipeline
- [ ] When saving a template: `brandingOverride.theme` is preserved (from carousel or detected from first slide)
- [ ] When saving a template: `carousel.generationPalette` is saved as `template.sourcePalette`
- [ ] When applying a template: color substitution uses `template.sourcePalette` as `from` (not detected from HTML)
- [ ] When applying a template: font substitution replaces template brand fonts with new brand fonts
- [ ] After applying template: new carousel's `generationPalette` is set to the resolved palette of the new brand

## TypeScript
- [ ] New data shapes go in `src/types/` as exported interfaces
- [ ] No `any` — use `unknown` with type guards instead
- [ ] Discriminated unions for multi-kind types (e.g. `kind: 'post' | 'carousel'`)
- [ ] `generateId()` from `src/lib/utils.ts` for all new entity IDs

## Components
- [ ] Max ~300 lines per component file — split if larger
- [ ] `cn()` from `src/lib/utils.ts` for class merging — never raw string concatenation of class names
- [ ] Tailwind v4 — no `tailwind.config.js` classes; utility classes only
- [ ] iframes rendering slides must have `sandbox=""` attribute — no exceptions
- [ ] `effectiveBranding` must re-fetch when the active account changes (not only on mount)

## Chat / AI agent
- [ ] `buildSystemPrompt()` in `src/lib/chat-system-prompt.ts` uses `resolveColors()` to inject palette — never raw `brand.colors`
- [ ] Chat handler updates `carousel.generationPalette` after each slide write
- [ ] Claude subprocess gets `--allowedTools Bash WebFetch` only — don't add filesystem tools
- [ ] API port `3000` is hardcoded in system prompt curl examples — keep consistent

## Security
- [ ] Upload route (`/api/upload`) validates mime type (PNG/JPG/WebP only) and size (≤10MB) before writing
- [ ] No user-supplied strings interpolated into shell commands (Claude subprocess args)
- [ ] No path traversal: user-supplied filenames must be sanitized before writing to `public/uploads/`
