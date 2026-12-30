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

The result is `dist/lumen-<version>.apk`. The first build creates a signing key in `~/.lumen-signing`.
Back it up and never commit it: without it, installed apps can't be updated. Raise `version` and
`android.versionCode` in `app.json` for each release.

## Settings (`.env`, see `.env.example`)

`EXPO_PUBLIC_SUPPORT_EMAIL` receives reported answers. When empty, the Report button is hidden.

## Checks

```bash
npm run typecheck && npm run lint
```

The prompts in `src/api/prompts.ts` are copied from `../server/src/services/geminiService.js`.
