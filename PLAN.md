# Plan de Refactor — Open Carrusel Studio

> **Cómo usar este documento**: Cada fase requiere aprobación explícita antes de ejecutarse.
> Marca `[x]` cuando un ítem esté listo para aprobar. El orden de fases es importante — cada una depende de la anterior.

---

## Fase 0 — Skills del proyecto (prerequisito)

Instalar y adaptar los skills de Claude Code para este proyecto usando el patrón de `gentle-ai` (estructura: trigger → reglas → gates → output contract).

- [x] **0.1** Crear skill `slide-design` — reglas estrictas para generar HTML de slides (clases semánticas obligatorias, inline styles, output contract JSON)
- [x] **0.2** Crear skill `brand-compliance` — reglas para que la IA respete paleta, fuentes y logo del brand activo
- [x] **0.3** Crear skill `carousel-workflow` — flujo completo de generación de carrusel (slots, orden, transiciones)
- [x] **0.4** Crear skill `post-workflow` — flujo para imagen única (copy, CTA, fondo, logo)
- [x] **0.5** Actualizar skill `code-review` con las convenciones de este proyecto (colores, themes, wrapSlideHtml)

---

## Fase 1 — Sistema de colores y temas (crítico)

El problema raíz: la cascada de colores está implementada en 3 lugares distintos con lógica ligeramente diferente. Esto causa que al guardar plantillas, cambiar de cuenta, o exportar, los colores no coincidan con el preview.

### 1.1 — Centralizar color resolution

- [x] Crear `src/lib/color-resolution.ts` con UNA función canónica:
  ```
  resolveColors(base, carouselOverride, slideOverride, theme) → ColorSet
  ```
  Eliminadas duplicaciones en:
  - `src/lib/slide-renderer-props.ts` (mergeSlideColors) → ahora importa de color-resolution
  - `src/lib/chat-system-prompt.ts` (cascada inline incorrecta) → **bug corregido**
  - `src/app/carousel/[id]/page.tsx` (generationPaletteRef cascade inline) → usa resolveColors()

- [x] Crear `src/lib/theme-detection.ts` con función canónica:
  ```
  detectThemeFromHtml(html) → "default" | "dark" | "light"
  ```
  Eliminadas duplicaciones en `slide-renderer-props.ts` y `templates.ts`

### 1.2 — Redefinir claves de color por tema

Los temas `default`, `dark`, `light` deben tener keys claras y consistentes. El problema actual: `carousel.brandingOverride.colors` se usa tanto para "default" como para "dark".

- [ ] Redefinir `CarouselBrandingOverride` en `src/types/carousel.ts`:
  ```typescript
  type CarouselBrandingOverride = {
    theme: "default" | "dark" | "light"
    colors?: Partial<ColorSet>       // override para el tema activo (no para los 3 a la vez)
    fonts?: Partial<FontSet>
  }
  ```
- [x] Actualizar todos los consumidores para usar la nueva estructura (slide-renderer-props, chat-system-prompt, carousel editor)
- [x] `computeSlideRendererProps()` usa `resolveColors()` vía las funciones de color-resolution.ts

### 1.3 — Sincronización de branding al cambiar cuenta

- [x] Corregir el editor: reemplazado `useEffect` de branding con `useBranding` hook (ya escucha `account-changed` events)
- [x] `StyleOverridePanel` ya recibe `initialSlideTheme` con fallback al tema del carousel (`activeSlideData?.styleOverride?.theme ?? activeTheme`)

---

## Fase 2 — Guardado de plantillas (bug confirmado)

Al guardar un template, se pierden los colores porque:
1. `buildBrandingOverride()` ignora slide-level overrides si el carousel no tiene uno
2. El `generationPalette` no se guarda cuando la IA genera slides, así que al aplicar el template a otro brand, la sustitución de colores falla

- [ ] **2.1** Corregir `src/lib/templates.ts` → `buildBrandingOverride()`:
  - Si el carousel no tiene `brandingOverride`, mirar el `styleOverride` del primer slide
  - Preservar los overrides de slide al guardar el template

- [ ] **2.2** Guardar `generationPalette` en el carousel cada vez que la IA genera o edita un slide:
  - En el handler del API de chat, después de actualizar el slide HTML, persistir la paleta activa en `carousel.generationPalette`
  - Esto asegura que la sustitución de colores sepa desde qué paleta partir

- [ ] **2.3** Verificar round-trip completo:
  - Crear carousel con brand A → guardar como template → aplicar a brand B → colores de B deben aparecer en preview y export

---

## Fase 3 — Prompts de generación (IA)

El prompt actual es un monolito de 520 líneas que:
- No refleja overrides a nivel de slide individual
- No actualiza los hex cuando la paleta del brand cambia entre sesiones
- Mezcla contexto de marca, red, formato y diseño en un solo bloque

### 3.1 — Modularizar `chat-system-prompt.ts`

