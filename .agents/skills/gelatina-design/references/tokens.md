# gelatina: Tokens

All values come from `design-model.yaml`. Edit the model first, then this file.

## 0. PRIMITIVES

Raw scales. Semantic tokens reference them; components never use primitives directly.

### Color Ramps

**Neutral** (warm brown darkness: every step carries red-yellow undertone, never cool gray)

| Step | Hex | Use |
|------|-----|-----|
| 0 | `#fbf7f1` | Light surface1 (paper page) |
| 50 | `#f4ede4` | Dark text1, light background |
| 100 | `#ebe2d6` | Light surface2 |
| 150 | `#e1d6c7` | Light surface3 |
| 200 | `#d6c8b6` | Light border |
| 300 | `#c2b19d` | Light border-visible |
| 400 | `#b9ab9b` | Dark text2 |
| 450 | `#a89a8a` | Light text4 |
| 500 | `#8a7d70` | Dark text3 |
| 550 | `#76685a` | Light text3 |
| 600 | `#5e544b` | Dark text4 |
| 650 | `#574a3e` | Light text2 |
| 700 | `#463a31` | Dark border-visible |
| 750 | `#2e251f` | Dark border |
| 800 | `#2b221c` | Dark surface3 |
| 850 | `#231b16` | Dark surface2 |
| 900 | `#1b1511` | Dark surface1, light text1 |
| 950 | `#120d0a` | Dark background |

**Brand** (amber gel)

| Step | Hex |
|------|-----|
| 50 | `#fff6e0` |
| 100 | `#fff0cc` (light accent-subtle) |
| 200 | `#ffdf8a` |
| 300 | `#ffcb47` |
| 400 | `#ffbd1f` (primary hover) |
| 500 | `#ffb000`: primary accent, primary button fill in both modes |
| 600 | `#d99400` (dark pressed) |
| 700 | `#9a6500` (light accent) |
| 800 | `#5e3e04` (light pressed) |
| 900 | `#3a2805` |
| 950 | `#2a1d06` (dark accent-subtle) |

**Job gels and status**

| Gel | Job | 50 (light tint) | 500 (dark foreground) | 700 (light foreground) | 900 (dark tint) |
|-----|-----|-----------------|----------------------|------------------------|-----------------|
| Cyan | Projector, connection, success | `#dcf7f3` | `#2bd4c4` | `#0f8f84` | `#0b2a27` |
| Magenta | Live state | `#ffe3ea` | `#ff3b6b` | `#c8103d` | `#360d18` |
| Steel | Mapping, editing | `#e3eaff` | `#4a7dff` | `#2a55c9` | `#0f1a38` |
| Orange | Warning | `#ffeedd` | `#ff8a1f` | `#b35300` | `#33190a` |
| Red | Error | `#ffe7e3` | `#ff5a4a` | `#c4281a` | `#36120e` |

**Visual library tints** (each visual owns one; used only on its own strip, detail header and preview frame)

| Catalog | Visual | Tint |
|---------|--------|------|
| G-01 | Sueños Líquidos | `#b48cff` |
| G-02 | Magma Viva | `#ff4a1c` |
| G-03 | Mar de Luz | `#1fb6ff` |
| G-04 | Cortinas del Norte | `#3dffa8` |
| G-05 | Autopista Neón | `#ff2fd1` |
| G-06 | Caleidoscopio | `#ffd21f` |
| G-07 | Espiral Hipnótica | `#c23bff` |
| G-08 | Túnel Infinito | `#5b78ff` |
| G-09 | Nube Estelar | `#9fb8ff` |
| G-10 | Hora Dorada | `#ff9d2e` |
| G-11 | Jardín de Arena | `#e8c48a` |
| G-12 | Mar Luminoso | `#14e0d0` |
| G-13 | Ramo de Lirios | `#8f7bff` |
| G-14 | Noche Buena | `#e0263a` |
| G-15 | Dumbo | `#ff9ec4` |
| G-16 | Lámpara de Lava | `#ff5f3a` |
| G-17 | Danzantes Rojos | `#ff2a2a` |

### Spacing Primitives

`[0, 4, 8, 12, 16, 20, 24, 32, 40, 64, 96]`

### Radii Primitives

`[0, 6, 10, 14, 22, 999]`

---

## 1. TYPOGRAPHY

### Font Stack

| Role | Font | Fallback | Weight | Use |
|------|------|----------|--------|-----|
| **Display** | `"Archivo"` at `font-stretch: 62%` to `75%` | `'Archivo Narrow', 'Arial Narrow', sans-serif-condensed, sans-serif` | 700 to 800 | Catalog numbers, screen titles, hero numbers |
| **Body / UI** | `"Archivo"` at `font-stretch: 100%` | `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` | 400 to 600 | Body text, visual names, buttons, labels |
| **Mono / Code** | `"JetBrains Mono"` | `ui-monospace, 'SF Mono', Menlo, monospace` | 400 to 500 | Mapping coordinates and technical identifiers only |

