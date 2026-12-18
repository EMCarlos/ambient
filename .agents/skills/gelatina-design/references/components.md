# gelatina: Components

All components are **derived** (AMBIENT is a description brief, so there is no observed source). Each traces to a principle in `SKILL.md`. Values come from `design-model.yaml`.

## 0. GEL STRIP (signature)

The unit of the whole product. Every visual G-01 to G-17 is rendered as a strip cut from a theatre swatchbook. Use it for the Muestrario grid, favorites, recents, the detail header and the landing gel fan.

### Anatomy (top to bottom)

1. **Punch hole:** 10px circle, 12px from the top edge, horizontally centered. Filled with `--background`, 1px ring of the tint at 50%. It is a hole, so it shows the booth behind.
2. **Catalog number:** `G-07` in Archivo, `font-stretch: 62%`, weight 800. Color = the visual's tint in dark mode; tint mixed 55% with `--text1` in light mode.
3. **Body of light:** empty transmitted tint. Nothing goes here: no icons, no ratings, no description.
4. **Name:** Archivo 600 at `font-stretch: 85%`, 13px (small) or 16px (large), `--text1`, max two lines, 10px inset from the sides and 12px from the bottom. Long single words get a soft hyphen (`Caleido&shy;scopio`), never an ellipsis.

### Sizes

| Size | Width | Height | Number | Name | Use |
|------|-------|--------|--------|------|-----|
| Small | 80px | 156px | 28px | 13px at `font-stretch: 85%` | Muestrario grid (4 per row on a 390px phone), recents |
| Large | 132px | 260px | 56px (`--display`) | 16px | Detail header, landing hero, now-playing |

### Surface

| Property | Value |
|----------|-------|
| Background | `linear-gradient(180deg, tint 30%, tint 12% at 70%)` over `--surface1`: one hue only, light falling through film |
| Border | 1px solid tint at 60% |
| Radius | `--radius-component` (10px) |
| Shadow | none, ever |

### States

| State | Treatment |
|-------|-----------|
| **Default** | As above |
| **Pressed** | Tint fill rises to 45% at top, one 90ms step |
| **Selected** | `0 0 0 2px var(--background), 0 0 0 4px var(--accent)` outside the tint edge. Fill unchanged |
| **Live** | 8px solid `--live` dot to the right of the punch hole |
| **Disabled** | Opacity 0.4 (visual unavailable on this device) |
| **Focus** | Same ring as selected but `--text2`, so focus and selection never look identical |

### Gel fan

Five to seven large strips rotated around a shared pivot below their bottom edge (from -24deg to 24deg). It is the only continuously moving element: 14s `ease-in-out` alternate sway within 3deg. Still under reduced motion. Use on the landing hero and one preview widget; never inside product screens that have controls.

---

## 1. BUTTONS

### Variants

| Variant | Background | Text | Border | Radius | Height |
|---------|-----------|------|--------|--------|--------|
| Primary | `--accent-fill` `#ffb000` | `--on-accent` `#120d0a` | none | 14px | 52px |
| Secondary | `--surface2` | `--text1` | 1px `--border-visible` | 14px | 52px |
| Ghost | transparent | `--text2` | none | 14px | 44px |
| Destructive | `--error-bg` | `--error` | 1px `--error` at 40% | 14px | 52px |
| Mapping (job) | `--mapping-bg` | `--mapping` | 1px `--mapping` at 45% | 14px | 52px |
| Projector (job) | `--projector-bg` | `--projector` | 1px `--projector` at 45% | 14px | 52px |

### Specs

| Property | Value |
|----------|-------|
| Height (large) | 52px |
| Height (small) | 44px |
| Padding (large) | 0 24px |
| Padding (small) | 0 16px |
| Font | `Archivo` 600, 16px (large) / 14px (small) |
| Icon | Phosphor bold 20px, 8px gap |
| Min touch target | 44px |

### States

| State | Change |
|-------|--------|
| **Hover** | Primary to `{brand.400}`; others step one surface up |
| **Active / Pressed** | Primary to `--accent-press`; others to `--surface3`. One 90ms step, no scale |
| **Disabled** | Opacity 0.4, no press |
| **Focus** | `0 0 0 2px var(--background), 0 0 0 4px var(--accent)` |

One primary button per screen. It lives in the bottom half (thumb zone).

---

## 2. CARDS / SURFACES

