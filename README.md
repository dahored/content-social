# Content Studio

### Local-first AI studio for social media content — multi-brand, multi-account, multi-network.

**Chat with Claude. Generate posts and carousels. Publish to Telegram or export pixel-perfect PNGs.**

> All your content, brands, and data stay on your machine. No subscriptions. No SaaS lock-in.

---

## What is Content Studio?

Content Studio is a self-hosted design studio that lets you manage all your social media brands and accounts in one place — and use AI to generate beautiful, on-brand carousels and posts in seconds.

You describe what you want in plain language. Claude understands your brand identity, the target network, the format, and the dimensions — and builds the slides for you. You review, tweak, and publish.

---

## Features

### Multi-brand workspace
Organize your work the way agencies and creators actually think: **Brands → Accounts → Content**. Add as many brands as you need, each with its own identity (colors, fonts, logo, style keywords). Each brand can have multiple accounts across different networks.

### AI-powered generation
Chat naturally with Claude: *"Make me a 6-slide carousel about morning routines for LinkedIn, dark theme"*. The AI knows your brand colors, fonts, logo placement, target network dimensions, and content format. It generates every slide and offers to write your caption and hashtags too.

### Carousels + single posts
Create multi-slide carousels (2–10 slides) or single-image posts. Both formats support all major aspect ratios and networks.

### Brand identity enforcement
Define your brand once. Every generated slide automatically uses your exact hex colors, Google Fonts, logo position, and style keywords — even across light, dark, and default themes. Override per-carousel when needed.

### Template system
Save any carousel as a reusable template. Lock the slot structure so the AI only replaces content, never breaks the layout.

### Style presets
Save visual design rules as named presets and reapply them across carousels with one click.

### Multi-network catalog
Instagram, Facebook, LinkedIn, TikTok, X (Twitter), Pinterest — included out of the box with correct dimensions per format and aspect ratio. Add any custom network from the UI.

### Pixel-perfect export
Exports PNGs at exact network dimensions via headless Chromium (Puppeteer). What you see in the preview is exactly what you export.

### Publish to Telegram
Configure a bot once, then send posts and carousels directly to any Telegram chat, channel, or group — with caption and hashtags included.

### Local-first
Your brands, accounts, content, and uploads are stored as plain JSON files on your machine. No cloud dependency, no account required, no data leaves your computer.

---

## How it works

**1. Set up your brand**
Add a brand with name, logo, colors, fonts, and style description. Connect accounts to specific networks.

**2. Chat to create**
Open a carousel or post and describe what you want. Claude generates all slides using your brand identity and the correct dimensions for the selected network.

**3. Export or publish**
Download a ZIP of PNGs, or send directly to Telegram. One click.

---

## Quickstart

> First run takes ~2 minutes — Puppeteer downloads Chromium once.

**With Claude Code (recommended):**
```bash
git clone https://github.com/dahored/content-studio.git
cd content-studio
claude        # opens Claude Code
/start        # installs deps, seeds demo data, starts server, opens browser
```

**Without Claude Code:**
```bash
npm run setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Requirements
- Node.js 20+
- [Claude Code](https://docs.anthropic.com/en/docs/claude-code) authenticated (required for AI chat; export and editor work without it)

---

## Slash commands

| Command | What it does |
|---|---|
| `/start [port]` | Install + seed + run + open browser |
| `/stop [port]` | Kill dev server |
| `/reset` | Clear `/data/` and `/public/uploads/`, re-seed defaults |
| `/doctor` | Environment diagnostics |
| `/seed-demo` | Create a demo brand + accounts with sample content |

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (Turbopack) + React 19 |
| Language | TypeScript 5 |
| Styles | Tailwind CSS v4 |
| AI agent | Claude CLI subprocess + SSE streaming |
| Image export | Puppeteer + Sharp |
| Storage | JSON files + async-mutex (atomic writes) |
| UI primitives | Radix UI, lucide-react, @dnd-kit |
| Publishing | Telegram Bot API |

---

## Architecture

Content Studio follows a three-level hierarchy:

```
Brand
  └── Account (network-specific profile)
        └── Posts / Carousels / Templates
```

Slides are stored as **body-level HTML** — no canvas, no proprietary DSL. The `wrapSlideHtml()` function is the single shared contract between the browser preview and the Puppeteer export, guaranteeing what-you-see-is-what-you-export fidelity.

For the full data model, API routes, and contribution guide see [`CLAUDE.md`](./CLAUDE.md).

---

## License

[MIT](./LICENSE) — use it however you want.

---

*Built on the shoulders of [Open Carrusel](https://github.com/Hainrixz/open-carrusel) by [tododeia](https://www.tododeia.com) — the original concept of using Claude CLI + HTML slides + Puppeteer export. Extended into a full multi-brand studio.*
