---
name: "Minimalist Minigames"
description: "Crisp, modern, airy design system with light and dark modes for a direct-access group minigame hub."
---

## Overview

Randomizer is a modern, minimalist web hub for quick group minigames—raffles, random number picks, Secret Santa, and future party utilities—built for instant play without sign-up friction. The interface pairs an airy gallery canvas with tactile pill-and-pebble surfaces, vibrant sky-blue (`#00A6F4`) accents, and Neo-Swiss typography so groups can pick a game and start in seconds on both desktop and mobile.

## Colors

The palette pairs a clean neutral canvas with a vibrant sky-blue (`#00A6F4` container / `#006495` accessible primary) for key actions and a charcoal ink secondary for grounded, high-contrast UI chrome.

- **Primary:** Sky Blue (`#006495` primary / `#00A6F4` primary-container) signals primary actions, active states, and featured game highlights.
- **Neutral Surfaces:** Layered off-white tones (`#F9F9F9` surface, `#FFFFFF` lowest container, `#F3F3F3` low container) create soft depth without heavy borders.
- **Secondary & Accent:** Charcoal slate (`#1F2937` accent, `#555F6F` secondary) and warm amber (`#8C5000` tertiary) anchor secondary actions, metadata, and badges.

```yaml
colors:
  accent: "#1F2937"
  on-accent: "#FFFFFF"
  success: "#15803D"
  on-success: "#FFFFFF"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  light:
    primary: "#006495"
    on-primary: "#FFFFFF"
    primary-container: "#00A6F4"
    on-primary-container: "#003856"
    secondary: "#555F6F"
    on-secondary: "#FFFFFF"
    secondary-container: "#D6E0F3"
    on-secondary-container: "#596373"
    tertiary: "#8C5000"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#E58607"
    on-tertiary-container: "#512B00"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F9F9F9"
    on-background: "#1A1C1C"
    surface: "#F9F9F9"
    surface-dim: "#DADADA"
    surface-bright: "#F9F9F9"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3F3"
    surface-container: "#EEEEEE"
    surface-container-high: "#E8E8E8"
    surface-container-highest: "#E2E2E2"
    on-surface: "#1A1C1C"
    surface-variant: "#DAE3EF"
    on-surface-variant: "#3E4851"
    outline: "#6E7882"
    outline-variant: "#BEC8D3"
    inverse-surface: "#2F3131"
    inverse-on-surface: "#F0F1F1"
    inverse-primary: "#90CDFF"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#90CDFF"
    on-primary: "#003450"
    primary-container: "#00A6F4"
    on-primary-container: "#003856"
    secondary: "#BDC7D9"
    on-secondary: "#27313F"
    secondary-container: "#404A59"
    on-secondary-container: "#AFB9CB"
    tertiary: "#FFB874"
    on-tertiary: "#4B2800"
    tertiary-container: "#E58607"
    on-tertiary-container: "#512B00"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#121414"
    on-background: "#E2E2E2"
    surface: "#121414"
    surface-dim: "#121414"
    surface-bright: "#38393A"
    surface-container-lowest: "#0C0F0F"
    surface-container-low: "#1A1C1C"
    surface-container: "#1E2020"
    surface-container-high: "#282A2B"
    surface-container-highest: "#333535"
    on-surface: "#E2E2E2"
    surface-variant: "#3E4851"
    on-surface-variant: "#BEC8D3"
    outline: "#88929C"
    outline-variant: "#3E4851"
    inverse-surface: "#E2E2E2"
    inverse-on-surface: "#2F3131"
    inverse-primary: "#006495"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

A Neo-Swiss Clean pairing: **Space Grotesk** for geometric, tight-tracked display and section headings; **Inter** for clean, legible body copy and UI labels; and **IBM Plex Mono** for tabular player counts, ranges, and random numbers.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Space Grotesk"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.15px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The layout uses a centered **Fixed-Max-Width Grid** (`1120px` max on desktop) with generous outer margins and an **Asymmetric Bento** arrangement for the game library. On mobile (`390px`), the bento collapses cleanly into a single-column stack with `16px` page margins. A strict `8px` base rhythm governs all spacing.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Light and dark modes

Both modes are first class. Dark mode is enabled by `<html data-theme="dark">` (set before first paint in `index.html`, toggled by `ThemeToggle`). Every color is consumed through a semantic token defined in `src/index.css` (`:root` and `[data-theme="dark"]`), so components never use raw hex values. The light-mode hex values and surfaces quoted in this document are the `:root` values; their `dark` counterparts replace them automatically. New UI must be checked in both modes, including contrast and focus visibility.

### Form placeholders

Placeholders use the semantic token `--placeholder` (`text-placeholder`), defined per theme in `src/index.css` as `on-surface-variant` at partial opacity: 78% in light mode and 60% in dark mode. Both reach at least 4.5:1 against the field background and stay clearly dimmer than typed text (`on-surface`). Never lower the opacity of typed values, labels or helper text, and never use raw colors or per-component opacity for placeholders: new fields get the token from the global `::placeholder` rule and from `src/components/ui/fieldStyles.js`.

## Elevation & Depth

Depth is achieved through **Tonal Layers** (`surface` → `surface-container-lowest` pure white cards) paired with ultra-soft ambient elevation rather than heavy borders. Cards sit cleanly on the `#F9F9F9` canvas with subtle diffused shadow (`0 4px 24px rgba(0,0,0,0.04)`) and lift slightly on hover.

## Shapes

A **Pill & Pebble** shape language: game cards use generous `24px` (`xl`) corners, secondary containers use `16px` (`lg`), and all interactive buttons, filter chips, and status pills use `9999px` (`full`) pill radii with zero harsh borders.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and tactile. Button presses and filter chip toggles respond within `120ms`, while card hover lifts ease smoothly over `220ms`. Only `transform`, `opacity`, and color properties animate, honoring `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  card-hover:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 260ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Friendly, warm, and direct Spanish ("Elige un juego y empieza en segundos"). Avoid technical jargon, arcade clichés, or filler marketing copy.
- **Capitalisation:** Sentence case for all headings, card titles, buttons, and filter chips ("Amigo secreto", "Sorteo de grupo", "Número aleatorio").
- **Button and action labels:** Action-first verbs ("Jugar ahora", "Abrir sorteo", "Elegir número", "Organizar intercambio").
- **Numbers & hints:** Use tabular monospace figures for player ranges and limits (`3–100 personas`, `1–1,000`).

## Components

Component implementations are the React components of this project. Reuse and extend them before creating new ones.

- **Button** → `src/components/ui/Button.jsx` — variants `primary`, `secondary`, `tonal`, `danger`, `ghost`; sizes `md`, `sm`, `icon`; renders a link when `to` is given
- **Card** → `src/components/ui/Card.jsx` — variants `default`, `elevated`
- **Chip** → `src/components/ui/Chip.jsx` — pill toggle with `aria-pressed`
- **Page frame** → `src/components/ui/GamePage.jsx` — back link, title, description and content
- **Icon** → `src/components/ui/Icon.jsx` — Material Symbols subset declared in `index.html`
- **Form fields** → `src/components/ui/fieldStyles.js` — shared HeroUI field class names
- **Typography** → type tokens in `src/index.css` (`text-display-lg`, `text-body-md`, `text-label-sm`, …) with `font-display`, `font-body`, `font-label`
