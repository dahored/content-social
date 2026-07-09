/**
 * Semantic role slots derived from `slide-*` classes.
 * Used by the slot-extractor to read template structure and by the slot-filler
 * to inject new content while preserving styles/layout.
 */

export type SlotRole =
  | "title"
  | "body"
  | "quote"
  | "list-item"
  | "section-title"
  | "section-body"
  | "cta";

export interface SlideSlot {
  /** Unique within a slide. Stable across extract/fill cycles for the same HTML. */
  id: string;
  role: SlotRole;
  /** Current text content of the slot (whitespace-collapsed). */
  text: string;
  /** True if the element itself (or any descendant) carries class="slide-accent". */
  hasAccent: boolean;
  /** Text content of each accent span, in document order. A slot can have more than one
   *  (non-contiguous highlights built via the block editor) — used to relocate each one to
   *  the same word position in generated Lorem Ipsum text. */
  accentTexts?: string[];
  /** Order in document. */
  order: number;
  /** id of the parent slot if this slot is nested inside a slide-section-* element. */
  parentSectionId?: string;
  /** Leading emoji character(s) + trailing space that act as a visual marker (e.g. "💔 "). Preserved across slot fills. */
  emojiPrefix?: string;
}

export interface SlotSchema {
  slots: SlideSlot[];
}

/** Map of slotId → new text content. */
export type SlotFills = Record<string, string>;
