---
name: AMBIENT
description: "Muestrario de Gelatinas: a theatre lighting gel swatchbook laid over a dark kitchen, run one-handed from a phone."
colors:
  bg: "#120d0a"
  surface-1: "#1b1511"
  surface-2: "#231b16"
  surface-3: "#2b221c"
  line: "#2e251f"
  line-strong: "#463a31"
  hole-rim: "rgb(255 255 255 / 0.16)"
  thumb-halo: "rgb(18 13 10 / 0.7)"
  text-1: "#f4ede4"
  text-2: "#b9ab9b"
  text-3: "#8a7d70"
  text-4: "#5e544b"
  amber: "#ffb000"
  amber-soft: "#ffc94a"
  amber-ink: "#1f1400"
  amber-tint: "#3a2800"
  cyan: "#2bd4c4"
  cyan-tint: "#0f2e2a"
  magenta: "#ff3b6b"
  magenta-tint: "#3a1019"
  steel: "#4a7dff"
  steel-soft: "#8fb0ff"
  steel-tint: "#121c38"
  warn: "#ff8a1f"
  danger: "#ff5a4a"
  danger-tint: "#3a1410"
typography:
  display:
    fontFamily: "'Archivo Variable', system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 68"
  catalog-number:
    fontFamily: "'Archivo Variable', system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 68"
  headline:
    fontFamily: "'Archivo Variable', system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 68"
  title:
    fontFamily: "'Archivo Variable', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "'Archivo Variable', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "'Archivo Variable', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "'Archivo Variable', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.33
  mono:
    fontFamily: "'JetBrains Mono Variable', ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "'tnum' 1"
rounded:
  well: "6px"
  gel: "10px"
  segment: "11px"
  control: "14px"
  card: "22px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.amber-ink}"
    typography: "{typography.title}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "60px"
  button-primary-hover:
    backgroundColor: "{colors.amber-soft}"
    textColor: "{colors.amber-ink}"
  button-ghost:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.text-2}"
    rounded: "{rounded.control}"
    height: "44px"
  button-connect:
    backgroundColor: "{colors.cyan-tint}"
    textColor: "{colors.cyan}"
    rounded: "{rounded.control}"
    height: "52px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.amber-ink}"
    rounded: "{rounded.control}"
    height: "52px"
  button-transport-pause:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.amber-soft}"
    rounded: "{rounded.pill}"
    height: "56px"
  icon-button:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.control}"
    size: "44px"
  icon-button-active:
    backgroundColor: "{colors.amber-tint}"
    textColor: "{colors.amber-soft}"
    rounded: "{rounded.control}"
    size: "44px"
  chip:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.text-2}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.amber-tint}"
    textColor: "{colors.amber-soft}"
    rounded: "{rounded.pill}"
    height: "44px"
  segmented-option-selected:
    backgroundColor: "{colors.amber-tint}"
    textColor: "{colors.amber-soft}"
    rounded: "{rounded.segment}"
    height: "44px"
  input:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "44px"
  toggle-on:
    backgroundColor: "{colors.amber}"
    rounded: "{rounded.pill}"
    width: "56px"
    height: "32px"
  toggle-off:
    backgroundColor: "{colors.surface-3}"
    rounded: "{rounded.pill}"
    width: "56px"
    height: "32px"
  gel-strip:
    textColor: "{colors.text-1}"
    typography: "{typography.catalog-number}"
    rounded: "{rounded.gel}"
    padding: "28px 10px 12px"
    width: "88px"
    height: "172px"
  gel-strip-active:
    textColor: "{colors.amber-ink}"
    rounded: "{rounded.gel}"
    width: "88px"
    height: "172px"
  edit-panel:
    backgroundColor: "{colors.steel-tint}"
    textColor: "{colors.steel-soft}"
    rounded: "{rounded.card}"
    padding: "12px"
  tab-active:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.amber}"
    typography: "{typography.label}"
    height: "56px"
  tab-inactive:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.text-3}"
    typography: "{typography.label}"
    height: "56px"
  status-chip:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.cyan}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "44px"
  sheet:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.card}"
    padding: "0 20px 16px"
---

# Design System: AMBIENT

## Overview

**Creative North Star: "Muestrario de Gelatinas"**