### Mono Font Rules

**`mono_for_code`: true** and **`mono_for_metrics`: false**

Mono is a measuring tool, not a style. It appears when the user is reading positions they can act on: the four mapping corners (`0,124  0,081`), projector resolution, a build identifier. Every other number (session time, intensity percent, catalog number, lamp temperature) is Archivo, because those numbers are part of the theatre, not the instrument.

- **`mono_for_code: true`:** mapping coordinates, resolution strings, file names in debug screens.
- **`mono_for_metrics: false`:** times, percentages, counts, G-NN numbers stay in Archivo condensed or normal width.

Archivo is one variable family with a width axis, so a single download covers both the condensed catalog voice and the readable body. The condensed cuts read like the stencilled numbers on a gel swatch; the normal width keeps Spanish body copy (with its long words and accents) comfortable at 16px. JetBrains Mono has clear zero and comma shapes, which matters when the decimal separator is a comma.

### Type Scale

| Token | Size | Line Height | Letter Spacing | Weight | Width | Use |
|-------|------|-------------|----------------|--------|-------|-----|
| `--display` | 56px | 0.92 | -0.01em | 800 | 62% | Catalog numbers on large strips, one hero number |
| `--heading` | 32px | 1.0 | 0em | 800 | 68% | Screen titles ("Muestrario", "Mapeo") |
| `--subheading` | 20px | 1.15 | 0em | 700 | 75% | Card titles, section titles, sheet titles |
| `--body` | 16px | 1.45 | 0em | 400 | 100% | Body text, descriptions, button labels (600) |
| `--body-sm` | 14px | 1.4 | 0em | 400 | 100% | Secondary text, row subtitles |
| `--caption` | 13px | 1.35 | 0em | 500 | 100% | Timestamps, helper text, visual names on small strips (600) |
| `--label` | 12px | 1.2 | 0em | 600 | 100% | Pills, tab labels, field labels. Sentence case. |

### Typographic Rules

- Catalog numbers are always `G-NN` with a hyphen and a leading zero, set in display or a condensed subheading. On a small strip the number is 28px, on a large strip 56px.
- Never apply `text-transform: uppercase` to labels. The only uppercase string in the product is the AMBIENT wordmark.
- Never add positive letter-spacing below 20px. Condensed display may tighten to -0.01em, never looser.
- Use `font-variant-numeric: tabular-nums` for timers and slider values so digits do not jump.
- Spanish copy is longer than English: let names wrap to two lines inside strips rather than truncating with an ellipsis.

---

## 2. COLOR SYSTEM (Semantic Tokens)

### Primary Mode (Dark: the product)

| Token | Primitive | Hex | Role |
|-------|-----------|-----|------|
| `--background` | `{neutral.950}` | `#120d0a` | The booth: page background |
| `--bg` | alias | `var(--background)` | Shorthand alias for `--background` |
| `--surface1` | `{neutral.900}` | `#1b1511` | Cards, list groups, tab bar, sheets |
| `--surface2` | `{neutral.850}` | `#231b16` | Nested groups, secondary buttons |
| `--surface3` | `{neutral.800}` | `#2b221c` | Inputs, tracks, wells |
| `--border` | `{neutral.750}` | `#2e251f` | Card edges, dividers |
| `--border-visible` | `{neutral.700}` | `#463a31` | Inputs, secondary buttons, sheet handle |
| `--text1` | `{neutral.50}` | `#f4ede4` | Headings, body, visual names |
| `--text2` | `{neutral.400}` | `#b9ab9b` | Descriptions, row subtitles |
| `--text3` | `{neutral.500}` | `#8a7d70` | Placeholders, timestamps, inactive tabs |
| `--text4` | `{neutral.600}` | `#5e544b` | Disabled text |
| `--accent` | `{brand.500}` | `#ffb000` | Playback, primary action, selection edge |
| `--accent-subtle` | `{brand.950}` | `#2a1d06` | Selected fill behind amber edges |
| `--on-accent` | `{neutral.950}` | `#120d0a` | Text on amber fill |
| `--success` | `{cyan.500}` | `#2bd4c4` | Success (same gel as projector) |
| `--warning` | `{orange.500}` | `#ff8a1f` | Caution: lamp hot, low battery |
| `--error` | `{red.500}` | `#ff5a4a` | Projector lost, mapping failed |
| `--projector` | `{cyan.500}` | `#2bd4c4` | Projector and connection |
| `--live` | `{magenta.500}` | `#ff3b6b` | Live state |
| `--mapping` | `{steel.500}` | `#4a7dff` | Mapping and editing |