### Standard Card
- Background: `--surface1`
- Border: 1px solid `--border`
- Radius: 10px (cut-film corner, tighter than controls on purpose)
- Padding: 16px
- Shadow: none (light) / none (dark)

### Featured Card (now playing)
- Background: `--surface1` + a 4px left edge of the playing visual's tint
- Radius: 10px
- Shadow: none (light) / none (dark). Emphasis comes from the tint edge, not elevation

### Compact Card
- Radius: 10px
- Padding: 12px
- Same background and border as standard

### Content Layout
- Title: `--subheading` (condensed 700), `--text1`
- Description: `--body-sm`, `--text2`
- Metadata: `--caption`, `--text3`, each fact on its own line or in its own element (never joined with a middle dot)
- Internal spacing between elements: 8px
- Press state: background steps to `--surface2` in one 90ms step

---

## 3. INPUTS

### Text Field

| Property | Value |
|----------|-------|
| Height | 48px |
| Background | `--surface3` |
| Border (default) | 1px solid `--border-visible` |
| Border (focus) | 1px solid `--accent` |
| Border (error) | 1px solid `--error` |
| Radius | 14px |
| Padding | 0 16px |
| Font | `Archivo`, `--body` |
| Placeholder color | `--text3` |

### Label
- Position: above field, 8px gap
- Font: `Archivo`, `--label` (12px 600, sentence case), `--text2`

### States

| State | Treatment |
|-------|-----------|
| **Default** | 1px solid `--border-visible` |
| **Focus** | 1px solid `--accent`. Plus `0 0 0 3px var(--accent-subtle)` ring |
| **Error** | 1px solid `--error`. Error text below in `--error`, `--caption` |
| **Disabled** | Opacity 0.4, no interaction |

### Multiline
- Same styling as text field, min-height 100px, auto-grows

---

## 4. LISTS / DATA ROWS

### Standard Row

| Property | Value |
|----------|-------|
| Min height | 56px |
| Padding | 8px 16px |
| Divider | 1px solid `--border`, inset 16px |
| Label font | `Archivo`, `--body`, `--text1` |
| Value font | `Archivo`, `--body-sm`, `--text2` (mono only for coordinates) |
| Accessory | Phosphor bold `caret-right` 16px `--text3`, or a mini gel swatch (20x32, radius 6) |

### Interaction States

| State | Treatment |
|-------|-----------|
| **Default** | Transparent background |
| **Pressed** | `--surface2`, one 90ms step |
| **Selected** | `--accent-subtle` fill + 1px inset `--accent` edge |

### Data Row (Label + Value)
- Left: label in `--text2`
- Right: value in `--text1`, Archivo 600 with `tabular-nums` (JetBrains Mono 12px when the value is a coordinate)
- Unit/suffix: `--caption`, `--text3`, adjacent to value

---

## 5. NAVIGATION / TAB BAR

### Tab Bar

| Property | Value |
|----------|-------|
| Height | 64px + safe area |
| Background | `--surface1` |
| Border | 1px solid `--border` on top |
| Font | `Archivo`, `--label` |
| Tabs | Muestrario, Proyector, Mapeo, Ajustes |

### Tab States

| State | Treatment |
|-------|-----------|
| **Active** | Icon + label in `--accent`, 3px amber bar on the top edge of the tab (radius 0 0 3px 3px) |
| **Inactive** | Icon + label in `--text3` |
| **Hover** | Label to `--text2` |

### Navigation Bar
- Title: `--heading` (32px condensed 800), `--text1`
- Back button: 44px ghost icon button, Phosphor bold `caret-left`
- Background: `--background`, no border; the projector chip sits on the right

---

## 6. TAGS / CHIPS

| Property | Value |
|----------|-------|
| Height | 32px (filter chip) / 28px (status pill) |
| Padding | 0 14px / 0 12px |
| Radius | 999px |
| Font | `Archivo`, `--label`, 600, `line-height: 1` |
| Background | `--surface2` |
| Text color | `--text2` |
| Border | 1px solid `--border` |

### Selected State
- Background: `--accent-subtle`
- Text: `--accent`
- Border: 1px solid `--accent`

Never white, never cream, never `--text1` fill.

### Status Variants
Status pills use the job pattern: `--projector-bg` + `--projector` ("HY320 conectado"), `--live-bg` + `--live` ("En vivo"), `--mapping-bg` + `--mapping` ("Mapeando"), `--success-bg` + `--success`, `--warning-bg` + `--warning`, `--error-bg` + `--error`. Each label keeps one variant everywhere.

