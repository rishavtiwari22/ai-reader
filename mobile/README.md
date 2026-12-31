# Lumen for Android

Native Android version of Lumen (Expo SDK 58, React Native, TypeScript, Expo Router).

Scan pages, pick photos or PDFs (up to 20 MB each), get the text and an automatic answer, ask follow-up questions, listen to answers,
and come back to saved sessions.

**There is no server.** The app calls Google Gemini straight from the phone, with each user's own free
API key from [Google AI Studio](https://aistudio.google.com/apikey). The key is encrypted on the phone,
and sessions, photos and PDFs stay there (they are sent only to Gemini, to be read). Never build a shared key into the app: anyone can take it out
of an APK.

## Run it in development

```bash
npm install
npx expo start
```

- **Emulator:** start one from Android Studio, then press `a`.
- **Phone:** install Expo Go, join the same Wi-Fi as the computer, and scan the QR code.

## Build an APK

Needs a Mac with Android Studio (for the Android SDK and Java).

```bash
npm run build:apk
```

The result is `dist/lumen-<version>.apk`, signed with the key in `~/.lumen-signing`. Keep a private
backup of that folder and never commit it. The build stops if the key is missing or a different one.

## Release an update

1. In `app.json`, raise `version` (e.g. `1.0.1`) and add 1 to `android.versionCode`.
2. Run `npm run build:apk`.
3. Upload the APK to a new GitHub Release.

People open the new APK and tap **Update**. Their API key and sessions stay. They should not uninstall
the old app first: that deletes both.

## Settings (`.env`, see `.env.example`)

`EXPO_PUBLIC_SUPPORT_EMAIL` receives reported answers. When empty, the Report button is hidden.

## Checks

```bash
npm run typecheck && npm run lint
```

The prompts in `src/api/prompts.ts` are copied from `../server/src/services/geminiService.js`.
