import type { AspectRatio } from "@/types/carousel";
import { DIMENSIONS } from "@/types/carousel";
import type { SlideBlock, SlideBlockType } from "@/types/slide-block";

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Splits body text into the same word list the accent-word picker UI indexes into. */
export function wordsOf(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

/**
 * Wraps selected word groups in slide-accent spans. Contiguous selected indices merge
 * into a single span; non-contiguous groups each get their own span.
 */
function renderBodyInner(text: string, accentWords: number[] | undefined): string {
  const words = wordsOf(text);
  if (!words.length) return "";
  const accentSet = new Set(accentWords ?? []);
  const parts: string[] = [];
  let i = 0;
  while (i < words.length) {
    if (accentSet.has(i)) {
      const group: string[] = [];
      while (i < words.length && accentSet.has(i)) {
        group.push(esc(words[i]));
        i++;
      }
      parts.push(`<span class="slide-accent">${group.join(" ")}</span>`);
    } else {
      parts.push(esc(words[i]));
      i++;
    }
  }
  return parts.join(" ");
}

// Matches .claude/skills/slide-design's minimum font sizes (hook/hero 80px, body 32px) —
// used as both the initial value and the fallback for blocks saved before fontSize existed.
export const DEFAULT_FONT_SIZE: Partial<Record<SlideBlockType, number>> = {
  title: 24,
  body: 80,
};

function genId(): string {
  return `block_${Math.random().toString(36).slice(2, 10)}`;
}

/** Default content shown when a block is first added — matches the app's Lorem-ipsum placeholder convention. */
export function defaultBlockFor(type: SlideBlockType): SlideBlock {
  const id = genId();
  switch (type) {
    case "title": return { id, type, text: "EYEBROW LABEL", fontSize: DEFAULT_FONT_SIZE.title };
    case "body": return { id, type, text: "Frase principal de ejemplo.", fontSize: DEFAULT_FONT_SIZE.body };
    case "cta": return { id, type, text: "Más info →" };
    case "decoration": return { id, type, text: "" };
    case "list": return { id, type, items: ["Primer ítem", "Segundo ítem"] };
    case "grid": return { id, type, rows: [{ label: "01", text: "Primera fila" }, { label: "02", text: "Segunda fila" }] };
  }
}

// Every class/wrapper here is backed by a rule + template example in chat-system-prompt.ts
// (the AI's real, actively-enforced source of truth — not .claude/skills/slide-design's
// SKILL.md, which documents several patterns that don't actually exist in the live system).
function renderBlock(block: SlideBlock): string {
  switch (block.type) {
    // Eyebrow label — plain text only, no children (chat-system-prompt.ts:457).
    case "title":
      return `<p class="slide-title" style="font-size:${block.fontSize ?? DEFAULT_FONT_SIZE.title}px;font-weight:600;letter-spacing:0.15em;text-transform:uppercase;margin:0;text-align:${block.textAlign ?? "left"};">${esc(block.text)}</p>`;
    // Main phrase — every slide's core message (chat-system-prompt.ts:417-421).
    case "body":
      return `<p class="slide-body" style="font-size:${block.fontSize ?? DEFAULT_FONT_SIZE.body}px;font-weight:800;line-height:1.1;margin:0;text-align:${block.textAlign ?? "left"};">${renderBodyInner(block.text, block.accentWords)}</p>`;
    case "decoration":
      return `<div class="slide-accesory" aria-hidden="true" style="position:absolute;top:8%;left:10%;width:56px;height:4px;border-radius:2px;z-index:0;background:currentColor;"></div>`;
    // slide-extra (container, no background) > slide-cta — chat-system-prompt.ts:427-428, 482.
    case "cta":
      return `<div class="slide-extra"><div class="slide-cta" style="display:inline-block;padding:16px 32px;border-radius:999px;font-size:28px;font-weight:600;">${esc(block.text)}</div></div>`;
    // slide-extra > slide-list > slide-list-item — chat-system-prompt.ts:430, 527-531.
    case "list":
      return `<div class="slide-extra"><div class="slide-list" style="display:flex;flex-direction:column;gap:16px;">${block.items
        .map((item) => `<div class="slide-list-item" style="font-size:32px;line-height:1.5;padding:16px 24px;border-radius:12px;">${esc(item)}</div>`)
        .join("")}</div></div>`;
    // slide-extra > slide-grid > slide-row > (slide-accent number + slide-col text) —
    // chat-system-prompt.ts:429, 499-512 (Template B). The prompt's own template uses
    // slide-accent OUTSIDE slide-body here despite its own "only inside slide-body" rule
    // elsewhere — matching the template (what the AI actually outputs), not the rule.
    case "grid":
      return `<div class="slide-extra"><div class="slide-grid" style="display:flex;flex-direction:column;gap:16px;">${block.rows
        .map(
          (row) =>
            `<div class="slide-row" style="display:grid;grid-template-columns:auto 1fr;align-items:center;gap:16px;padding:16px 24px;border-radius:12px;"><span class="slide-accent" style="font-size:32px;font-weight:700;">${esc(
              row.label
            )}</span><span class="slide-col" style="font-size:28px;line-height:1.4;">${esc(row.text)}</span></div>`
        )
        .join("")}</div></div>`;
  }
}

/**
 * Serializes an ordered block stack into body-level slide HTML — the same contract
 * `wrapSlideHtml()` expects. Decoration blocks are absolutely positioned and rendered
 * first (z-index:0); everything else flows in a centered vertical stack respecting the
 * 10%/10%/18% safe-zone rule (logo strip clearance) from chat-system-prompt.ts.
 */
export function blocksToSlideHtml(blocks: SlideBlock[], aspectRatio: AspectRatio): string {
  const { width, height } = DIMENSIONS[aspectRatio];
  const decorations = blocks.filter((b) => b.type === "decoration");
  const content = blocks.filter((b) => b.type !== "decoration");

  // The placeholder hex below is never actually shown — wrapSlideHtml()'s color-substitution
  // pipeline detects a root-div background hex and rewrites it to the active brand/theme color.
  // Without ANY hex here, detectSlideRootBackground() finds nothing to replace and the whole
  // brand-color pass silently no-ops, leaving the slide with no background at all.
  return `<div style="position:relative;width:${width}px;height:${height}px;overflow:hidden;background-color:#1a1a2e;">
${decorations.map(renderBlock).join("\n")}
<div style="position:relative;z-index:1;display:flex;flex-direction:column;justify-content:center;gap:28px;height:100%;box-sizing:border-box;padding:10% 10% 18% 10%;">
${content.map(renderBlock).join("\n")}
</div>
</div>`;
}

function parseFontSize(style: string): number | undefined {
  const m = style.match(/font-size:\s*(\d+)px/);
  return m ? Number(m[1]) : undefined;
}

function parseTextAlign(style: string): "left" | "center" | "right" | undefined {
  const m = style.match(/text-align:\s*(left|center|right)/);
  return m ? (m[1] as "left" | "center" | "right") : undefined;
}

/** Recovers a body block's text + accentWords from its rendered <p class="slide-body"> markup. */
function parseBodyElement(p: Element): { text: string; accentWords: number[] } {
  const words: string[] = [];
  const accentSet = new Set<number>();
  p.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      wordsOf(node.textContent ?? "").forEach((w) => words.push(w));
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      const isAccent = el.classList.contains("slide-accent");
      wordsOf(el.textContent ?? "").forEach((w) => {
        if (isAccent) accentSet.add(words.length);
        words.push(w);
      });
    }
  });
  return { text: words.join(" "), accentWords: Array.from(accentSet).sort((a, b) => a - b) };
}

