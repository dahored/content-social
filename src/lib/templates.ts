import { readDataSafe, writeData } from "./data";
import { generateId, now } from "./utils";
import { extractSlots, fillSlots } from "./slot-extractor";
import { detectSlideRootBackground } from "./slide-html";
import { hexBrightness } from "./theme-detection";
import type { SlotRole } from "@/types/slot";
import type { Template, TemplatesData } from "@/types/template";
import type { Carousel, CarouselBrandingOverride } from "@/types/carousel";

const FILE = "templates.json";

async function load(): Promise<TemplatesData> {
  return readDataSafe<TemplatesData>(FILE, { templates: [] });
}

async function save(data: TemplatesData): Promise<void> {
  await writeData(FILE, data);
}

export async function listTemplates(filter?: { accountId?: string }): Promise<Template[]> {
  const data = await load();
  if (!filter?.accountId) return data.templates;
  return data.templates.filter((t) => !t.accountId || t.accountId === filter.accountId);
}

export async function getTemplate(id: string): Promise<Template | null> {
  const data = await load();
  return data.templates.find((t) => t.id === id) ?? null;
}

/** Derive a minimal brandingOverride with theme from the carousel, or detect from HTML. */
function buildBrandingOverride(carousel: Carousel): { brandingOverride?: CarouselBrandingOverride } {
  if (carousel.brandingOverride) return { brandingOverride: carousel.brandingOverride };
  // If the first slide has an explicit theme override, trust it — the HTML background
  // reflects the original authoring palette, not the current intended theme.
  const firstSlideTheme = carousel.slides[0]?.styleOverride?.theme;
  if (firstSlideTheme) return { brandingOverride: { theme: firstSlideTheme } };
  const firstHtml = carousel.slides[0]?.html;
  const bg = firstHtml ? detectSlideRootBackground(firstHtml) : null;
  const theme: "light" | "default" = bg && hexBrightness(bg) > 128 ? "light" : "default";
  return { brandingOverride: { theme } };
}

export async function saveAsTemplate(
  carousel: Carousel,
  name?: string,
  description?: string,
  createdByAccountId?: string
): Promise<Template> {
  const data = await load();
  const cleanName = stripFromTemplateSuffix(name || carousel.name);
  const template: Template = {
    id: generateId(),
    name: cleanName,
    description: description || `Template from ${cleanName}`,
    aspectRatio: carousel.aspectRatio,
    kind: carousel.kind ?? (carousel.slides.length === 1 ? "post" : "carousel"),
    slides: carousel.slides.map(({ id, html, order, notes, styleOverride }) => ({
      id,
      html: anonymizeSlideHtml(html),
      order,
      notes,
      ...(styleOverride ? { styleOverride } : {}),
    })),
    tags: carousel.tags,
    // Templates built from an accountless draft (e.g. the Template Generator) are
    // intentionally global — every account should see them, not just an accident
    // of an unset accountId.
    scope: carousel.accountId ? "account" : "global",
    accountId: carousel.accountId,
    ...(carousel.accountId ? {} : { sourceCarouselId: carousel.id }),
    ...(createdByAccountId ? { createdByAccountId } : {}),
    ...(buildBrandingOverride(carousel)),
    createdAt: now(),
    updatedAt: now(),
  };
  data.templates.push(template);
  await save(data);
  return template;
}

/** Strip the "(from template)" suffix added at template-use time. */
function stripFromTemplateSuffix(name: string): string {
  return name.replace(/\s*\(from template\)\s*$/i, "").trim() || name;
}

// Full Lorem Ipsum corpus — long enough to generate any slot length
const LOREM_WORDS = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim est laborum".split(" ");

// Minimum word counts per role so the layout never looks too empty
const ROLE_MIN_WORDS: Record<SlotRole, number> = {
  "title":         3,
  "body":          8,
  "quote":         5,
  "list-item":     2,
  "section-title": 2,
  "section-body":  6,
  "cta":           2,
};