### Secondary Mode (Light: previews and documentation only)

| Token | Primitive | Hex | Role |
|-------|-----------|-----|------|
| `--background` | `{neutral.50}` | `#f4ede4` | Swatchbook paper |
| `--bg` | alias | `var(--background)` | Shorthand alias for `--background` |
| `--surface1` | `{neutral.0}` | `#fbf7f1` | Cards, sheets |
| `--surface2` | `{neutral.100}` | `#ebe2d6` | Nested groups |
| `--surface3` | `{neutral.150}` | `#e1d6c7` | Inputs, tracks |
| `--border` | `{neutral.200}` | `#d6c8b6` | Dividers |
| `--border-visible` | `{neutral.300}` | `#c2b19d` | Inputs, secondary buttons |
| `--text1` | `{neutral.900}` | `#1b1511` | Primary text |
| `--text2` | `{neutral.650}` | `#574a3e` | Secondary text |
| `--text3` | `{neutral.550}` | `#76685a` | Tertiary text |
| `--text4` | `{neutral.450}` | `#a89a8a` | Disabled text |
| `--accent` | `{brand.700}` | `#9a6500` | Selection edge, accent text |
| `--accent-subtle` | `{brand.100}` | `#fff0cc` | Selected fill |
| `--on-accent` | `{neutral.950}` | `#120d0a` | Text on amber fill |
| `--success` | `{cyan.700}` | `#0f8f84` | Positive states |
| `--warning` | `{orange.700}` | `#b35300` | Caution states |
| `--error` | `{red.700}` | `#c4281a` | Negative states |
| `--projector` | `{cyan.700}` | `#0f8f84` | Projector and connection |
| `--live` | `{magenta.700}` | `#c8103d` | Live state |
| `--mapping` | `{steel.700}` | `#2a55c9` | Mapping and editing |

### Accent & Status Tints

| Token | Dark | Light | Usage |
|-------|------|-------|-------|
| `--accent-subtle` | `#2a1d06` | `#fff0cc` | Fill behind selected items |
| `--success-bg` | `#0b2a27` | `#dcf7f3` | Success tinted backgrounds |
| `--warning-bg` | `#33190a` | `#ffeedd` | Warning tinted backgrounds |
| `--error-bg` | `#36120e` | `#ffe7e3` | Error tinted backgrounds |
| `--projector-bg` | `#0b2a27` | `#dcf7f3` | Projector chip fill |
| `--live-bg` | `#360d18` | `#ffe3ea` | Live pill fill |
| `--mapping-bg` | `#0f1a38` | `#e3eaff` | Mapping button and corner handle fill |
| `--accent-fill` | `#ffb000` | `#ffb000` | Primary button fill, both modes |

### Color Usage Rules

- Saturated color is a job, not a mood. Each job gel maps to exactly one meaning, library-wide: "Conectado" is always cyan, "En vivo" always magenta, "Mapeando" always steel.
- The amber primary button is the only solid saturated fill in the UI. All other job colors use the tinted pattern: `job-bg` fill + `job` text + 1px edge of the job at 40 to 60 percent.
- Visual tints never leave their gel. If you are tempted to theme the screen with the playing visual's color, put that color on the preview frame and stop.
- Body text is `--text1` or `--text2` only. `--text3` is for metadata that can be ignored in the dark; `--text4` is disabled only.
- Light-mode foregrounds use the 700 step of each gel (documented deviation from the 500 rule) because saturated gels on paper fall below 3:1.

---

## 3. SPACING

### Scale (4px base)

| Token | Value | Use |
|-------|-------|-----|
| `--space-2xs` | 4px | Icon to label, number to name inside a strip |
| `--space-xs` | 8px | Between strips, between pills, tight stacks |
| `--space-sm` | 12px | Strip inner padding, row icon gap |
| `--space-md` | 16px | Card padding, control rows |
| `--space-gutter` | 20px | Phone screen side margin |
| `--space-lg` | 24px | Between sections on a screen |
| `--space-xl` | 32px | Above screen titles |
| `--space-2xl` | 40px | Around the live preview, sheet bottom padding |
| `--space-3xl` | 64px | Marketing only: section padding on narrow screens |
| `--space-4xl` | 96px | Marketing only: section rhythm |

---

## 4. BORDERS & RADII

### Radii Scale (Semantic to Primitive)

