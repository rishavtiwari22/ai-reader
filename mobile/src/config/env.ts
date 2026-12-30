const GOOGLE = 'https://generativelanguage.googleapis.com';

/** Development only: a stand-in for Gemini, so the app can be tested without a key. */
export const GEMINI_URL = (__DEV__ && process.env.EXPO_PUBLIC_FAKE_GEMINI_URL) || GOOGLE;

/** Where "Report" sends a bad answer. Without it, the Report button is hidden. */
export const SUPPORT_EMAIL = (process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? '').trim();
