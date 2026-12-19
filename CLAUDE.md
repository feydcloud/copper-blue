# Copper Blue

Offline-first, dark-mode dumbbell and bodyweight workout tracker for iOS and Android. Expo + TypeScript, no backend.

@AGENTS.md

## Commands
- Install: `npm install`
- Dev: `npx expo start`
- Add a package: `npx expo install <pkg>`
- Lint: `npx expo lint`
- Typecheck: `npx tsc --noEmit`
- Android APK: `npx eas-cli@latest build -p android --profile preview` (cloud build, needs an Expo login)
- Tests: TODO, no test runner set up yet

## Layout
- `src/app/`: Expo Router routes only
- `src/screens/`: the screen bodies that routes render
- `src/components/`: shared UI
- `src/state/app-state.tsx`: `useApp()` (profile, theme, `run()` for writes) and `useQuery()` for reads
- `src/utils/`: formatting, haptics and back navigation
- `src/theme.ts`: neutral colors, the four accent themes, fonts, type, spacing and radius
- `src/db/`: SQLite `schema.ts`, `seed.ts` and `helpers.ts` (every query and write)
- `_stitch_reference/`: original Google Stitch export. Read-only design reference, never imported by the app
- Entry point: `src/app/_layout.tsx`

## Conventions
- Dark theme only. Headings use Comfortaa, everything else Inter, with tabular numbers for stats.
- Where the Stitch files and the product brief disagree, the brief wins.
- Muscle tab colors: copper = worked today, blue = worked this week. Target chips: blue = primary, copper = secondary.
- The Log tab has no "Lock In Workout" button. Sets auto-save.
- Manual changes to the yearly day count are stored as an offset and never alter real logs.
- Weights are stored in kg and dates as local `YYYY-MM-DD`. Convert only for display.
- Database writes go through `write()` in `helpers.ts`. Never call an exported write helper inside it.
- Screens write through `run()` from `useApp()`. It reloads the data and shows errors in the toast.
- Accent colors come from `useApp().theme`, never hard-coded, so theme switching works.
- Today's unlogged plan lives in `active_draft`. Checked-off sets are in the workout tables, and `createTodaysDraft` merges the two.
- Everything must work with no network.

## Gotchas
- Use `react-native-body-highlighter` for the body diagram. `react-muscle-highlighter` has the same artwork but is web-only.
- The body diagram has no separate slug for lats (part of `upper-back`) or for front, side and rear delts (all `deltoids`).
- `npm audit fix --force` can break Expo's version pins. Use `npx expo install --fix`.
- Parentheses in the folder name break ESLint's TypeScript import resolver, so lint skips `@/` imports. Typecheck covers them.
- `TabSlot` needs `flexBasis: 0`, or tab screens grow with their content and stop scrolling.
- Web is only a preview for testing. There, `metro.config.js` gives the body diagram plain SVG elements from `src/web/body-diagram-svg.tsx`, because `react-native-svg` fills the browser console with errors.

## Done means
- Lint and typecheck are clean, and the change was checked in the running app.
