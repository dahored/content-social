import puppeteer, { type Browser } from "puppeteer";
import { readFile } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { wrapSlideHtml, extractFontFamilies, preprocessSlideHtml, type LogoConfig, type ColorSubstitution, type FontSubstitution } from "./slide-html";
import { getInlinedFontCSS } from "./fonts";
import type { Slide, AspectRatio } from "@/types/carousel";
import { DIMENSIONS } from "@/types/carousel";

// Singleton browser with lifecycle management
let browser: Browser | null = null;
let exportCount = 0;
const MAX_EXPORTS_BEFORE_RESTART = 50;

async function launchBrowser(): Promise<Browser> {
  return puppeteer.launch({
    headless: true,
    protocolTimeout: 300000,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-gpu",
      "--font-render-hinting=none",
      "--disable-dev-shm-usage",
    ],
  });
}

async function getBrowser(): Promise<Browser> {
  if (browser && exportCount >= MAX_EXPORTS_BEFORE_RESTART) {
    await browser.close().catch(() => {});
    browser = null;
    exportCount = 0;
  }
  if (!browser || !browser.isConnected()) {
    browser = await launchBrowser();
    exportCount = 0;
  }
  return browser;
}

/** Kill the current browser so the next getBrowser() call gets a fresh one. */
async function resetBrowser(): Promise<void> {
  const b = browser;
  browser = null;
  exportCount = 0;
  if (b) await b.close().catch(() => {});
}

/**
 * Inline all image references in slide HTML.
 * Replaces /uploads/xxx.png paths with data: URIs.
 */
async function inlineImages(html: string): Promise<string> {
  const uploadDir = path.resolve(process.cwd(), "public");
  const imgRegex = /(?:src=["']|url\(["']?)(\/uploads\/[^"'\s)]+)/g;
  const matches = [...html.matchAll(imgRegex)];

  let result = html;
  for (const match of matches) {
    const imgPath = match[1];
    try {
      const fullPath = path.join(uploadDir, imgPath);
      const buffer = await readFile(fullPath);
      const ext = path.extname(imgPath).toLowerCase();
      const mime =
        ext === ".png"
          ? "image/png"
          : ext === ".jpg" || ext === ".jpeg"
            ? "image/jpeg"
            : "image/webp";
      const base64 = buffer.toString("base64");
      result = result.replace(imgPath, `data:${mime};base64,${base64}`);
    } catch {
      // Keep original path — Puppeteer can fetch from localhost
    }
  }

  return result;
}

/**
 * Fetch external CDN stylesheets (Font Awesome, Bootstrap Icons, etc.) and replace
 * <link rel="stylesheet"> tags with inline <style> blocks containing the CSS text.
 * Font binary files (woff2, etc.) are kept as external URLs — Puppeteer fetches them
 * via network and document.fonts.ready waits for them before the screenshot.
 *
 * Only the CSS text is inlined (typically 50-150KB). Inlining font binaries as base64
 * produces 5-20MB HTML documents that cause Chromium to hang and timeout.
 */
const cssCache = new Map<string, string>();

// Raw Noto Color Emoji CSS (contains url() refs with unicode-range, ~50KB)
let notoEmojiRawCssCache: string | null = null;
async function fetchNotoEmojiRawCss(): Promise<string> {
  if (notoEmojiRawCssCache) return notoEmojiRawCssCache;
  try {
    const res = await fetch(
      "https://fonts.googleapis.com/css2?family=Noto+Color+Emoji&display=block",
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
        signal: AbortSignal.timeout(8000),
      }
    );
    if (res.ok) notoEmojiRawCssCache = await res.text();
  } catch { /* network unavailable */ }
  return notoEmojiRawCssCache ?? "";
}

// Per-subset woff2 binary cache — key = font URL
const notoSubsetCache = new Map<string, string>(); // url → base64 data URI