---

## 7. OVERLAYS

### Modal / Dialog

| Property | Value |
|----------|-------|
| Background | `--surface1` |
| Radius | 22px |
| Shadow | `0 -12px 40px rgba(58, 40, 20, 0.18)` (light) / `0 -16px 48px rgba(6, 4, 3, 0.75)` (dark) |
| Backdrop | `rgba(18, 13, 10, 0.72)` solid scrim, no blur |
| Max width | 340px |
| Padding | 24px |
| Close button | 44px ghost icon button, Phosphor bold `x` |

### Bottom Sheet (default overlay on phone)

| Property | Value |
|----------|-------|
| Background | `--surface1` |
| Top radius | 22px |
| Handle | 36x4px pill, `--border-visible`, 8px from top |
| Backdrop | `rgba(18, 13, 10, 0.72)` solid scrim, no blur |
| Dismiss | drag-to-dismiss |
| Present | 180ms `steps(4, end)` |

### Dropdown / Popover

| Property | Value |
|----------|-------|
| Background | `--surface1` |
| Radius | 10px |
| Shadow | `0 8px 24px rgba(58, 40, 20, 0.14)` (light) / `0 8px 24px rgba(6, 4, 3, 0.6)` (dark) |
| Border | 1px solid `--border-visible` |
| Item height | 44px |
| Selected indicator | Phosphor bold `check` in `--accent` + `--accent-subtle` row fill |

---

## 8. STATE PATTERNS

### Empty State
- Layout: centered, generous top padding (40px+)
- Icon/Illustration: an empty gel strip outline (dashed 1px `--border-visible`, punch hole intact)
- Headline: `--subheading`, `--text2` ("Aún no tienes favoritas")
- Description: `--body`, `--text3`, max 2 lines
- CTA: primary button, 16px below description

### Loading
- Inline: 20px ring spinner in `--accent`, stepped rotation (8 steps)
- Full screen: the large strip of the visual being loaded at 40% opacity, number visible, "Cargando Mar Luminoso"
- Content appearance: one 90ms step, no fade or skeleton shimmer

### Error
- Inline (field): `--error` text in `--caption` below element
- Screen-level: error alert card with a single recovery action ("Reconectar proyector")
- Tone: calm, concrete, Spanish, says what to do next ("Se perdió la señal del HY320. Revisa el cable HDMI.")

### Disabled
- Opacity 0.4, no interaction, maintains layout
- Borders fade to `--border` default
- No hover/focus states

---

## 9. TOGGLE / SWITCH

### Specs

| Property | Value |
|----------|-------|
| Track width | 52px |
| Track height | 32px |
| Track radius | 999px |
| Thumb size | 24px |
| Thumb radius | 999px |
| Thumb offset (from edge) | 4px |
| Label position | left, switch right-aligned in a 56px row |
| Label gap | 16px |
| Label font | `Archivo`, `--body`, `--text1` |

### States

| State | Track Background | Thumb |
|-------|-----------------|-------|
| **Off (default)** | `--surface3` + 1px `--border-visible` | `--text3` |
| **On** | `--accent-subtle` + 1px `--accent` | `--accent` |
| **Hover** | Border to `--text3` | unchanged |
| **Disabled** | Opacity 0.4, no interaction | unchanged |
| **Focus** | `0 0 0 2px var(--background), 0 0 0 4px var(--accent)` | unchanged |

---

## 10. CHECKBOX

### Specs

| Property | Value |
|----------|-------|
| Size | 22px |
| Border (unchecked) | 1.5px solid `--border-visible` |
| Radius | 6px |
| Checked fill | `--accent-fill` |
| Checkmark color | `--on-accent` |
| Checkmark stroke | 2px |
| Label gap | 12px |
| Label font | `Archivo`, `--body`, `--text1` |

### Variants

| Variant | Treatment |
|---------|-----------|
| Unchecked | 1.5px `--border-visible`, transparent fill |
| Checked | `--accent-fill` fill, `--on-accent` checkmark |
| Indeterminate | `--accent-fill` fill, horizontal dash in `--on-accent` |

### States

| State | Treatment |
|-------|-----------|
| **Default** | 1.5px solid `--border-visible` |
| **Hover** | Border to `--text3` |
| **Active** | Background `--surface3` |
| **Disabled** | Opacity 0.4, no interaction |
| **Focus** | `0 0 0 2px var(--background), 0 0 0 4px var(--accent)` |