AMBIENT is a theatre lighting gel swatchbook laid over a dark kitchen. Every visual is a numbered translucent gel (G-01 to G-17; imported media join as M-01) that the user lays over their cabinets, and the interface is the warm, unlit booth around it: brown-black surfaces, cream type, nothing glowing unless it has a reason. The tension that defines the system is warm theatrical darkness against saturated light that does real jobs.

The screen is used one-handed, at arm's length, at night, with the lights low. Density is moderate and thumb-first: every target is at least 44px, the one primary action on a screen is 56 to 60px tall and sits in the bottom half above the tab bar. The product ships dark only (`color-scheme: dark`); there is no light theme in the build.

The companion design-language skill at `.agents/skills/gelatina-design/` (SKILL.md, `design-model.yaml`, `references/`) carries the same world for generating new surfaces. This file records what the build actually ships; where the two disagree, this file and `src/index.css` win (see the discrepancy note at the end of Do's and Don'ts).

**Key Characteristics:**
- Warm brown-black booth (never cool grey) stepped in three surfaces with hairline edges.
- Four gels with jobs: amber plays and selects, cyan means the projector, magenta means live, steel means mapping.
- Each visual owns a gel tint and a catalog number; the tint lives only on that visual's own gel.
- Archivo condensed 800 for numbers and titles, Archivo normal width for UI, JetBrains Mono for coordinates and technical readouts.
- State changes snap in two stepped frames over 90ms; sheets are the only thing that glides.

## Colors

A warm, near-black booth with four saturated theatre gels, each bound to a single job.

### Primary
- **Amber Gel** (`amber`): playback and the primary action. The single filled "Proyectar en la pared" button, the rotation progress bar, the active tab, the focus ring, caret and text selection. Its hover lift is **Amber Highlight** (`amber-soft`), which is also the text color on amber-tinted selections. **Amber Ink** (`amber-ink`) is the text on any lit surface: amber fills, the danger fill, and every active gel. **Amber Wash** (`amber-tint`) is the fill of every selected chip, segment, profile row and toggle option.

### Secondary
- **Projector Cyan** (`cyan`, wash `cyan-tint`): the projector connection and nothing else. The "Conectar" button, connected status chips, the connection sheet's success tone.

### Tertiary
- **Live Magenta** (`magenta`, wash `magenta-tint`): something is on the cabinets right now. Appears as the solid dot in the "En vivo" pill over the room view; it never pulses.
- **Mapping Steel** (`steel`, `steel-soft`, wash `steel-tint`): mapping and editing. Surface corner handles and the loupe ring in the stage, the selected-surface edit panel, the Studio hint, the add-surface options, the new-surface panel, the numbered pins on the wall photo, the profile chip's Layers badge, and the gel of imported media.

### Neutral
- **Booth** (`bg`): page ground, sticky headers, the punched hole of every gel.
- **Bench** (`surface-1`): tab bar, sheets, chips, segmented tracks, the Avanzado disclosure.
- **Tray** (`surface-2`): ghost buttons, icon buttons, inputs.
- **Well** (`surface-3`): toast body, slider and rotation tracks, the off switch track.
- **Hairline** (`line`) and **Seam** (`line-strong`): 1px edges at rest and on hover.
- **Cream** (`text-1`), **Sand** (`text-2`), **Dust** (`text-3`), **Soot** (`text-4`): primary text, secondary text, inactive tabs and hints, the blackout dot.
- **Warning Orange** (`warn`) and **Error Red** (`danger`, wash `danger-tint`): projector-output warnings, connection failure, the active Blackout button, destructive hover.

### Visual gel tints
Each visual's tint is the first color of its swatch in `src/engine/visuals/meta.ts` (`gelTint()`), applied through the `--gel` custom property. It colors only that visual's own gel: the strip, the library card, its catalog number in the sticky "En uso" header, and its dot in the rotation chips. Imported media use Mapping Steel.

### Named Rules
**The Gel With a Job Rule.** A saturated color appears only when it is doing its job on that screen: amber plays or selects, cyan connects, magenta is live, steel maps. Anything else stays in the booth neutrals.

**The Own Tint Rule.** A visual's tint never leaves its own gel. Buttons, tabs and headings never borrow it.

**The One Lit Cue Rule.** One filled amber primary per screen. Pausar on Inicio is amber-outlined, not filled, so "Proyectar en la pared" stays the only lit button.

## Typography

**Display Font:** Archivo Variable at condensed width (`font-stretch: 68%`, 800), with system-ui fallback
**Body Font:** Archivo Variable at normal width, with system-ui fallback
**Label/Mono Font:** JetBrains Mono Variable, with ui-monospace fallback