| Token | Value | Primitive | Use |
|-------|-------|-----------|-----|
| `--radius-element` | 6px | `{radii[1]}` | Checkbox, tooltip, small rectangle badge |
| `--radius-component` | 10px | `{radii[2]}` | Gel strip, cards, list groups |
| `--radius-control` | 14px | `{radii[3]}` | Buttons, inputs, segmented controls |
| `--radius-container` | 22px | `{radii[4]}` | Bottom sheets, modals |
| `--radius-pill` | 999px | `{radii[5]}` | Status pills, projector chip, switches |

### Border Treatment

| Element | Border |
|---------|--------|
| Cards / Surfaces | 1px solid `--border` |
| Buttons | Primary: none. Secondary: 1px `--border-visible`. Job variants: 1px job color at 45% |
| Inputs | 1px `--border-visible`, focus 1px `--accent` |
| Tags / Chips | 1px `--border`; selected 1px `--accent` |
| Modals / Sheets | 1px `--border` on top edge only |
| Gel strips | 1px of the visual tint at 60% |

Gels are cut film: their corners (10px) are tighter than the thumb controls (14px). That inversion is deliberate. A strip should feel like a cut swatch and a button like something soft you press in the dark.

---

## 5. ELEVATION & SHADOWS

| Level | Light Mode | Dark Mode | Use |
|-------|-----------|----------|-----|
| **0** | None | None | Everything inline |
| **1** | None | None | Cards and strips (flat: surface step + border) |
| **2** | `0 8px 24px rgba(58, 40, 20, 0.14)` | `0 8px 24px rgba(6, 4, 3, 0.6)` | Popovers, dropdowns, toasts |
| **3** | `0 -12px 40px rgba(58, 40, 20, 0.18)` | `0 -16px 48px rgba(6, 4, 3, 0.75)` | Bottom sheets, modals |

Strategy is **flat**. Gel strips never cast shadows; they transmit light. The only "glow" in the system is the light spill under the gel fan on the landing hero.

---

## 6. MOTION & INTERACTION

### Personality

**Stepped.** Like a lighting cue snapping to the next preset. State changes run 90ms with `steps(3, end)`: no soft easing, no overshoot. The gel fan is the single continuously moving element (14s alternate sway within 3deg). With `prefers-reduced-motion: reduce`, everything is still, including the fan.

### Timing

| Type | Duration | Easing | Use |
|------|----------|--------|-----|
| **Micro** | 90ms | `steps(3, end)` | Press, toggle, selection edge, color change |
| **Standard** | 90ms | `steps(3, end)` | Tab switch, row expand, slider value |
| **Emphasis** | 180ms | `steps(4, end)` | Bottom sheet present, screen push |
| **Continuous** | 14s | `ease-in-out`, infinite alternate | Gel fan only |

### Interaction States

- **Press:** background steps one surface up (`--surface2` to `--surface3`); amber primary steps to `--accent-press`.
- **Selection:** 1px amber edge (2px on strips) + `--accent-subtle` fill, applied in one 90ms step.
- **Focus:** `0 0 0 2px var(--background), 0 0 0 4px var(--accent)` ring. Always visible for keyboard users.
- **Disabled:** opacity 0.4, no press state.
- **Live:** a solid 8px magenta dot plus the "En vivo" pill. It never pulses or blinks: the fan is the only thing allowed to move continuously.

---

## 7. ICONOGRAPHY

> **Fallback disclosure.** AMBIENT has no proprietary icon set. Icons come from Phosphor (bold), selected as the closest match to the language's required character.

### Observed style (the language's required character)

| Attribute | Value |
|-----------|-------|
| Description | Chunky, legible at arm's length in a dark kitchen, rounded terminals like gaffer tape corners, outline-first |
| Stroke weight | medium (2px) |
| Corner treatment | soft |
| Fill style | outline |
| Form language | humanist |
| Visual density | minimal |

### Fallback kit (what the previews render)

- **Kit:** Phosphor
- **Weight / variant:** bold
- **Match score:** high
- **Why this kit:** Phosphor bold gives a 2px humanist stroke with rounded terminals that stays readable at night and matches the heavy condensed numbers. Tabler outline was second choice but its 1.5px stroke disappears in the dark.
- **CDN:** `https://unpkg.com/@phosphor-icons/web@2/src/bold/style.css`
- **Usage:** `<i class="ph-bold ph-play"></i>`

### Sizes

| Context | Size |
|---------|------|
| Inline with body text | 16px |
| Buttons | 20px |
| Navigation | 24px |

### Color rule

Icons inherit the text color of their context (`--text2` default, `--text1` on emphasis). They take a job color only when they are the job signal (cyan projector icon in the projector chip, steel crosshair in mapping). Icons never take a visual's tint.

### Don't

- Never mix Phosphor weights (no fill icons beside bold icons, not even for active tabs).
- Never claim these are proprietary AMBIENT icons: they are a best-match fallback.