---

## 11. RADIO

### Specs

| Property | Value |
|----------|-------|
| Size | 22px |
| Border | 1.5px solid `--border-visible` |
| Radius | 50% (circle) |
| Selected indicator | 10px dot in `--accent` |
| Selected border | 1.5px solid `--accent` |
| Label gap | 12px |
| Label font | `Archivo`, `--body`, `--text1` |

### States

| State | Treatment |
|-------|-----------|
| **Default** | 1.5px `--border-visible`, transparent fill |
| **Selected** | 1.5px `--accent`, inner dot `--accent` |
| **Hover** | Border to `--text3` |
| **Disabled** | Opacity 0.4, no interaction |
| **Focus** | `0 0 0 2px var(--background), 0 0 0 4px var(--accent)` |

---

## 12. SLIDER / RANGE

### Specs

| Property | Value |
|----------|-------|
| Track height | 6px |
| Track radius | 999px |
| Track background (unfilled) | `--surface3` |
| Track background (filled) | `--accent` (steel `--mapping` inside the mapping editor) |
| Thumb width | 24px |
| Thumb height | 24px |
| Thumb radius | 999px |
| Thumb background | `--text1` |
| Thumb border | 2px `--background` ring |
| Step marks | none; 10 percent snaps announced with haptics |
| Value label | right of the label row, Archivo 600 `tabular-nums`, `--text1` |

The whole 44px row is the hit area, not just the 6px track.

### States

| State | Treatment |
|-------|-----------|
| **Default** | As specced |
| **Hover** | Thumb ring becomes 2px `--accent` |
| **Active / Dragging** | Thumb grows to 28px in one step, value label turns `--accent` |
| **Disabled** | Opacity 0.4, no interaction |
| **Focus** | `0 0 0 2px var(--background), 0 0 0 4px var(--accent)` on thumb |

---

## 13. SELECT / DROPDOWN TRIGGER

### Specs

| Property | Value |
|----------|-------|
| Height | 48px (inherits from Inputs) |
| Background | `--surface3` |
| Border | 1px solid `--border-visible` |
| Radius | 14px |
| Padding | 0 16px |
| Font | `Archivo`, `--body`, `--text1` |
| Placeholder color | `--text3` |
| Chevron icon | Phosphor bold `caret-down` |
| Chevron color | `--text3` |
| Chevron size | 16px |

### States

| State | Treatment |
|-------|-----------|
| **Default** | 1px `--border-visible`, chevron pointing down |
| **Hover** | Border to `--text3` |
| **Open** | 1px `--accent`, chevron rotated 180deg. Dropdown menu per Overlays > Dropdown |
| **Disabled** | Opacity 0.4, no interaction |
| **Focus** | 1px `--accent`. Plus `0 0 0 3px var(--accent-subtle)` |
| **Error** | 1px `--error` |

On phone, prefer a bottom sheet list over a dropdown menu.

---

## 14. TEXTAREA

Inherits all styling from **Inputs > Text Field** with these overrides:

| Property | Value |
|----------|-------|
| Min height | 100px |
| Resize behavior | vertical, auto-grow |
| Line height | 1.45 |
| Padding | 12px 16px |
| Character count position | bottom-right, outside the field |
| Character count font | `Archivo`, `--caption`, `--text3` |

### States

Same as Inputs (default, focus, error, disabled).

---

## 15. DATA TABLE

Rare in AMBIENT (only the session history in Ajustes). Prefer rows.

### Header Row

| Property | Value |
|----------|-------|
| Height | 40px |
| Background | `--surface2` |
| Font | `Archivo`, `--caption`, 600, `--text2` |
| Text transform | none (sentence case) |
| Cell padding | 8px 12px |
| Sort indicator | Phosphor bold `caret-down` 12px in `--accent` on the sorted column |
| Border bottom | 1px solid `--border-visible` |

### Body Row

| Property | Value |
|----------|-------|
| Height | 52px |
| Font | `Archivo`, `--body-sm`, `--text1` |
| Cell padding | 8px 12px |
| Row divider | 1px solid `--border` |
| Column alignment | text left, numbers right with `tabular-nums` |

### Row States

| State | Treatment |
|-------|-----------|
| **Default** | Transparent background |
| **Hover** | `--surface2` |
| **Selected** | `--accent-subtle` + 2px `--accent` left edge |
| **Striped (optional)** | not used |

---

## 16. TABS (segmented)

### Specs

