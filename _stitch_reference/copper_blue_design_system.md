---
name: "Copper Blue — Slate, Electric Blue & Warm Copper"
description: "A dark-mode mobile strength training design system built on deep cool slate (#0B0F14, #131922), electric slate blue (#3B82F6) primary accents, and warm copper (#C8754B) highlights with iOS San Francisco (SF Pro) UI typography, SF Mono tabular numerals, and New York serif editorial accents."
---

## Overview

Copper Blue is an offline-only mobile workout tracker with a refined, tactile dark-mode aesthetic. Deep cool slate surfaces (`#0B0F14` canvas, `#131922` elevated cards) eliminate glare while keeping every neutral strictly within the same cool slate hue. Electric slate blue (`#3B82F6`) drives primary actions, active navigation, and primary muscle focus, while warm copper (`#C8754B`) highlights PR trophies, secondary muscle volume, and key streaks with subtle tinted shadows.

## Colors

- **Background & Elevated Cards:** `#0B0F14` (`surface`) steps to `#131922` (`surface-container-low`) for cards, `#171F2B` (`surface-container`) for nested panels, `#1E2736` (`surface-container-high`) for inputs/chips, and `#2A3548` (`surface-container-highest`) for active steppers.
- **Electric Slate Blue (`#3B82F6`):** Primary CTAs, active navigation tab, selected muscles, and primary volume indicators.
- **Warm Copper (`#C8754B`):** PR trophy badges, secondary muscle volume, and copper highlights.
- **Complementary Semantic Accents:** Seafoam Teal (`#25BFAD`) for recovery readiness and active session sync; Mint Emerald (`#26C289`) for completed sets, streaks, and positive trends; Warm Amber (`#EE9800`) for fatigue/moderate recovery alerts; Slate Indigo (`#7C87F3`) for AI coaching and analytics highlights.

```yaml
colors:
  electric-blue: "#3B82F6"
  on-electric-blue: "#061224"
  warm-copper: "#C8754B"
  on-warm-copper: "#0B0F14"
  primary: "#3B82F6"
  primary-bright: "#60A5FA"
  on-primary: "#061224"
  primary-container: "#162C52"
  on-primary-container: "#DBEAFE"
  secondary: "#C8754B"
  on-secondary: "#0B0F14"
  secondary-container: "#3A2318"
  on-secondary-container: "#F6D3C1"
  tertiary: "#25BFAD"
  on-tertiary: "#00201C"
  tertiary-container: "#0B332E"
  on-tertiary-container: "#B4FFF1"
  success: "#26C289"
  on-success: "#002113"
  success-container: "#0B2E22"
  on-success-container: "#BEFFDB"
  warning: "#EE9800"
  on-warning: "#2A1700"
  warning-container: "#33220B"
  on-warning-container: "#FFEEDE"
  accent-indigo: "#7C87F3"
  on-accent-indigo: "#000767"
  accent-indigo-container: "#1B214A"
  on-accent-indigo-container: "#E0E0FF"
  surface: "#0B0F14"
  on-surface: "#F1F5F9"
  surface-container-low: "#131922"
  surface-container: "#171F2B"
  surface-container-high: "#1E2736"
  surface-container-highest: "#2A3548"
  on-surface-variant: "#94A3B8"
  outline: "#78859B"
  outline-variant: "#1E293B"
  error: "#EF4444"
  on-error: "#0B0F14"
  error-container: "#451A1A"
  on-error-container: "#FECACA"
```

## Typography

The **iOS San Francisco** system (`"SF Pro Display", -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`) powers all navigation titles, section headers, body copy, buttons, labels, and tabular numerals (`tabular-nums`) with tight iOS-style tracking (`-0.4px` on large display titles, `-0.2px` on section headers) and antialiased smoothing, while **New York** (`"New York", Georgia, serif`) is reserved for featured quote blocks and editorial accents.

```yaml
typography:
  display-lg:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif'
    fontSize: 34px
    fontWeight: 700
    lineHeight: 41px
    letterSpacing: -0.4px
  display-lg-mobile:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif'
    fontSize: 34px
    fontWeight: 700
    lineHeight: 41px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif'
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif'
    fontSize: 20px
    fontWeight: 700
    lineHeight: 25px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif'
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif'
    fontSize: 17px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.2px
  body-lg:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif'
    fontSize: 15px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif'
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif'
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif'
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.1px
  mono-lg:
    fontFamily: 'ui-monospace, "SF Mono", monospace'
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.2px
  mono-md:
    fontFamily: 'ui-monospace, "SF Mono", monospace'
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: 'ui-monospace, "SF Mono", monospace'
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0px
  editorial-serif:
    fontFamily: '"New York", Georgia, serif'
```

## Layout & Spacing

Mobile-first single-column layout (`390px` viewport, `min-h-[100svh]`, `overflow-x-hidden`) built on a strict `4px` base grid (`16px` page horizontal padding, `12px`–`16px` card gaps). Avoid unnecessary divider lines—use tonal spacing and subtle card surfaces instead. Keep buttons single-line (`whitespace-nowrap` where appropriate). The persistent 4-tab navigation bar (`Home`, `Muscle`, `History`, `Profile`) can be positioned at the bottom (default) or top via Profile settings.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on tonal cool-slate layering (`#0B0F14` → `#131922` → `#1E2736`) with minimal, low-contrast borders (`outline-variant`) and subtle tinted shadows on colored primary/copper elements (`shadow-lg shadow-primary/20`, `shadow-md shadow-secondary/20`).

## Shapes

Generous rounded corners (`16px` for cards, `12px` for inputs and split tiles, `8px` for steppers and heatmap cells, `9999px` for pills and primary CTAs).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Tactile, immediate feedback (`100ms` state changes, `220ms` surface transitions) animating only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Direct, focused, and encouraging.
- **Capitalisation:** Title Case for screen headers, exercise names, and primary CTAs; Sentence case for helper copy.
- **Numbers:** Always use `tabular-nums` for weights (`kg`), reps, PR badges, and analytics.

## Components

- `components/button.html` (`button-primary`, `button-secondary`, `button-icon`, `button-with-icon`)
- `components/card.html` (`card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`)
- `components/input-field.html` (`input-field-text`, `input-field-icon`)
- `components/stepper.html` (`stepper-standard`, `stepper-invalid`)
- `components/chip.html` (`chip-action`, `chip-input`, `chip-with-icon`)
- `components/tabs.html` (`tabs-horizontal`, `tabs-with-icon`)