function isCodepointInUnicodeRange(cp: number, rangeStr: string): boolean {
  for (const part of rangeStr.split(",").map((s) => s.trim())) {
    if (!part.startsWith("U+")) continue;
    const r = part.slice(2);
    if (r.includes("-")) {
      const [s, e] = r.split("-").map((h) => parseInt(h, 16));
      if (cp >= s && cp <= e) return true;
    } else if (r.includes("?")) {
      const base = r.replace(/\?+$/, "");
      const wc = r.length - base.length;
      if (cp >= parseInt(base + "0".repeat(wc), 16) && cp <= parseInt(base + "F".repeat(wc), 16)) return true;
    } else {
      if (cp === parseInt(r, 16)) return true;
    }
  }
  return false;
}

function extractEmojiCodepoints(html: string): number[] {
  const text = html.replace(/<[^>]+>/g, " ");
  const cps = new Set<number>();
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (
      cp > 127 && (
        // Miscellaneous Symbols and Pictographs / Transport / Emoticons / Supplemental Symbols
        (cp >= 0x1F000 && cp <= 0x1FFFF) ||
        // Miscellaneous Symbols / Dingbats / Enclosed Alphanumerics
        (cp >= 0x2300 && cp <= 0x27BF)   ||
        // Enclosed Alphanumeric Supplement / Miscellaneous Symbols and Arrows
        (cp >= 0x2B00 && cp <= 0x2BFF)   ||
        // Mahjong / Domino tiles / Playing cards area
        (cp >= 0x1F000 && cp <= 0x1F02F) ||
        // Enclosed ideographic supplement
        (cp >= 0x1F200 && cp <= 0x1F2FF) ||
        // Latin Extended Additional (some emoji-like)
        (cp >= 0xE000  && cp <= 0xF8FF)
      )
    ) {
      cps.add(cp);
    }
  }
  return [...cps];
}

/**
 * Returns a self-contained CSS string with base64-inlined woff2 data for every
 * Noto Color Emoji subset that covers an emoji character present in the given HTML.
 * Subsets not needed are omitted, keeping the total size manageable.
 */
async function getNotoEmojiCssForSlide(html: string): Promise<string> {
  const emojiCps = extractEmojiCodepoints(html);
  if (emojiCps.length === 0) return "";

  const rawCss = await fetchNotoEmojiRawCss();
  if (!rawCss) return "";

  const fontFaceRegex = /@font-face\s*\{([^}]+)\}/g;
  const inlinedBlocks: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = fontFaceRegex.exec(rawCss)) !== null) {
    const block = match[0];
    const inner = match[1];

    const rangeMatch = inner.match(/unicode-range:\s*([^;]+);/);
    if (!rangeMatch) continue;

    const needed = emojiCps.some((cp) => isCodepointInUnicodeRange(cp, rangeMatch[1]));
    if (!needed) continue;

    const urlMatch = inner.match(/url\(["']?(https:\/\/fonts\.gstatic\.com\/[^)"']+)["']?\)/);
    if (!urlMatch) { inlinedBlocks.push(block); continue; }

    const fontUrl = urlMatch[1];
    let dataUri = notoSubsetCache.get(fontUrl);
    if (!dataUri) {
      try {
        const res = await fetch(fontUrl, { signal: AbortSignal.timeout(10000) });
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          dataUri = `data:font/woff2;base64,${buf.toString("base64")}`;
          notoSubsetCache.set(fontUrl, dataUri);
        }
      } catch { /* keep url() fallback */ }
    }

    inlinedBlocks.push(dataUri ? block.replace(fontUrl, dataUri) : block);
  }

  return inlinedBlocks.join("\n");
}

async function inlineExternalCss(html: string): Promise<string> {
  const linkRegex = /<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["'](https?:\/\/[^"']+)["'][^>]*\/?>/gi;
  const matches = [...html.matchAll(linkRegex)];
  let result = html;
  for (const match of matches) {
    const [fullTag, href] = match;
    try {
      let css = cssCache.get(href) ?? null;
      if (!css) {
        const res = await fetch(href, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) continue;
        css = await res.text();
        cssCache.set(href, css);
      }
      result = result.replace(fullTag, `<style>${css}</style>`);
    } catch {
      // Keep original <link> — Puppeteer will attempt to fetch it directly
    }
  }
  return result;
}