/**
 * Reverse of blocksToSlideHtml() — reconstructs an editable block stack from previously
 * generated slide HTML, so re-opening a template draft in the block editor shows its
 * existing content instead of an empty canvas. Best-effort: only recognizes the exact
 * shapes blocksToSlideHtml() itself produces (title/body/cta/list/grid/decoration);
 * anything else (e.g. AI-authored HTML from the Chat IA tab) is silently skipped rather
 * than guessed at, since that content doesn't map 1:1 onto a block.
 */
export function slideHtmlToBlocks(html: string): SlideBlock[] {
  if (typeof window === "undefined" || !html.trim()) return [];
  const doc = new DOMParser().parseFromString(html, "text/html");
  const blocks: SlideBlock[] = [];

  doc.querySelectorAll("p.slide-title, p.slide-body, div.slide-extra, div.slide-accesory").forEach((el) => {
    const style = el.getAttribute("style") ?? "";
    if (el.matches("p.slide-title")) {
      blocks.push({
        id: genId(),
        type: "title",
        text: el.textContent ?? "",
        fontSize: parseFontSize(style),
        textAlign: parseTextAlign(style),
      });
      return;
    }
    if (el.matches("p.slide-body")) {
      const { text, accentWords } = parseBodyElement(el);
      blocks.push({
        id: genId(),
        type: "body",
        text,
        fontSize: parseFontSize(style),
        textAlign: parseTextAlign(style),
        accentWords: accentWords.length ? accentWords : undefined,
      });
      return;
    }
    if (el.matches("div.slide-accesory")) {
      blocks.push({ id: genId(), type: "decoration", text: "" });
      return;
    }
    // div.slide-extra — container: inspect its single meaningful child to know the sub-type.
    const cta = el.querySelector(":scope > .slide-cta");
    if (cta) {
      blocks.push({ id: genId(), type: "cta", text: cta.textContent ?? "" });
      return;
    }
    const list = el.querySelector(":scope > .slide-list");
    if (list) {
      const items = Array.from(list.querySelectorAll(":scope > .slide-list-item")).map((li) => li.textContent ?? "");
      blocks.push({ id: genId(), type: "list", items });
      return;
    }
    const grid = el.querySelector(":scope > .slide-grid");
    if (grid) {
      const rows = Array.from(grid.querySelectorAll(":scope > .slide-row")).map((row) => ({
        label: row.querySelector(".slide-accent")?.textContent ?? "",
        text: row.querySelector(".slide-col")?.textContent ?? "",
      }));
      blocks.push({ id: genId(), type: "grid", rows });
      return;
    }
  });

  return blocks;
}