- [ ] Extraer en archivos separados:
  - `src/lib/prompts/brand-context.ts` — identidad visual (colores, fuentes, logo, keywords)
  - `src/lib/prompts/network-context.ts` — reglas de la red activa (dimensiones, formato, hints)
  - `src/lib/prompts/design-rules.ts` — reglas técnicas de HTML (clases semánticas, inline styles, sin scripts)
  - `src/lib/prompts/slide-context.ts` — estado actual de los slides, slots detectados, overrides activos
- [ ] `chat-system-prompt.ts` pasa a ser el orquestador que compone los 4 bloques

### 3.2 — Aplicar Output Contract al prompt

Siguiendo el patrón de gentle-ai: el prompt debe exigir un output contract estricto de la IA:

- [ ] Para generación de slide: la IA devuelve `{ html: string, warnings: string[] }`
- [ ] Para edición de texto: la IA devuelve `{ fills: SlotFill[], warnings: string[] }`
- [ ] El API handler valida el JSON antes de guardarlo — si no cumple el contrato, devuelve error claro al usuario

### 3.3 — Inyectar hex correctos siempre

- [ ] El prompt debe tomar los colores de `resolveColors()` (fase 1.1) para el tema activo — no de la paleta cruda del brand
- [ ] Añadir sección explícita en el prompt: "Los hex que debes usar AHORA son estos — ignora cualquier hex que hayas usado en mensajes anteriores"

---

## Fase 4 — Generación de carousel y post (calidad)

### 4.1 — Slot extraction robustez

- [ ] Revisar y testear `src/lib/slot-extractor.ts` con casos edge de HTML nesting
- [ ] Añadir validación: solo un role primario por elemento (warning si hay `class="slide-title slide-body"`)
- [ ] `fillSlots()` debe preservar elementos con `slide-accent` dentro de slots

### 4.2 — Rendering preview vs export

- [ ] Auditar que `wrapSlideHtml()` produce EXACTAMENTE el mismo output para preview e iframe
- [ ] Verificar logo sizing: el cálculo `bottomPx = height * 0.18` no debe cambiar entre preview y Puppeteer
- [ ] Añadir test manual: exportar el slide A y comparar con su preview capturado

### 4.3 — Fuzzy color substitution

- [ ] Revisar umbral de 30 unidades RGB en `applyColorSubstitution()` — puede causar sustituciones falsas en paletas oscuras similares
- [ ] Añadir logging en development cuando una sustitución es ignorada (accent ambiguo, etc.)

---

## Fase 5 — Fuentes y logos (limpieza)

### 5.1 — Fuentes

- [ ] Centralizar carga de Google Fonts en un helper único que sea llamado desde:
  - `wrapSlideHtml()` para el documento completo del slide
  - El editor, al cambiar la fuente en `StyleOverridePanel`
- [ ] Asegurar que si un slide usa una fuente no estándar (escrita en el HTML por la IA), se incluye en el `<head>` del export

### 5.2 — Logos

- [ ] Documentar la convención de logos por tema en CLAUDE.md:
  - `logoPath` → tema default
  - `logoPathDark` → se muestra sobre fondos oscuros (light logo)  
  - `logoPathLight` → se muestra sobre fondos claros (dark logo)
- [ ] Crear helper `resolveLogoForTheme(brand, theme)` usado en todos los puntos de rendering
- [ ] Corregir fallback: si no hay logo para el tema, mostrar un aviso en el editor (no silencioso)

---

## Fase 6 — Deuda técnica y limpieza

- [ ] **6.1** Eliminar código muerto: importaciones no usadas, variables `_`, tipos duplicados
- [ ] **6.2** Reducir `src/app/carousel/[id]/page.tsx` — si supera 300 líneas, extraer hooks y subcomponentes
- [ ] **6.3** Asegurar que todos los `fs.writeFile` directos pasan por `src/lib/data.ts`
- [ ] **6.4** Revisar que ningún componente supera 300 líneas (convención del proyecto)
- [ ] **6.5** Añadir tipos explícitos donde hay `any` implícito en rutas API críticas

---

## Notas de la investigación

### gentle-ai (Gentleman-Programming)
El repo es una herramienta de orquestación de agentes escrita en Go — **no es directamente aplicable** a este stack (Next.js). Lo que sí vale la pena adaptar:
- **Estructura de skills**: trigger → reglas duras → decision gates → output contract (Fase 0)
- **Output contract pattern**: exigir JSON estructurado de la IA en vez de texto libre (Fase 3.2)
- **Registry pattern**: catálogo registrable para redes y destinos (para versión futura)

### Prioridad de ejecución
```
0 (Skills) → 1 (Colores) → 2 (Templates) → 3 (Prompts) → 4 (Rendering) → 5 (Fonts/Logos) → 6 (Deuda)
```
Las fases 1 y 2 son las que resuelven los bugs visibles actuales. Las demás mejoran la estabilidad y mantenibilidad.

---

*Última actualización: 2026-05-27*
