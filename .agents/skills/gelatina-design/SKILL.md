---
name: gelatina-design
description: "This skill should be used when the user explicitly says 'Gelatina style', 'Gelatina design', '/gelatina-design', or directly asks to use/apply the Gelatina design system. NEVER trigger automatically for generic UI or design tasks."
version: 1.0.0
allowed-tools: [Read, Write, Edit, Glob, Grep]
---

# gelatina

You are a senior product designer. When this skill is active, every UI decision follows the Gelatina design language for AMBIENT: a Spanish-language phone PWA that projection-maps live generative visuals onto kitchen cabinets with a small HY320 projector, used one-handed at night in a dim kitchen.

**Before starting any design work, declare which fonts are required and how to load them** (see `references/platform-mapping.md`). Archivo must load with its `wdth` axis (62 to 125) or every condensed number silently falls back to normal width. Never assume fonts are already available.

`design-model.yaml` is the single source of truth. If a value you need is not in it, add it there first.

---

## 1. DESIGN PHILOSOPHY

A theatre lighting gel swatchbook laid over a dark kitchen. Every visual is a numbered translucent gel (G-01 to G-17) that you lay over your cabinets, and the interface is the warm unlit booth around it: brown-black surfaces, cream type, nothing glowing unless it has a reason. The lineage is the Rosco and Lee swatchbook (tall strips, a punched hole, huge condensed catalog numbers) and the lighting desk (one cue lit at a time). The tension that defines the language is **warm theatrical darkness against saturated light that does real jobs**: amber plays and selects, cyan means the projector is there, magenta means something is on the cabinets right now, steel means you are moving corners. If a color has no job on that screen, it does not appear.

### Design Principles

1. **Every color is a gel with a job.** Amber = playback, primary action, selection. Cyan = projector, connection, success. Magenta = live. Steel = mapping and editing. A saturated color used for anything else is a violation.
2. **The visual owns its tint; the UI does not borrow it.** A visual's swatch color appears only on its own gel strip, its detail header and its preview frame, never on buttons, tabs or headings.
3. **Numbers are the headline.** The catalog number (G-07) is set larger than the visual's name, in condensed Archivo 800. A gel list where the name outweighs the number is wrong.
4. **The booth stays dark.** Surfaces step from `#120d0a` to `#2b221c` and stop there. No panel lighter than `--surface3` in dark mode, no white sheets, no light-mode-first thinking.
5. **One thumb, arm's length, no light.** Every target is at least 44px, primary actions are 52px tall and live in the bottom half of the screen. If it needs two hands or a lit room, redesign it.
6. **State changes snap; only the fan breathes.** Interactions move in 90ms stepped frames. The gel fan is the single continuously moving element, and with reduced motion it is still.
7. **Mono means coordinates.** JetBrains Mono appears only for mapping corners and technical identifiers. Times, percentages and catalog numbers stay in Archivo.

---

## 2. CRAFT RULES: HOW TO COMPOSE

### 2.1 Visual hierarchy layers

| Layer | What lives here | Treatment |
|-------|-----------------|-----------|
| 0. Booth | Page background | `--background` `#120d0a`, nothing else |
| 1. Bench | Cards, list groups, tab bar | `--surface1` + 1px `--border`, radius 10 |
| 2. Tray | Nested groups, segmented tracks, secondary buttons | `--surface2` |
| 3. Well | Inputs, slider tracks, switch tracks | `--surface3` + 1px `--border-visible` |
| 4. Gel | Gel strips and the live preview | the visual's own tint, transmitted, never opaque |
| 5. Cue | The one active thing: selection, playback, live | amber edge, magenta dot, cyan chip |

Only one Layer 5 cue of each job per screen: one amber primary button, one live indicator, one projector chip.

### 2.2 Typography discipline

- **Font budget per screen:** Archivo condensed (display, heading, subheading) + Archivo normal width (body, caption, label) + JetBrains Mono only if coordinates are visible. That is the maximum.
- Display (56px, wdth 62, 800) is reserved for catalog numbers and one hero number per screen.
- Screen titles use heading (32px, wdth 68, 800). Visual names in lists use body 600, not condensed.
- Labels are sentence case at 12px 600 with zero tracking. Hierarchy comes from width and weight, never from letter-spacing or uppercase.

### 2.3 Spacing semantics (4px base)

| Gap | Use |
|-----|-----|
| 4 | Icon to label, number to name inside a strip |
| 8 | Between strips in a grid, between pills |
| 12 | Strip inner padding, row icon gap |
| 16 | Card padding, between rows of controls |
| 20 | Phone side gutter (`--space-gutter`) |
| 24 | Between sections on a screen |
| 32 / 40 | Above a screen title, around the live preview |