| Property | Value |
|----------|-------|
| Bar height | 44px |
| Tab padding | 0 16px |
| Font | `Archivo`, `--body-sm`, 600 |
| Gap between tabs | 4px inside a `--surface2` track with 4px padding |
| Active indicator | `--accent-subtle` fill + 1px `--accent` edge, radius 10px |
| Bar border | 1px solid `--border` |
| Transition | 90ms `steps(3, end)` |

### States

| State | Treatment |
|-------|-----------|
| **Active** | `--accent` text, `--accent-subtle` fill + 1px `--accent` edge |
| **Inactive** | `--text2` |
| **Hover** | `--text1` |
| **Disabled** | Opacity 0.4, no interaction |
| **Focus** | `0 0 0 2px var(--background), 0 0 0 4px var(--accent)` |

---

## 17. BREADCRUMB

Used only on the landing site and docs, never in the phone app.

| Property | Value |
|----------|-------|
| Font | `Archivo`, `--body-sm` |
| Link color | `--text2` |
| Link hover | `--text1` with 1px underline in `--accent` |
| Separator glyph | Phosphor bold `caret-right` 12px |
| Separator color | `--text3` |
| Separator spacing | 8px each side |
| Current page | `--text1`, 600, not a link |

---

## 18. AVATAR

AMBIENT is single-user; avatars represent paired devices (the phone and the projector).

### Sizes

| Size | Dimensions | Font (initials) |
|------|-----------|-----------------|
| Small | 28px | `--caption` |
| Medium | 40px | `--body-sm` |
| Large | 56px | `--body` |

### Specs

| Property | Value |
|----------|-------|
| Border radius | 10px (devices are objects, not people) |
| Fallback background | `--surface3` |
| Fallback text color | `--text2` |
| Fallback font weight | 700, condensed |
| Border | 1px solid `--border-visible` |
| Status dot size | 10px |
| Status dot position | bottom-right, -2px offset |
| Status dot border | 2px `--background` |

### Status Dot Colors

| Status | Color |
|--------|-------|
| Online | `--success` |
| Away | `--warning` |
| Offline | `--text3` |
| Busy | `--error` |

---

## 19. BADGE / STATUS DOT

### Specs

| Property | Value |
|----------|-------|
| Height | 20px |
| Min width | 20px |
| Padding | 0 6px |
| Radius | 6px |
| Font | `Archivo`, `--caption`, 700, `line-height: 1` |
| Position relative to parent | top-right, -6px offset |

### Semantic Variants

| Variant | Background | Text |
|---------|-----------|------|
| Neutral | `--surface3` | `--text2` |
| Success | `--success-bg` | `--success` |
| Warning | `--warning-bg` | `--warning` |
| Error | `--error-bg` | `--error` |
| Info | `--accent-subtle` | `--accent` |

### Status Dot (icon-only)
- Size: 8px
- Same semantic color mapping, no text; `--live` for the live dot
- Border: none (2px `--background` ring when overlapping a strip)

---

## 20. TOOLTIP

| Property | Value |
|----------|-------|
| Background | `--surface3` |
| Text color | `--text1` |
| Font | `Archivo`, `--caption` |
| Radius | 6px |
| Padding | 8px 12px |
| Max width | 220px |
| Arrow | 8px square rotated 45deg, same fill |
| Delay (show) | 400ms |
| Delay (hide) | 0ms |
| Placement | top by default (thumb covers the bottom) |
| Shadow | `0 8px 24px rgba(6, 4, 3, 0.6)` dark |

On touch, tooltips appear on long-press only.

---

## 21. ALERT / BANNER

| Property | Value |
|----------|-------|
| Radius | 10px |
| Padding | 16px |
| Icon size | 20px |
| Icon gap | 12px |
| Font (title) | `Archivo`, `--body-sm`, 600 |
| Font (description) | `Archivo`, `--body-sm`, `--text2` |
| Dismiss button | 44px ghost icon button |
| Layout | icon left, title + description stacked, optional action button below |

### Semantic Variants

| Variant | Background | Border | Icon color | Text color |
|---------|-----------|--------|-----------|------------|
| Info | `--accent-subtle` | 1px `--accent` at 40% | `--accent` | `--text1` |
| Success | `--success-bg` | 1px `--success` at 40% | `--success` | `--text1` |
| Warning | `--warning-bg` | 1px `--warning` at 40% | `--warning` | `--text1` |
| Error | `--error-bg` | 1px `--error` at 40% | `--error` | `--text1` |

