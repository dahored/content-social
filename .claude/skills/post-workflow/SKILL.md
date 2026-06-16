---
name: post-workflow
description: Workflow for single-image post generation, editing, and export in Open Carrusel Studio — one slide, thumb-stop design, caption generation
---

# Post Workflow Guide

## Activation
Use this skill when: implementing single-image post creation/editing, working on the post-specific chat flow, or auditing differences between post and carousel in the editor.

---

## Post vs Carousel

A post is a carousel with `kind: "post"` and exactly ONE slide. The data structure is the same (`Carousel` type); the difference is behavioral:

| | Post | Carousel |
|--|------|---------|
| Slides | Always 1 | 1–10 |
| Filmstrip | Hidden | Visible |
| Narrative arc | N/A | 8-slide arc |
| Chat mode | Single complete image | Sequential slide-by-slide |
| Caption | Yes | Yes |

---

## Post Generation Flow

### When the user gives a topic/idea
1. Create ONE slide immediately — don't ask for permission.
2. The slide must be visually complete: hook message, supporting detail or visual, brand identity.
3. After creating, offer to generate caption + hashtags.
4. Offer 2 alternatives: different layout OR different color scheme.

### Design rules (stricter than carousel)
- The hook must be visible in under 0.5 seconds — massive typography, high contrast.
- All key info in the center 80% of the slide (no important content near edges).
- ONE dominant visual message — never crowd a post with multiple unrelated ideas.
- High contrast is essential (thumb-stop effect).
- No "Slide 1 of N" or navigation hints — this is a standalone image.

### API calls
```bash
# Create the post slide
curl -s -X POST http://localhost:3000/api/carousels/{POST_ID}/slides \
  -H "Content-Type: application/json" \
  -d '{"html": "YOUR_HTML", "notes": "short description"}'

# Update if slide already exists
curl -s -X PUT http://localhost:3000/api/carousels/{POST_ID}/slides/{SLIDE_ID} \
  -H "Content-Type: application/json" \
  -d '{"html": "UPDATED_HTML"}'

# Save caption + hashtags
curl -s -X PUT http://localhost:3000/api/carousels/{POST_ID}/caption \
  -H "Content-Type: application/json" \
  -d '{"caption": "Your caption...", "hashtags": ["tag1", "tag2"]}'
```

---

## Post Design Patterns

### Quote post
```
[Eyebrow / category label — small, uppercase]
[MAIN QUOTE — massive, 2-3 lines max]
[Attribution or supporting line — smaller]
[Brand logo — injected automatically]
```

### Tip / How-to post (single insight)
```
[Hook headline — the insight in 5-8 words]
[3-4 bullets with the why/how]
[CTA line — "Save this" or "Try it today"]
```

### Stat / data post
```
[The number — huge, centered]
[Context line — what the stat means]
[Source or CTA]
```

### Announcement / product post
```
[Product/feature image or visual — top half]
[Headline — bold, 1 line]
[Subtitle — 1-2 lines of value prop]
[CTA button or urgency line]
```

---

## Regeneration Rule for Posts

When the user asks to regenerate or try a variation:
1. Read the current slide HTML first.
2. Keep the SAME structural layout pattern (same slot roles, same visual hierarchy).
3. Vary: decorative elements, visual weight, text freshness if topic allows.
4. Do NOT switch between post patterns (e.g., don't turn a quote post into a tip post) unless the user explicitly asks.

---

## Caption Generation

After creating the post slide, proactively offer:
1. **Caption** (150-300 chars): opening hook, value summary, CTA.
2. **Hashtags** (20-30): mix of:
   - High-reach (500K+): 5-8 tags
   - Medium (50K-500K): 8-12 tags
   - Niche (<50K): 5-8 tags
3. Save via `PUT /api/carousels/{id}/caption`.

---

## Export

A post exports as a single PNG via `POST /api/carousels/{id}/export`. The same `wrapSlideHtml()` contract applies — preview and export must be identical.

---

## Decision Gates

**When should I create a new slide vs update the existing one?**
→ If the post already has a slide (check `carousel.slides.length > 0`), always PUT to update it — never create a second slide for a post.

**Should a post ever have more than 1 slide?**
→ No. If the user asks for multiple variations, create them as separate posts, or offer the carousel format instead.

**When should I offer a carousel instead of a post?**
→ When the user's content has 3+ distinct points that each deserve their own visual — proactively suggest: "This has enough depth for a carousel — want me to expand it into 5-6 slides instead?"

---

## References

- `src/lib/carousels.ts` — post/carousel CRUD (`kind: "post"` flag)
- `src/lib/chat-system-prompt.ts` — `isPost` branch in `buildSystemPrompt()`
- `src/lib/export-slides.ts` — single-image export
- `[[slide-design]]` — HTML rules and semantic classes
- `[[brand-compliance]]` — color/font/logo cascade
- `[[carousel-workflow]]` — shared data flow (generationPalette, template logic)