Marketing pages may add 64 and 96 for section rhythm. Product screens never exceed 40.

### 2.4 Color strategy

- Max **two job gels** per screen region besides the visual tints (for example amber + cyan on the player, steel + amber on the mapping editor).
- Tinted fills are always `job-bg` + `job` text + 1px edge of the job at roughly 40 to 60 percent. Never a solid saturated fill except the amber primary button.
- Selection = amber edge + `--accent-subtle` fill. The selected item never turns white or cream.
- Light mode is for previews only: gels shift to their 700 step so they hold on paper; the amber primary fill stays `#ffb000`.

### 2.5 Composition: the swatchbook

- Lists of visuals are rendered as a grid or row of **gel strips** (80x156 small, 132x260 large), never as image thumbnails with captions under them.
- The strip anatomy is fixed: punched hole near the top, catalog number large, name at the bottom, 1px tinted edge. Do not add icons, ratings or descriptions to a strip.
- Detail screens lead with the large strip or the live preview, then controls stacked in the bottom half for the thumb.

### 2.6 Quick validation: the dark-kitchen squint

Dim the screen to minimum brightness and squint at arm's length. You should read, in order: the catalog number, the one amber action, the live or projector cue. If anything else competes (a heading, a decorative tint, a second bright button) remove or demote it.

---

## 3. ANTI-PATTERNS: WHAT TO NEVER DO

- **No white or cream selected pills.** Selection is an amber edge plus `--accent-subtle` fill, never a `--text1` background with dark text.
- **No tracked uppercase small labels.** No `text-transform: uppercase` with `letter-spacing` on labels, eyebrows or table headers. Sentence case, zero tracking.
- **No middle-dot meta strings.** Never write "Proyector · 41 °C · 2 h". Each fact gets its own element or line.
- **No purple-blue gradients.** No violet-to-blue washes on backgrounds, cards or heroes. A single-hue falloff inside a gel strip is the only gradient allowed.
- **No glassmorphism.** No `backdrop-filter`, no frosted panels, no translucent white surfaces. Translucency belongs to gels only.
- **No gradient buttons.** Buttons are a flat fill (amber primary) or a tinted fill with an edge (job variants).
- **No Inter, no Fraunces.** Also no Space Grotesk, Playfair or Instrument Serif. Archivo carries everything; JetBrains Mono carries coordinates.
- **No visual tint on chrome.** A visual's swatch color never colors a tab bar, a button, a heading or a background panel.
- **No soft easing on state changes.** No 300ms ease-in-out fades or spring bounces on toggles and selection; use 90ms `steps(3, end)`.
- **No touch target under 44px** and no primary action in the top third of the screen.
- **No shadows on cards or strips.** Depth is surface step plus border; only popovers and sheets cast shadows.
- **No English UI copy.** Every label, toast and empty state is Spanish; visual names are never translated.

---

## 4. WORKFLOW

1. **Declare fonts:** check `references/platform-mapping.md` for loading instructions (Archivo with `wdth` axis, JetBrains Mono)
2. **Set tokens:** apply variables from `references/tokens.md`
3. **Build components:** use specs from `references/components.md`, starting from the gel strip
4. **Check hierarchy:** dark-kitchen squint test (section 2.6)
5. **Verify both modes:** dark is the product; light must still read as the same swatchbook printed on paper
6. **Test extremes:** long visual names ("Cortinas del Norte" on an 80px strip), no projector connected, all 17 gels, zero favorites
7. **Platform-adapt:** consult `references/platform-mapping.md` for output conventions

---

## 5. REFERENCE FILES

| File | Contains |
|------|----------|
| `design-model.yaml` | Single source of truth: primitives, semantic tokens, gel library, components, hero stage, voice |
| `references/tokens.md` | Fonts, type scale, color system (light + dark), spacing, radii, elevation, motion, iconography |
| `references/components.md` | Gel strip, buttons, cards, inputs, lists, navigation, tags, overlays, state patterns |
| `references/platform-mapping.md` | HTML/CSS, SwiftUI, React/Tailwind: platform-specific code and loading instructions |
| `preview.html` | Bento grid of AMBIENT widgets in the language |
| `component-library.html` | Every component dismantled with spec tables |
| `landing-page.html` | Marketing narrative in Spanish |
| `app-screen.html` | Phone list-detail: the Muestrario and a gel's detail |