---

## 22. TOAST / NOTIFICATION

| Property | Value |
|----------|-------|
| Position | bottom, 16px above the tab bar |
| Max width | 350px |
| Background | `--surface3` |
| Text color | `--text1` |
| Radius | 14px |
| Padding | 12px 16px |
| Shadow | `0 8px 24px rgba(6, 4, 3, 0.6)` dark / `0 8px 24px rgba(58, 40, 20, 0.14)` light |
| Font | `Archivo`, `--body-sm` |
| Auto-dismiss | 3000ms |
| Animation | appears in one 90ms step, leaves in one step |
| Dismiss button | swipe down, or 44px "Deshacer" ghost action |
| Max stack | 1 |

### Semantic Variants

| Variant | Accent / Icon color |
|---------|-------------------|
| Neutral | `--text2` |
| Success | `--success` |
| Warning | `--warning` |
| Error | `--error` |

---

## 23. PROGRESS BAR

| Property | Value |
|----------|-------|
| Height | 6px |
| Track radius | 999px |
| Track background | `--surface3` |
| Fill color | `--accent` |
| Fill radius | 999px |
| Label position | above, right-aligned value |
| Label font | `Archivo`, `--caption`, `--text2` |
| Indeterminate animation | a 30% segment that jumps in 6 steps across the track |

### Semantic Fill Colors

| Variant | Fill |
|---------|------|
| Default | `--accent` |
| Success | `--success` |
| Warning | `--warning` |
| Error | `--error` |

---

## 24. SPINNER

| Property | Value |
|----------|-------|
| Size (small) | 16px |
| Size (medium) | 24px |
| Size (large) | 40px |
| Stroke width | 3px, round caps |
| Color | `--accent` |
| Track color | `--surface3` |
| Animation | 900ms rotation in `steps(8, end)` (a lighting desk ticking), static arc under reduced motion |

---

## 25. SKELETON

AMBIENT avoids shimmer skeletons. When content must reserve space, use static placeholders.

| Property | Value |
|----------|-------|
| Background | `--surface2` |
| Shimmer color | none (static) |
| Radius | Match target component radius |
| Animation | none |
| Animation duration | 0ms |

### Common Shapes

| Shape | Dimensions | Radius |
|-------|-----------|--------|
| Text line | 100% x 12px | 6px |
| Heading | 60% x 24px | 6px |
| Circle (avatar) | 40px | 50% |
| Rectangle (card) | 100% x 96px | 10px |
| Thumbnail | 80x156px (empty gel strip) | 10px |

---

## 26. ACCORDION

| Property | Value |
|----------|-------|
| Header height | 56px |
| Header padding | 0 16px |
| Header font | `Archivo`, `--body`, 600, `--text1` |
| Chevron size | 16px |
| Chevron color | `--text3` |
| Chevron rotation (open) | 180deg |
| Content padding | 0 16px 16px |
| Content font | `Archivo`, `--body`, `--text2` |
| Divider | 1px solid `--border` |
| Background | `--surface1` |
| Radius | 10px (group) |

### States

| State | Treatment |
|-------|-----------|
| **Closed** | Chevron pointing down, content hidden |
| **Open** | Chevron rotated 180deg, content visible |
| **Hover** | Header background `--surface2` |
| **Disabled** | Opacity 0.4, no interaction |
| **Focus** | `0 0 0 2px var(--background), 0 0 0 4px var(--accent)` |

---

## 27. PROJECTOR CHIP (product-specific)

Always visible in the top-right of product screens.

| State | Treatment |
|-------|-----------|
| Connected | `--projector-bg` + 1px `--projector` at 45%, Phosphor bold `projector-screen` icon + "HY320 conectado" in `--projector` |
| Searching | `--surface2` + 1px `--border-visible`, stepped spinner 16px + "Buscando HY320" in `--text2` |
| Lost | `--error-bg` + 1px `--error` at 40%, "Sin señal" in `--error` |

Height 32px, pill radius, label 12px 600 sentence case.

## 28. MAPPING CORNER HANDLE (product-specific)

| Property | Value |
|----------|-------|
| Hit area | 44px circle |
| Visual | 20px ring, 2px `--mapping`, `--mapping-bg` fill, crosshair center |
| Active | 28px ring, `--mapping` fill at 30%, coordinate readout above in JetBrains Mono 12px |
| Edges | 1.5px dashed `--mapping` at 60% between corners |