function wordsOf(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

/** Finds the first contiguous, case-insensitive match of `needle` inside `haystack` at or after `searchFrom`. */
function findWordRange(haystack: string[], needle: string[], searchFrom: number): [number, number] | null {
  for (let start = searchFrom; start <= haystack.length - needle.length; start++) {
    let matches = true;
    for (let j = 0; j < needle.length; j++) {
      if (haystack[start + j].toLowerCase() !== needle[j].toLowerCase()) { matches = false; break; }
    }
    if (matches) return [start, start + needle.length];
  }
  return null;
}

/** Capitalizes the first real letter, skipping a leading {{accent}} marker if present. */
function capitalizeFirst(s: string): string {
  const marker = "{{accent}}";
  if (s.startsWith(marker)) {
    const rest = s.slice(marker.length);
    return marker + rest.charAt(0).toUpperCase() + rest.slice(1);
  }
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Generate Lorem Ipsum text with the SAME WORD COUNT as the original slot text —
 * a 1:1 word swap, not a length approximation. Each of the original's accent spans
 * (a slot can carry more than one — non-contiguous highlights built via the block
 * editor) is relocated to the SAME WORD INDICES in the Lorem text, wrapped in
 * {{accent}} markers, so the template preview stays structurally faithful. Falls
 * back to ROLE_MIN_WORDS only when the original slot text is empty (e.g. an
 * unfilled CTA), so the preview isn't blank.
 */
function loremForSlot(slot: { role: SlotRole; text: string; hasAccent: boolean; accentTexts?: string[] }): string {
  const originalWords = wordsOf(slot.text);
  const wordCount = originalWords.length || (ROLE_MIN_WORDS[slot.role] ?? 2);

  const words: string[] = [];
  for (let i = 0; i < wordCount; i++) {
    words.push(LOREM_WORDS[i % LOREM_WORDS.length]);
  }

  if (!slot.hasAccent || !slot.accentTexts?.length || words.length < 3) {
    return capitalizeFirst(words.join(" "));
  }

  // Locate each accent's word range in the ORIGINAL text, in document order — ranges
  // can't overlap, so each search starts right after the previous one ended.
  const ranges: Array<[number, number]> = [];
  let searchFrom = 0;
  for (const accentText of slot.accentTexts) {
    const accentWords = wordsOf(accentText);
    if (!accentWords.length) continue;
    const range = findWordRange(originalWords, accentWords, searchFrom);
    if (!range) continue;
    ranges.push(range);
    searchFrom = range[1];
  }

  if (ranges.length === 0) {
    return capitalizeFirst(words.join(" "));
  }

  // Word counts match 1:1, so the same index ranges apply directly to the Lorem words.
  const parts: string[] = [];
  let rangeIdx = 0;
  let i = 0;
  while (i < words.length) {
    if (rangeIdx < ranges.length && i === ranges[rangeIdx][0]) {
      const [start, end] = ranges[rangeIdx];
      parts.push(`{{accent}}${words.slice(start, end).join(" ")}{{/accent}}`);
      i = end;
      rangeIdx++;
    } else {
      parts.push(words[i]);
      i++;
    }
  }
  return capitalizeFirst(parts.join(" "));
}

/**
 * Replace each slot's text with Lorem Ipsum of similar length.
 * Preserves all visual styles, colors, fonts, layout, and accent spans —
 * only the topic-specific text changes. This makes templates look like
 * realistic structural previews rather than labeled placeholders.
 */
const NUMERIC_SLOT_RE = /^\d{1,3}\.?$/;

function anonymizeSlideHtml(html: string): string {
  const { slots } = extractSlots(html);
  if (slots.length === 0) return html;
  const fills: Record<string, string> = {};
  for (const slot of slots) {
    if (NUMERIC_SLOT_RE.test(slot.text.trim())) continue;
    fills[slot.id] = loremForSlot(slot);
  }
  return fillSlots(html, fills);
}

/**
 * Replace the slides/aspectRatio/kind/tags of an existing template with the carousel's
 * current state. Keeps id, name, scope, accountId, createdAt unchanged.
 */
export async function updateTemplateFromCarousel(
  templateId: string,
  carousel: Carousel
): Promise<Template | null> {
  const data = await load();
  const idx = data.templates.findIndex((t) => t.id === templateId);
  if (idx === -1) return null;
  const existing = data.templates[idx];
  data.templates[idx] = {
    ...existing,
    aspectRatio: carousel.aspectRatio,
    kind: carousel.kind ?? (carousel.slides.length === 1 ? "post" : "carousel"),
    slides: carousel.slides.map(({ id, html, order, notes, styleOverride }) => ({
      id, html: anonymizeSlideHtml(html), order, notes,
      ...(styleOverride ? { styleOverride } : {}),
    })),
    tags: carousel.tags,
    ...buildBrandingOverride(carousel),
    updatedAt: now(),
  };
  await save(data);
  return data.templates[idx];
}

export async function deleteTemplate(id: string): Promise<boolean> {
  const data = await load();
  const idx = data.templates.findIndex((t) => t.id === id);
  if (idx === -1) return false;
  data.templates.splice(idx, 1);
  await save(data);
  return true;
}