**Character:** One family at two widths. The condensed heavy cut reads like the printed catalog numbers on a swatchbook; the normal width does quiet booth work. Archivo must load with its `wdth` axis (`@fontsource-variable/archivo/wdth.css`) or every condensed number silently falls back to normal width.

### Hierarchy
- **Display** (800, 34px, 1, condensed): screen titles, "Visuales" and "Ajustes". The wordmark "AMBIENT" uses the same cut at 28px, Studio's title at 22px, onboarding titles at 30px.
- **Catalog number** (800, 26px, 1, condensed, tabular): the G-xx on every gel strip and library card. In the Inicio and Visuales headers it drops to 18px and pairs on one baseline with the visual name.
- **Headline** (800, 24px, 1.25, condensed): the active visual's name on Inicio; sheet titles at 20px.
- **Title** (600, 15px): section headings, button labels, visual names inside library cards.
- **Body** (400, 15px, 1.5): instructional copy in onboarding and toggles.
- **Body small** (400, 14px): hints, descriptions, chip and segmented labels, slider labels.
- **Label** (600, 12px): tab labels, the room-view pills. Sentence case, no tracking.
- **Mono** (400, 11 to 12px, tabular): corner coordinates and the loupe readout in the stage, slider value readouts, surface indices, the pairing code.

### Named Rules
**The Number Is the Headline Rule.** On a gel the catalog number is set larger and heavier than the visual's name. The active visual is always one line, "G-xx Name", never a label stacked over a title.

**The Width, Not Tracking Rule.** Hierarchy comes from width and weight. Labels are sentence case with zero letter-spacing; the only spaced, uppercase text is the six-character pairing code in mono.

## Layout

Phone-first single column. Screens scroll inside `main` with a 16px side gutter (12px in Mapping Studio, where the stage needs the width), safe-area padding top and bottom (minimum 12px), and a fixed four-tab bar at the bottom. Vertical rhythm is 16px between groups on Inicio and Studio, 20px on Visuales, 32px between sections on Ajustes. Paired actions sit in a two-column grid with an 8px gap; Studio's Agregar, Foto and Más sit in three columns.

Inicio stacks: top bar (wordmark, profile chip), the room view capped at `min(34dvh, 300px)` on phones and `min(32dvh, 320px)` from 768px up so the primary stays above the tab bar, the gel fan pulled 48px up over the bottom of the view, the active line with rotation bar, transport, Blackout and Conectar, then the full-width primary. The Visuales library is a two-column grid of cards, three from 640px, under a sticky "En uso" header. Sheets rise from the bottom and center at a 576px max width on wide screens. Advanced settings are collapsed behind one "Avanzado" disclosure at the end of Ajustes.

## Elevation & Depth

Depth is tonal: the booth steps from `bg` through three surfaces, each edged by a 1px hairline. Shadows are reserved for light and for the one thing that floats: an active gel lifts on a neutral dark shadow and deepens its own tint, and the toast floats over everything. Colored glows were removed after the rendered detector flagged them as a dark-glow tell. The 3D room view is the real depth in the system: a Three.js kitchen in the booth's own browns (clear color `#0d0907`), with the projector beam and the current visual landing on the cabinets.

### Shadow Vocabulary
- **Gel lift** (`--shadow-lift: 0 16px 36px -10px rgb(0 0 0 / 0.8)`): only on the active gel strip, library card, ambience option or media row.
- **Toast lift** (`box-shadow: 0 12px 32px -8px rgb(0 0 0 / 0.6)`, token `--shadow-toast`): the toast, the single floating message.
- **Slider halo** (`box-shadow: 0 0 0 4px var(--color-thumb-halo)`): separates the cream thumb from a lit track.

### Named Rules
**The Gels Transmit Rule.** Only light casts color, and the light lives in the 3D room and the visuals, not in UI shadows. An active gel lifts on a neutral shadow; neutral surfaces never get drop shadows to look raised.

## Shapes

Six corner steps, each bound to a material. Gels are cut film (10px) with a 10px punched hole centered 8px from the top, filled with the booth color and ringed at 16% white. Controls are 14px. Cards, the room view, the stage, the steel edit panel, the Avanzado disclosure and the sheet's top corners are 22px. Segment options inside a 14px track are 11px, and the live preview window inside a library card is 6px. Chips, status chips, switches, transport buttons and the room-view pills are full pills. Edges are always 1px: hairline at rest, seam on hover, the job color at full or partial strength when selected.

