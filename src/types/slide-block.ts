// Every block type here is backed by a concrete rule + template example in
// src/lib/chat-system-prompt.ts (the source of truth for what the AI itself generates).
// Anything without both a rule AND an example (slide-subtitle, slide-quote,
// slide-section-title/body, slide-surface-alt) was deliberately left out — those aren't
// real, functioning patterns in this app, they were my own unverified extrapolation.

/** Leaf blocks hold a single piece of text and map 1:1 to a semantic slide-* class. */
export type LeafBlockType = "title" | "body" | "cta" | "decoration";

export type TextAlign = "left" | "center" | "right";

export interface LeafBlock {
  id: string;
  type: LeafBlockType;
  text: string;
  /** Font size in px. Optional — falls back to the type's default (see defaultBlockFor). */
  fontSize?: number;
  /** Optional — falls back to "left" when unset. */
  textAlign?: TextAlign;
  /**
   * Indices (into `text.trim().split(/\s+/)`) of words wrapped in slide-accent.
   * Only meaningful for type "body". Contiguous indices merge into one span.
   */
  accentWords?: number[];
}

/** Container block: a bullet list (slide-extra > slide-list > slide-list-item). */
export interface ListBlock {
  id: string;
  type: "list";
  items: string[];
}

/**
 * Container block: labeled rows (slide-extra > slide-grid > slide-row > slide-col),
 * each row numbered via a slide-accent span — matches chat-system-prompt.ts's Template B.
 */
export interface GridBlock {
  id: string;
  type: "grid";
  rows: { label: string; text: string }[];
}

export type SlideBlock = LeafBlock | ListBlock | GridBlock;
export type SlideBlockType = SlideBlock["type"];

export const LEAF_BLOCK_TYPES: LeafBlockType[] = ["title", "body", "cta", "decoration"];

// chat-system-prompt.ts: "Every slide MUST have one slide-body" (singular) and slide-title
// is the one eyebrow label per slide — neither is a repeatable-per-card primitive. A second
// occurrence of either isn't a real, functioning pattern (see LEAF_BLOCK_TYPES note above).
export const SINGLE_INSTANCE_TYPES: SlideBlockType[] = ["title", "body"];
