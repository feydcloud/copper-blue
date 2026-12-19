# Copper Blue

Offline-first, dark-mode dumbbell and bodyweight workout tracker, built with Expo and TypeScript. No account and no server: your workouts stay on your phone.

## Download

Get the latest Android APK from [Releases](https://github.com/feydcloud/copper-blue/releases/latest). It is a universal APK, so the same file works on every supported phone.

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

1. Change `version` in `app.json`, for example to `1.1.0`.
2. Build the APK. This also raises `versionCode` in `app.json`.

   ```bash
   npx eas-cli@latest build -p android --profile preview
   ```

3. Commit and push the changes.
4. Download the APK from the build page, then publish it:

   ```bash
   gh release create v1.1.0 copper-blue-v1.1.0.apk --title "Copper Blue 1.1.0" --notes "What changed"
   ```

The original Google Stitch designs are in `_stitch_reference/`.