async function inlineImagePath(imgPath: string): Promise<string> {
  try {
    const uploadDir = path.resolve(process.cwd(), "public");
    const fullPath = path.join(uploadDir, imgPath);
    const buffer = await readFile(fullPath);
    const ext = path.extname(imgPath).toLowerCase();
    const mime =
      ext === ".png" ? "image/png" : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : "image/webp";
    return `data:${mime};base64,${buffer.toString("base64")}`;
  } catch {
    return imgPath;
  }
}

/**
 * Export a single slide to PNG buffer.
 */
async function exportSlideOnce(
  fullHtml: string,
  width: number,
  height: number,
): Promise<Buffer> {
  const br = await getBrowser();
  const page = await br.newPage();

  try {
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.setContent(fullHtml, { waitUntil: "load", timeout: 30000 });

    // Font fallback patch: ensure every text element has color-emoji and symbol fallbacks.
    // Order: Symbols 2 before Color Emoji so ornament codepoints (❝ U+275D) use the correct glyph.
    // Also add Apple Color Emoji for macOS where it's available as a system font.
    await page.evaluate(() => {
      const EMOJI_FALLBACKS = '"Noto Sans Symbols 2", "Apple Symbols", "Segoe UI Symbol", "Apple Color Emoji", "Noto Color Emoji", emoji';
      document.querySelectorAll<HTMLElement>("p, h1, h2, h3, h4, h5, h6, span, li, div, [style], [class]").forEach((el) => {
        const ff = window.getComputedStyle(el).fontFamily;
        if (!ff) return;
        // Only append fallbacks that aren't already present
        const missing = EMOJI_FALLBACKS.split(",")
          .map(f => f.trim())
          .filter(f => !ff.includes(f.replace(/"/g, "").trim()))
          .join(", ");
        if (missing) el.style.fontFamily = ff + ", " + missing;
      });
    }).catch(() => {});

    // Explicitly trigger loading of color-emoji font subsets for the characters in this slide.
    // document.fonts.load returns a promise that resolves when the font is ready to paint.
    await page.evaluate(async () => {
      const allText = document.body.innerText;
      const emojiChars = [...new Set([...allText].filter(c => {
        const cp = c.codePointAt(0) ?? 0;
        return (
          (cp >= 0x1F000 && cp <= 0x1FFFF) ||
          (cp >= 0x2300  && cp <= 0x27BF)  ||
          cp === 0x2B50  || cp === 0x2B55  ||
          (cp >= 0x231A  && cp <= 0x231B)  ||
          (cp >= 0x23E9  && cp <= 0x23F3)  ||
          (cp >= 0x23F8  && cp <= 0x23FA)
        );
      }))].join('');
      const sample = emojiChars || '😀';
      // Load all available color emoji fonts in parallel
      await Promise.allSettled([
        document.fonts.load(`16px "Apple Color Emoji"`, sample),
        document.fonts.load(`16px "Noto Color Emoji"`, sample),
        document.fonts.load(`16px "Segoe UI Emoji"`, sample),
      ]);
      await document.fonts.ready;
    }).catch(() => {});

    // Settle time for glyph painting
    await new Promise((r) => setTimeout(r, 600));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const screenshotBuffer = await (page.screenshot as any)({
      type: "png",
      clip: { x: 0, y: 0, width, height },
      timeout: 90000,
    });

    exportCount++;
    return screenshotBuffer as Buffer;
  } finally {
    await page.close().catch(() => {});
  }
}

export async function exportSlide(
  slide: Slide,
  aspectRatio: AspectRatio,
  logoConfig?: LogoConfig,
  colorSubstitution?: ColorSubstitution,
  fontSubstitution?: FontSubstitution,
  customBackground?: string,
  accentOverride?: string,
  effectivePalette?: Record<string, string>
): Promise<Buffer> {
  const { width, height } = DIMENSIONS[aspectRatio];

  // Apply style overrides first so font extraction uses the final font names
  const processedHtml = preprocessSlideHtml(slide.html, { colorSubstitution, fontSubstitution });

  // Get inlined font CSS (after substitution so new font names are included).
  // Always include Noto Sans Symbols 2 — covers Dingbats, special symbols, and other
  // Unicode ranges that generic fonts (serif, sans-serif) miss in headless Chromium.
  // Exclude 'Noto Color Emoji' from base64-inline — it's loaded separately via CSS url() refs.
  const fontFamilies = extractFontFamilies(processedHtml);
  if (!fontFamilies.includes("Noto Sans Symbols 2")) fontFamilies.push("Noto Sans Symbols 2");
  const familiesToInline = fontFamilies.filter((f) => f !== "Noto Color Emoji");
  const inlinedFontCss = await getInlinedFontCSS(familiesToInline);

  // Fetch and inline Noto Color Emoji subsets needed for emojis present in this slide.
  // Only the matching unicode-range woff2 files are downloaded and base64-inlined;
  // other subsets are dropped, keeping the HTML self-contained and Puppeteer network-free.
  const notoEmojiCss = await getNotoEmojiCssForSlide(processedHtml);

  // Inline images and external CDN stylesheets (icon fonts, etc.)
  const inlinedHtml = await inlineExternalCss(await inlineImages(processedHtml));
  const inlinedLogoConfig = logoConfig && logoConfig.path !== "none"
    ? { ...logoConfig, path: await inlineImagePath(logoConfig.path) }
    : logoConfig;

  // Build self-contained HTML. String substitution already applied via preprocessSlideHtml,
  // so skipStringReplacement=true to avoid double-substitution (fuzzy matcher would corrupt
  // already-remapped colors). effectivePalette drives CSS role injection independently.
  // fontSubstitution is passed so wrapSlideHtml can inject weight/italic CSS rules — the font
  // family string replacement inside wrapSlideHtml is idempotent (from-font already replaced).
  const fullHtml = wrapSlideHtml(inlinedHtml, aspectRatio, {
    inlineFontCss: inlinedFontCss + notoEmojiCss,
    logoConfig: inlinedLogoConfig,
    colorSubstitution,
    fontSubstitution,
    effectivePalette,
    skipStringReplacement: true,
    accentOverride,
  });

  try {
    const screenshotBuffer = await exportSlideOnce(fullHtml, width, height);
    return await sharp(screenshotBuffer).toColorspace("srgb").png().toBuffer();
  } catch (err) {
    // On any CDP/browser error, kill the browser and retry once with a fresh instance
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("timed out") || msg.includes("Protocol error") || msg.includes("Session closed") || msg.includes("Target closed")) {
      await resetBrowser();
      const screenshotBuffer = await exportSlideOnce(fullHtml, width, height);
      return await sharp(screenshotBuffer).toColorspace("srgb").png().toBuffer();
    }
    throw err;
  }
}

export type SlideExportOverrides = {
  colorSubstitution?: ColorSubstitution;
  fontSubstitution?: FontSubstitution;
  customBackground?: string;
  logoConfig?: LogoConfig;
  accentOverride?: string;
  effectivePalette?: Record<string, string>;
};

/**
 * Export all slides of a carousel to PNG buffers.
 * Processes up to 3 slides concurrently.
 * `getSlideOverrides` receives each slide and returns its color/font substitutions (optional).
 */
export async function exportAllSlides(
  slides: Slide[],
  aspectRatio: AspectRatio,
  logoConfig?: LogoConfig,
  getSlideOverrides?: (slide: Slide) => SlideExportOverrides | undefined,
  onProgress?: (current: number, total: number) => void
): Promise<{ name: string; buffer: Buffer }[]> {
  const results: { name: string; buffer: Buffer }[] = [];
  const CONCURRENCY = 2;

  for (let i = 0; i < slides.length; i += CONCURRENCY) {
    const batch = slides.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.all(
      batch.map(async (slide, batchIdx) => {
        const idx = i + batchIdx;
        const overrides = getSlideOverrides?.(slide);
        const buffer = await exportSlide(slide, aspectRatio, overrides?.logoConfig ?? logoConfig, overrides?.colorSubstitution, overrides?.fontSubstitution, overrides?.customBackground, overrides?.accentOverride, overrides?.effectivePalette);
        onProgress?.(idx + 1, slides.length);
        return { name: `slide-${idx + 1}.png`, buffer };
      })
    );
    results.push(...batchResults);
  }

  return results;
}
