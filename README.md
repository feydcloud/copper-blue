# Copper Blue

Offline-first, dark-mode dumbbell and bodyweight workout tracker, built with Expo and TypeScript. No account and no server: your workouts stay on your phone.

![Home, workout log, sets, muscle map and history](docs/screenshots/showcase.png)

## Features

- **One-tap logging.** Log the whole workout, one muscle or one exercise with a single tap, and undo it just as fast.
- **Today and tomorrow.** Home shows today's workout and your progress, with tomorrow's plan one tap away.
- **Sets that remember.** Every set shows your last numbers. Edits save by themselves, and PRs get a badge as you log.
- **Rest timer.** Starts when you check off a set. Pick 1 to 3 minutes, or turn it off.
- **Muscle map.** Front and back views show what you worked today and this week, with a recovery estimate for each muscle.
- **History and stats.** A day, month and year calendar, streaks, volume, strength trend and a PR trophy shelf.
- **Your own setup.** Built-in and custom splits, your own exercises, dumbbells and bench angles, five color themes and a tab bar you can reorder.
- **AI coaching export.** Copies your last 28 days as a prompt for any AI assistant. Nothing is sent anywhere.

| Tomorrow's plan | Sets | Muscle map | History |
| --- | --- | --- | --- |
| <img src="docs/screenshots/tomorrow.png" width="200" alt="Tomorrow's workout on Home"> | <img src="docs/screenshots/sets.png" width="200" alt="Logging sets"> | <img src="docs/screenshots/muscles.png" width="200" alt="Muscle map"> | <img src="docs/screenshots/history.png" width="200" alt="History calendar"> |

The screenshots show demo data.

## Download

Get the latest Android APK from [Releases](https://github.com/feydcloud/copper-blue/releases/latest). It is for phones with a 64-bit ARM processor, which covers almost every recent Android phone. Older 32-bit phones can use [version 1.0.0](https://github.com/feydcloud/copper-blue/releases/tag/v1.0.0).

1. Open the link on your phone and download the `.apk` file.
2. Open it and allow installs from your browser if Android asks.

To update, install the new APK over the old one. Don't uninstall first, because that deletes your workouts.

## Run it from source

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `a` for an Android emulator.

## Release a new version

1. Change `version` in `app.json`, for example to `1.2.0`.
2. Build the APK. This also raises `versionCode` in `app.json`.

   ```bash
   npx eas-cli@latest build -p android --profile preview
   ```

3. Commit and push the changes.
4. Download the APK from the build page, then publish it:

   ```bash
   gh release create v1.2.0 copper-blue-v1.2.0.apk --title "Copper Blue 1.2.0" --notes "What changed"
   ```

The original Google Stitch designs are in `_stitch_reference/`.
