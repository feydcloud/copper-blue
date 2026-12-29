# Copper Blue

Offline-first, dark-mode dumbbell and bodyweight workout tracker for iOS and Android. Expo + TypeScript, no backend.

@AGENTS.md

## Commands
- Install: `npm install`
- Dev: `npx expo start`
- Add a package: `npx expo install <pkg>`
- Lint: `npx expo lint`
- Typecheck: `npx tsc --noEmit`
- Android APK: `npx eas-cli@latest build -p android --profile preview` (cloud build, needs an Expo login). 64-bit ARM phones only, set in `eas.json`; the production profile keeps every CPU type
- Tests: TODO, no test runner set up yet

## Layout
- `src/app/`: Expo Router routes only
- `src/screens/`: the screen bodies that routes render
- `src/components/`: shared UI
- `src/state/app-state.tsx`: `useApp()` (profile, theme, `run()` for writes) and `useQuery()` for reads
- `src/utils/`: formatting, haptics, back navigation, and `keep` and `useStable` for skipping renders
- `src/theme.ts`: neutral colors, the five accent themes and their glow, fonts, type, spacing and radius
- `src/motion.ts`: shared animation durations and easing
- `src/db/`: SQLite `schema.ts`, `seed.ts` and `helpers.ts` (every query and write)
- `_stitch_reference/`: original Google Stitch export. Read-only design reference, never imported by the app
- Entry point: `src/app/_layout.tsx`

## Conventions
- Dark theme only. Outfit is the only font, in three weights (300, 400, 500), with tabular numbers for stats.
- Where the Stitch files and the product brief disagree, the brief wins.
- The look: `violet-glow` is the default theme. A corner glow (`src/components/glow.tsx`) sits behind every screen, with see-through cards, round outlined buttons and thin outlined progress bars.
- `ArtCard` (wave art) marks the one standout card on a screen. `Gauge` is the dial, `StatTile` the small figure, three to a `StatRow`.
- `colors.card`, `panel`, `input` and `outline` are see-through. Anything floating over content uses `colors.raised` or `theme.glow.surface`.
- Muscle tab colors: secondary accent = worked today, primary accent = worked this week. Target chips: primary accent = primary, secondary accent = secondary.
- Sets auto-save, so there is no "finish workout" step. "Log Whole Workout" (Home and Log), the muscle tiles and "Log Sets" check off many open sets in one transaction, and each can be undone.
- Tapping a finished muscle tile takes back all sets of the exercises that count toward it, however they were logged. All tiles stay visible in a grid, because hidden ones made a workout look finished when it wasn't.
- Each exercise's sets collapse on the Log tab. Only the first unfinished exercise is open, so finishing one opens the next.
- Checking off a single set starts the rest timer (`restSeconds`, 0 = off). Logging many at once doesn't.
- Manual changes to the yearly day count are stored as an offset and never alter real logs.
- Weights are stored in kg and dates as local `YYYY-MM-DD`. Convert only for display.
- Database writes go through `write()` in `helpers.ts`. Never call an exported write helper inside it.
- Screens write through `run()` from `useApp()`. It reloads the data and shows errors in the toast.
- Accent colors come from `useApp().theme`, never hard-coded, so theme switching works.
- Today's unlogged plan lives in `active_draft`. Checked-off sets are in the workout tables, and `createTodaysDraft` merges the two.
- Motion uses the durations and easing in `src/motion.ts`. Animate transform and opacity only, except the width of a bar with nothing inside it. Tabs never slide.
- One tap should only redraw what it changes. `ExerciseCard`, `SetRow` and `MuscleTile` are `memo`, so give them unchanged objects and handlers from `useStable`, and update all state after a write at once. The theme, the toast message and the data version have their own contexts.
- `useQuery` results must be plain data (no Map or Set), because `keep` compares them as JSON.
- Card waves are one shared picture (`assets/images/waves.png`), and the gauge's arc is uncovered by rotating views. Don't add animated SVG or `boxShadow` to things that repeat.
- Buttons are `Tap`, which closes the keyboard first. Otherwise Android moves the focus to the next number box and opens it again.
- Read everything that changes together in one `useQuery`, and keep the old result on screen until the new one is ready. Never blank a section or remount a screen with `key` to load data, because the page visibly jumps.
- Everything must work with no network.

## Gotchas
- Use `react-native-body-highlighter` for the body diagram. `react-muscle-highlighter` has the same artwork but is web-only.
- The body diagram has no separate slug for lats (part of `upper-back`) or for front, side and rear delts (all `deltoids`).
- Android release builds are minified by R8 (`expo-build-properties` in `app.json`) and animated GIF and WebP support is off. Test a release build after adding a native package.
- `npm audit fix --force` can break Expo's version pins. Use `npx expo install --fix`.
- Parentheses in the folder name break ESLint's TypeScript import resolver, so lint skips `@/` imports. Typecheck covers them.
- `package.json` turns on Reanimated's `ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS`. With it, a button inside a view that Reanimated moves with `transform` can miss taps, so `Tap` uses the built-in `Animated`.
- `TabSlot` needs `flexBasis: 0`, or tab screens grow with their content and stop scrolling.
- Web is only a preview for testing. There, `metro.config.js` gives the body diagram plain SVG elements from `src/web/body-diagram-svg.tsx`, because `react-native-svg` fills the browser console with errors.

## Done means
- Lint and typecheck are clean, and the change was checked in the running app.