## Components

### Buttons
Tactile and quiet until lit.
- **Shape:** gently rounded control (14px), minimum 44px tall, 15px label with an optional 18 to 22px Lucide icon at an 8px gap.
- **Primary:** Amber Gel fill, Amber Ink bold label. "Proyectar en la pared" is full-width at 60px on Inicio and 56px in Studio.
- **Hover / Focus:** primary lifts to Amber Highlight; ghost edges move from hairline to seam. Focus is a 2px amber outline at 2px offset, applied instantly. Every pressable scales to 0.97 on press, with transform and colors stepping in two frames over 90ms.
- **Ghost:** Tray fill, hairline edge, cream label. The default for every secondary action.
- **Quiet:** transparent, Sand label, Tray fill on hover.
- **Connect:** cyan wash fill, cyan label, cyan edge at 45%. "Conectar" only.
- **Danger:** Error Red fill with Amber Ink label, used when Blackout is active ("Encender").
- **Transport:** 56px round icon buttons for previous, next and shuffle; Pausar/Reanudar is a 56px pill with an amber edge at 60% and Amber Highlight label.
- **Icon button:** 44px square, Tray fill; active state is an amber edge on Amber Wash with Amber Highlight glyph.

### Chips
- **Style:** 44px pills, Bench fill, hairline edge, Sand body-small label.
- **State:** selected is an amber edge on Amber Wash with a semibold Amber Highlight label. The same treatment marks category filters, surface-material presets and rotation picks (which add a 12px dot of the visual's tint).
- **Status chip:** a pill on Bench with the tone in text and edge: cyan when connected, warning orange while connecting, error red when lost, Sand when idle.

### Cards / Containers
- **Corner Style:** 22px.
- **Background:** Bench, or the job wash when the container is a job (the steel edit panel).
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 1px hairline; steel at 50% for the edit panel.
- **Internal Padding:** 12px in the edit panel, 16px in the disclosure, 20px side padding in sheets.

### Inputs / Fields
- **Style:** 44px tall, Tray fill, hairline edge, 14px corners, 12px side padding; placeholder in Dust.
- **Focus:** the global 2px amber outline; caret is amber.
- **Slider:** 44px hit area, 4px track filled in the job color up to the value over a Well remainder, 24px cream thumb with a booth-colored halo, value readout in mono.
- **Switch:** 56 by 32 pill; off is a Well track with a Sand thumb, on is an Amber Gel track with an Amber Ink thumb.
- **Segmented:** Bench track with hairline and 4px inset; selected option takes the chip's selected treatment at 11px corners.

### Navigation
A four-tab bar (Inicio, Visuales, Mapping, Ajustes) on Bench with a hairline top edge and safe-area padding. Each tab is a 56px column of a 22px Lucide icon over a 12px label. Active is Amber Gel text with a heavier 2.2 stroke; inactive is Dust with a 1.8 stroke. Mapping Studio has its own header with a back button and undo/redo icon buttons.

### Mapping Stage
The projector's picture inside a Bench card with 14px of padding, so corners at the very edge can be touched. One finger edits and two fingers zoom up to 8x; handles, outlines and tags keep their size while the picture grows, and "Ver todo" appears only when zoomed. A 112px loupe with a steel ring sits above the finger, or beside it when there is no room above. With a wall photo the straightened photo replaces the demo backdrop, and the visuals sit over it at 35% while editing, hidden while drawing, and full over a dimmed photo in Vista previa. An icon button beside undo and redo swaps the photo, or the demo kitchen, for plain black, where the visuals always show at full strength; it is there only when the profile has something to hide.

What a surface needs lives in place under the stage: Agregar opens its three options inline, drawing swaps the controls for one steel panel, and a selected surface shows "Elegir visual" as a gel chip with its catalog number. Everything else is in the Más sheet.

### Wall Guide
What the projector paints to help is read from across the room in a dark kitchen, so it is black and white only: a white line cased in black for the surface being edited, a crosshair on the corner being moved, and four numbered discs on mid-grey light for the photo.

### Gel Strip (signature)
The swatchbook itself. An 88 by 172px strip of cut film: a vertical fall-off of the visual's tint from 38% to 16%, a 1px edge in the tint at 60%, text in the tint mixed toward white, the punched hole at the top, the catalog number top-left and the name (13px, 600) at the bottom. In the Inicio fan, strips snap-scroll centered and rotate 4 degrees per step away from the active one (capped at 12 degrees) and drop slightly; the active strip rises 8px, deepens to a 70% to 42% fill, turns its text to Amber Ink and casts its gel glow. The fan overlaps the bottom of the room view. The same gel material, at full card width with a 6px live-preview window, a description and a favorite heart, forms the Visuales library card; the selected card reads "Sobre tu cocina ahora".

### Room View (signature)
The live 3D kitchen at 22px corners with a hairline edge. A pill at top-left on 75% booth reads "En vivo" (magenta dot), "En pausa" or "Blackout activo"; a 3D/Plano segmented pill sits at top-right, selected in Amber Wash. "Plano" shows the flat projector output, screen-blended over the demo kitchen backdrop.

### Sheet
A bottom sheet on Bench with 22px top corners and a hairline edge over a 60% black scrim. It rises in 260ms on an expo-out curve (`cubic-bezier(0.16, 1, 0.3, 1)`), the single non-stepped motion in the app, and closes with Escape, the scrim, or a 44px close button.

### Toast
A Well pill above the tab bar, seam edge and toast lift, with an optional amber text action. Auto-dismisses after 4.5s, or 6s when it carries an action.

## Do's and Don'ts

### Do:
- **Do** keep exactly one filled Amber Gel primary per screen; make secondary playback controls amber-outlined or ghost.
- **Do** give every visual a catalog number and its own tint through `--gel`, and show the active one as a single "G-xx Name" line.
- **Do** mark selection with an amber edge on Amber Wash (`amber-tint`) and Amber Highlight text, in every chip, segment, row and toggle.
- **Do** color any mapping or editing surface in steel (`steel-tint` fill, steel edge, `steel-soft` text), and the projector connection in cyan.
- **Do** keep every target at least 44px and the primary action in the bottom half, above the tab bar.
- **Do** step interactive state changes in two frames over 90ms (`steps(2, end)`) with a 0.97 press scale, and honor reduced motion.
- **Do** load Archivo with the `wdth` axis and set display text at `font-stretch: 68%`, 800.

### Don't:
- **Don't** use a saturated color without its job, and never put a visual's tint on chrome (buttons, tabs, headings).
- **Don't** add eyebrow or kicker labels above titles, or tracked uppercase labels; hierarchy comes from width and weight.
- **Don't** use JetBrains Mono for prose, titles, catalog numbers or times; it is for coordinates and technical readouts.
- **Don't** lighten the booth past `surface-3` or introduce cool greys.
- **Don't** give neutral surfaces drop shadows; only active gels lift and only the toast floats. No colored glow shadows.
- **Don't** make the live indicator pulse or blink.

### Exceptions the build carries (not rules)
- The slider thumb's `margin-top: -10px` is WebKit track geometry for a 4px track and 24px thumb, not a spacing value to reuse.
- Product and preset names stay in English because the product spec names them: Kitchen Demo, Kitchen Art, Mapping Studio, Dark Wood, Black Surface, Bright Neon, White Surface, Standard. New UI copy is Spanish.

### Where the build differs from `gelatina-design`
The code wins on each of these; update `design-model.yaml` to match before generating from it:
- Visual tints come from each visual's first swatch color in `meta.ts`, not the YAML `visual_library` tints (most differ; G-07 Espiral Hipnótica is white in the build).
- Selected gels lift on a neutral shadow, fill with their own tint and keep Cream text (Amber Ink failed contrast on mid-tone tints); the YAML specifies a 2px amber edge and no gel shadows.
- Cards and containers use 22px corners, not 10px; 10px is reserved for gels.
- Stepped easing is `steps(2, end)`, not `steps(3, end)`; sheets glide on an expo-out tween instead of a stepped 180ms; there is no fan sway.
- Primary buttons are 56 to 60px where it matters (YAML: 52px); the switch is 56 by 32 with an amber track (YAML: amber-wash track); the slider track is 4px (YAML: 6px); inputs are 44px on Tray (YAML: 48px on Well).
- The active tab has no 3px top bar; the Blackout danger state is a solid red fill, not a red wash.
- Icons are Lucide, not Phosphor bold.
- Mono also carries slider readouts and the pairing code (YAML: coordinates only).
- Only the dark theme ships.
