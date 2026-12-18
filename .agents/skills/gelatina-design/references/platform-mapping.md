# gelatina: Platform Mapping

AMBIENT is a web PWA (Vite + Three.js), so Section 1 is the production target. SwiftUI and Tailwind are provided for parity.

## 1. HTML / CSS / WEB

### Font Loading

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2/src/bold/style.css">
```

The `wdth` axis range is mandatory. Without `wdth,wght@62..125,...` in the URL, `font-stretch: 62%` silently renders at normal width. For an offline PWA, self-host the same variable file (`@fontsource-variable/archivo` ships the `wdth` axis) and precache it in the service worker.

### CSS Custom Properties: Primary Mode (dark)

```css
:root,
[data-theme="dark"] {
  /* Colors */
  --background: #120d0a;
  --bg: var(--background);
  --surface1: #1b1511;
  --surface2: #231b16;
  --surface3: #2b221c;
  --border: #2e251f;
  --border-visible: #463a31;
  --text1: #f4ede4;
  --text2: #b9ab9b;
  --text3: #8a7d70;
  --text4: #5e544b;
  --accent: #ffb000;
  --accent-press: #d99400;
  --accent-subtle: #2a1d06;
  --accent-fill: #ffb000;
  --on-accent: #120d0a;
  --success: #2bd4c4;
  --success-bg: #0b2a27;
  --warning: #ff8a1f;
  --warning-bg: #33190a;
  --error: #ff5a4a;
  --error-bg: #36120e;
  --projector: #2bd4c4;
  --projector-bg: #0b2a27;
  --live: #ff3b6b;
  --live-bg: #360d18;
  --mapping: #4a7dff;
  --mapping-bg: #0f1a38;

  /* Visual tints (one per gel) */
  --g01: #b48cff; --g02: #ff4a1c; --g03: #1fb6ff; --g04: #3dffa8;
  --g05: #ff2fd1; --g06: #ffd21f; --g07: #c23bff; --g08: #5b78ff;
  --g09: #9fb8ff; --g10: #ff9d2e; --g11: #e8c48a; --g12: #14e0d0;
  --g13: #8f7bff; --g14: #e0263a; --g15: #ff9ec4; --g16: #ff5f3a;
  --g17: #ff2a2a;

  /* Fonts */
  --font-display: "Archivo", "Archivo Narrow", "Arial Narrow", sans-serif-condensed, sans-serif;
  --font-body: "Archivo", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
  --stretch-display: 62%;
  --stretch-heading: 68%;
  --stretch-subheading: 75%;

  /* Type Scale */
  --text-display: 56px;
  --text-heading: 32px;
  --text-subheading: 20px;
  --text-body: 16px;
  --text-body-sm: 14px;
  --text-caption: 13px;
  --text-label: 12px;

  /* Spacing */
  --space-2xs: 4px;
  --space-xs: 8px;
  --space-sm: 12px;
  --space-md: 16px;
  --space-gutter: 20px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-2xl: 40px;
  --space-3xl: 64px;
  --space-4xl: 96px;

  /* Radii */
  --radius-element: 6px;
  --radius-cards: 10px;
  --radius-strip: 10px;
  --radius-buttons: 14px;
  --radius-buttons-sm: 14px;
  --radius-inputs: 14px;
  --radius-tags: 999px;
  --radius-modals: 22px;

  /* Motion */
  --ease-fast: steps(3, end);
  --ease-medium: steps(3, end);
  --ease-slow: steps(4, end);
  --duration-fast: 90ms;
  --duration-medium: 90ms;
  --duration-slow: 180ms;

  /* Shadows */
  --shadow-1: none;
  --shadow-2: 0 8px 24px rgba(6, 4, 3, 0.6);
  --shadow-3: 0 -16px 48px rgba(6, 4, 3, 0.75);

  /* Touch */
  --touch-min: 44px;
  --touch-primary: 52px;
}

.display { font-family: var(--font-display); font-stretch: var(--stretch-display); font-weight: 800; font-size: var(--text-display); line-height: 0.92; letter-spacing: -0.01em; }
.heading { font-family: var(--font-display); font-stretch: var(--stretch-heading); font-weight: 800; font-size: var(--text-heading); line-height: 1; }
.subheading { font-family: var(--font-display); font-stretch: var(--stretch-subheading); font-weight: 700; font-size: var(--text-subheading); line-height: 1.15; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

### Secondary Mode (light: previews only)

The product is dark-only, so the light palette is opt-in by class or attribute rather than following `prefers-color-scheme: light`. If a preview tool should follow the OS:

```css
@media (prefers-color-scheme: light) {
  :root.allow-light {
    --background: #f4ede4;
    --bg: var(--background);
    --surface1: #fbf7f1;
    --surface2: #ebe2d6;
    --surface3: #e1d6c7;
    --border: #d6c8b6;
    --border-visible: #c2b19d;
    --text1: #1b1511;
    --text2: #574a3e;
    --text3: #76685a;
    --text4: #a89a8a;
    --accent: #9a6500;
    --accent-press: #5e3e04;
    --accent-subtle: #fff0cc;
    --success: #0f8f84;
    --success-bg: #dcf7f3;
    --warning: #b35300;
    --warning-bg: #ffeedd;
    --error: #c4281a;
    --error-bg: #ffe7e3;
    --projector: #0f8f84;
    --projector-bg: #dcf7f3;
    --live: #c8103d;
    --live-bg: #ffe3ea;
    --mapping: #2a55c9;
    --mapping-bg: #e3eaff;
    --shadow-1: none;
    --shadow-2: 0 8px 24px rgba(58, 40, 20, 0.14);
    --shadow-3: 0 -12px 40px rgba(58, 40, 20, 0.18);
  }
}

/* Class-based toggle alternative */
[data-theme="light"] {
  --background: #f4ede4;
  --bg: var(--background);
  --surface1: #fbf7f1;
  --surface2: #ebe2d6;
  --surface3: #e1d6c7;
  --border: #d6c8b6;
  --border-visible: #c2b19d;
  --text1: #1b1511;
  --text2: #574a3e;
  --text3: #76685a;
  --text4: #a89a8a;
  --accent: #9a6500;
  --accent-press: #5e3e04;
  --accent-subtle: #fff0cc;
  --success: #0f8f84;
  --success-bg: #dcf7f3;
  --warning: #b35300;
  --warning-bg: #ffeedd;
  --error: #c4281a;
  --error-bg: #ffe7e3;
  --projector: #0f8f84;
  --projector-bg: #dcf7f3;
  --live: #c8103d;
  --live-bg: #ffe3ea;
  --mapping: #2a55c9;
  --mapping-bg: #e3eaff;
  --shadow-1: none;
  --shadow-2: 0 8px 24px rgba(58, 40, 20, 0.14);
  --shadow-3: 0 -12px 40px rgba(58, 40, 20, 0.18);
}
```

### Gel strip (reference implementation)

```html
<button class="gel" style="--gel: var(--g07)" aria-pressed="true">
  <span class="gel-hole"></span>
  <span class="gel-num">G-07</span>
  <span class="gel-name">Espiral Hipnótica</span>
</button>
```

```css
.gel {
  position: relative; width: 80px; height: 156px; padding: 12px 10px;
  display: flex; flex-direction: column; justify-content: space-between;
  border: 1px solid color-mix(in srgb, var(--gel) 60%, transparent);
  border-radius: var(--radius-strip);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--gel) 30%, transparent), color-mix(in srgb, var(--gel) 12%, transparent) 70%),
    var(--surface1);
  color: var(--text1); text-align: left; cursor: pointer;
  transition: box-shadow var(--duration-fast) var(--ease-fast);
}
.gel-hole { position: absolute; top: 12px; left: 50%; width: 10px; height: 10px; margin-left: -5px; border-radius: 50%; background: var(--background); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gel) 50%, transparent); }
.gel-num { margin-top: 20px; font-family: var(--font-display); font-stretch: 62%; font-weight: 800; font-size: 28px; line-height: 0.92; color: var(--gel); }
[data-theme="light"] .gel-num { color: color-mix(in srgb, var(--gel) 55%, var(--text1)); }
.gel-name { font: 600 13px/1.2 var(--font-body); font-stretch: 85%; hyphens: manual; }
.gel[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--background), 0 0 0 4px var(--accent); }
```

---

## 2. SWIFTUI / iOS

### Font Registration

Archivo and JetBrains Mono are not system fonts. Bundle `Archivo-VariableFont_wdth,wght.ttf` and `JetBrainsMono-Medium.ttf`, list them under `UIAppFonts` in Info.plist, and drive the width axis with a `UIFontDescriptor` variation attribute (`2003072104` is the `wdth` tag). If bundling is not possible, fall back to `.system(size:weight:).width(.compressed)` for display and SF Pro for body: it keeps the condensed hierarchy but loses the gel-swatch character.

### Color Extension

```swift
extension Color {
    init(hex: String) {
        let hex = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: hex).scanHexInt64(&int)
        let a, r, g, b: UInt64
        switch hex.count {
        case 6: (a, r, g, b) = (255, int >> 16, int >> 8 & 0xFF, int & 0xFF)
        case 8: (a, r, g, b) = (int >> 24, int >> 16 & 0xFF, int >> 8 & 0xFF, int & 0xFF)
        default: (a, r, g, b) = (255, 0, 0, 0)
        }
        self.init(
            .sRGB,
            red: Double(r) / 255,
            green: Double(g) / 255,
            blue: Double(b) / 255,
            opacity: Double(a) / 255
        )
    }
}

extension Color {
    // Primary mode (dark)
    static let gelBackground = Color(hex: "#120d0a")
    static let gelSurface1 = Color(hex: "#1b1511")
    static let gelSurface2 = Color(hex: "#231b16")
    static let gelSurface3 = Color(hex: "#2b221c")
    static let gelBorder = Color(hex: "#2e251f")
    static let gelBorderVisible = Color(hex: "#463a31")
    static let gelText1 = Color(hex: "#f4ede4")
    static let gelText2 = Color(hex: "#b9ab9b")
    static let gelText3 = Color(hex: "#8a7d70")
    static let gelText4 = Color(hex: "#5e544b")
    static let gelAccent = Color(hex: "#ffb000")
    static let gelAccentSubtle = Color(hex: "#2a1d06")
    static let gelOnAccent = Color(hex: "#120d0a")
    static let gelSuccess = Color(hex: "#2bd4c4")
    static let gelWarning = Color(hex: "#ff8a1f")
    static let gelError = Color(hex: "#ff5a4a")
    static let gelProjector = Color(hex: "#2bd4c4")
    static let gelLive = Color(hex: "#ff3b6b")
    static let gelMapping = Color(hex: "#4a7dff")
}
```

For automatic dark/light switching, use Asset Catalog (`Colors.xcassets`) with "Any, Dark" appearances instead of hardcoded hex values. The hex extension above is for prototyping or single-mode use.

### Font Extension

```swift
extension Font {
    static func gelDisplay(_ size: CGFloat, weight: Font.Weight = .heavy) -> Font {
        .custom("Archivo", size: size).weight(weight).width(.compressed)
    }
    static func gelBody(_ size: CGFloat, weight: Font.Weight = .regular) -> Font {
        .custom("Archivo", size: size).weight(weight)
    }
    static func gelMono(_ size: CGFloat, weight: Font.Weight = .medium) -> Font {
        .custom("JetBrains Mono", size: size).weight(weight)
    }

    static let gelDisplayLarge = gelDisplay(56, weight: .heavy)
    static let gelHeading = gelDisplay(32, weight: .heavy)
    static let gelSubheading = gelDisplay(20, weight: .bold)
    static let gelBodyText = gelBody(16)
    static let gelBodySmall = gelBody(14)
    static let gelCaption = gelBody(13, weight: .medium)
    static let gelLabel = gelBody(12, weight: .semibold)
    static let gelDataBody = gelMono(12)
}
```

### Spacing & Radius Constants

```swift
enum GelSpacing {
    static let xxs: CGFloat = 4
    static let xs: CGFloat = 8
    static let sm: CGFloat = 12
    static let md: CGFloat = 16
    static let gutter: CGFloat = 20
    static let lg: CGFloat = 24
    static let xl: CGFloat = 32
    static let xxl: CGFloat = 40
    static let xxxl: CGFloat = 64
    static let xxxxl: CGFloat = 96
}

enum GelRadius {
    static let element: CGFloat = 6
    static let cards: CGFloat = 10
    static let strip: CGFloat = 10
    static let buttons: CGFloat = 14
    static let buttonsSmall: CGFloat = 14
    static let inputs: CGFloat = 14
    static let tags: CGFloat = 999
    static let modals: CGFloat = 22
}
```

Use `RoundedRectangle(cornerRadius: GelRadius.strip, style: .continuous)` for strips and cards.

### Dark/Light Mode

The product forces dark: `.preferredColorScheme(.dark)` at the root. Use `@Environment(\.colorScheme)` only in preview canvases that render the light swatchbook. Stepped motion: `.animation(.linear(duration: 0.09), value:)` is the closest built-in; avoid `.spring` and `.easeInOut` on state changes.

---

## 3. REACT / TAILWIND

### tailwind.config.js

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        surface: {
          1: "var(--surface1)",
          2: "var(--surface2)",
          3: "var(--surface3)",
        },
        border: {
          DEFAULT: "var(--border)",
          visible: "var(--border-visible)",
        },
        text: {
          1: "var(--text1)",
          2: "var(--text2)",
          3: "var(--text3)",
          4: "var(--text4)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          subtle: "var(--accent-subtle)",
          fill: "var(--accent-fill)",
          on: "var(--on-accent)",
        },
        success: { DEFAULT: "var(--success)", bg: "var(--success-bg)" },
        warning: { DEFAULT: "var(--warning)", bg: "var(--warning-bg)" },
        error: { DEFAULT: "var(--error)", bg: "var(--error-bg)" },
        projector: { DEFAULT: "var(--projector)", bg: "var(--projector-bg)" },
        live: { DEFAULT: "var(--live)", bg: "var(--live-bg)" },
        mapping: { DEFAULT: "var(--mapping)", bg: "var(--mapping-bg)" },
      },
      fontFamily: {
        display: ["Archivo", "Archivo Narrow", "Arial Narrow", "sans-serif"],
        body: ["Archivo", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SF Mono", "Menlo", "monospace"],
      },
      fontSize: {
        display: ["56px", { lineHeight: "0.92", letterSpacing: "-0.01em" }],
        heading: ["32px", { lineHeight: "1", letterSpacing: "0em" }],
        subheading: ["20px", { lineHeight: "1.15", letterSpacing: "0em" }],
        body: ["16px", { lineHeight: "1.45", letterSpacing: "0em" }],
        "body-sm": ["14px", { lineHeight: "1.4", letterSpacing: "0em" }],
        caption: ["13px", { lineHeight: "1.35", letterSpacing: "0em" }],
        label: ["12px", { lineHeight: "1.2", letterSpacing: "0em" }],
      },
      spacing: {
        "2xs": "4px",
        xs: "8px",
        sm: "12px",
        md: "16px",
        gutter: "20px",
        lg: "24px",
        xl: "32px",
        "2xl": "40px",
        "3xl": "64px",
        "4xl": "96px",
      },
      borderRadius: {
        element: "6px",
        cards: "10px",
        strip: "10px",
        buttons: "14px",
        "buttons-sm": "14px",
        inputs: "14px",
        tags: "999px",
        modals: "22px",
      },
      transitionTimingFunction: {
        fast: "steps(3, end)",
        medium: "steps(3, end)",
        slow: "steps(4, end)",
      },
      transitionDuration: {
        fast: "90ms",
        medium: "90ms",
        slow: "180ms",
      },
      boxShadow: {
        1: "none",
        2: "var(--shadow-2)",
        3: "var(--shadow-3)",
      },
      minHeight: { touch: "44px", primary: "52px" },
    },
  },
  plugins: [
    ({ addUtilities }) =>
      addUtilities({
        ".stretch-display": { "font-stretch": "62%" },
        ".stretch-heading": { "font-stretch": "68%" },
        ".stretch-subheading": { "font-stretch": "75%" },
      }),
  ],
};
```

### Font Loading

Load fonts via the Google Fonts `<link>` tag in the HTML `<head>` (see Section 1) or, for the offline PWA, via `@fontsource` packages:

```bash
npm install @fontsource-variable/archivo @fontsource/jetbrains-mono
```

```js
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/jetbrains-mono/500.css";
```

The `wdth.css` entry is the one that includes the width axis; the default entry only ships weight.

### CSS Variables

Include the `:root` CSS custom properties from Section 1 in your global stylesheet (`globals.css` or `index.css`). The Tailwind config references these via `var(--token-name)`, so the light preview palette works by setting `data-theme="light"` on `<html>`.
