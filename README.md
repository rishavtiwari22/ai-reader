# Lumen — AI Screen & Book Reader

Capture anything on your laptop screen or scan book pages, extract the text with Google Gemini, review and edit it, then chat with an AI assistant that answers **only from that content**.

- **Screen capture**: share an entire screen, a window or a browser tab (`getDisplayMedia`). Click **Capture & extract** as often as you like, and stop sharing at any time.
- **Book scanner**: upload JPG/PNG/WEBP pages (drag & drop, up to 10 at once) or photograph pages with the device camera.
- **Text extraction**: Gemini vision transcribes each image to Markdown and keeps headings, paragraphs, lists, tables and code. Unclear words are marked `[illegible]`, and every image gets a readability rating.
- **Editable text**: review, correct, paste or preview the text before sending it to the AI.
- **Contextual chat**: summaries, key points, simple explanations, code walkthroughs, MCQs, difficult words, examples, and follow-up questions. If the content doesn't answer a question, the assistant says so.
- **Sessions**: each session keeps its text and chat in your browser (localStorage). Previous sessions are listed in the sidebar.
- **Bring your own key**: each user adds their own Gemini API key in the app. It's kept only in their browser.
- Light, dark and system themes, responsive layout, and loading and error states throughout.

---

## 📱 Using it on a phone

On screens narrower than 768px the app switches to a **phone layout** built for one-handed use:

1. Tap **Scan a page**. A full-screen camera opens inside the app (or the phone's camera app when the page isn't served over HTTPS).
2. Tap the shutter. Everything else happens automatically: the text is extracted, sent to the AI, and an answer appears. There's nothing more to tap.
3. Follow-ups are one tap away in the bottom bar (*Summarize*, *Key points*, *MCQs*, …). The 📷 button adds another page, and the AI context updates by itself.

- **After scanning, automatically**: choose *Explain simply* (default), *Summarize*, *Key points* or *Just read text*, either on the home screen or in Settings.
- **Listen**: every answer has a *Listen* button. Turn on *Read answers aloud* in Settings to hear new answers without touching the phone. Some phones (iOS especially) only allow speech after you've tapped once on the page.
- **Natural voice**: answers are read with [Piper](https://github.com/rhasspy/piper) neural TTS from the [`speech-to-speech`](https://www.npmjs.com/package/speech-to-speech) package (AGPL-3.0). It runs in the browser. The first *Listen* downloads the voice (~60 MB) and engine (~9 MB); after that it is cached and works offline. Generation is slow at the start of a session (often 20–40 s before the first word on a laptop; phones can be slower) because the library has a large fixed cost per call. The app reduces this by loading the voice while the AI is thinking and by speaking in a few large chunks. The voice is English only, so non-English text (e.g. Hindi) is read by the device voice. *Settings → Voice → Device (basic)* switches back to the built-in browser voice: instant, but robotic.
- **View & edit text** opens a full-screen editor. Saving updates what the AI uses.
- Photos are resized and compressed on the phone before upload (EXIF rotation is respected, and HEIC is converted where the browser can decode it), so they upload quickly over mobile data.
- **Nothing gets lost.** Photos, text and chat are saved on the phone (IndexedDB + localStorage) and saved again the moment the app goes to the background. If the phone reloads the page anyway (low memory, switching apps), the photos come back, an unfinished page read restarts by itself, and an unanswered question is asked again.
- Add to the home screen (Share → *Add to Home Screen* / browser menu → *Install*) for a full-screen, app-like experience.

### Open it on your phone during development

```bash
npm run dev:phone             # API + web app on your Wi-Fi, over HTTPS, in "phone mode"
```

Vite prints a `Network:` URL such as `https://192.168.1.20:5173`. Open it on a phone on the same Wi-Fi.

- The certificate is self-signed, so the browser shows a warning the first time. Choose **Advanced → Proceed** (Chrome) or **Show Details → visit this website** (Safari). HTTPS is what allows the in-app camera.
- **Use `dev:phone`, not `dev`, on a phone.** Normal dev mode keeps a live-reload connection to the page. Phones drop it when the browser goes to the background (for example while the camera is open), and Vite then **reloads the page**, which used to wipe the photo you had just taken. Phone mode turns that connection off (`server.ws: false`), so code changes need a manual refresh instead.
- `dev` and `dev:phone` can run at the same time (they use different Vite modes). Pass `-- --port 5174` if 5173 is taken.

> Speed: most of the wait is Gemini's free-tier queue (from about 1 s up to about 20 s per request). The server allows each request up to `GEMINI_TIMEOUT_SECONDS` (40 s by default) with one quick retry, then shows a "try again" message. The SDK default would retry 5 times with up to 60 s between attempts.

---

## Android app

[`mobile/`](mobile/README.md) is a native Android version. It needs no server: it calls Gemini straight from the phone with each user's own key.

---

## Project structure

```
ai-reader/
├── package.json            # root scripts: run server + client together
├── server/                 # Node.js + Express + Google Gen AI SDK
│   ├── .env.example
│   └── src/
│       ├── index.js            # starts the HTTP server
│       ├── app.js              # express app, middleware, routes
│       ├── config/index.js     # env-driven configuration
│       ├── routes/             # health, extract-text, chat
│       ├── services/geminiService.js   # all Gemini calls + prompts
│       ├── middleware/         # upload validation (multer), errors
│       └── utils/              # image signature check, concurrency
└── client/                 # React + Vite + TypeScript + Tailwind CSS v4 + Lucide
    ├── .env.example
    └── src/
        ├── api/                # fetch wrapper + typed API calls (no UI code)
        ├── store/              # session state (reducer + context + persistence)
        ├── hooks/              # screen capture, camera, extraction, chat, theme, health
        ├── components/
        │   ├── layout/         # Sidebar
        │   ├── workspace/      # StartScreen, ScreenCapturePanel, BookScannerPanel,
        │   │                   # CameraModal, ImageStrip, ExtractedTextEditor
        │   ├── mobile/         # phone layout: MobileApp, MobileHome, ContentCard,
        │   │                   # MobileDock, TextSheet, AutoActionPicker
        │   ├── chat/           # ChatPanel, ChatMessageItem, ChatInput, suggestions
        │   ├── settings/       # SettingsModal
        │   └── ui/             # Button, Modal, Banner, Markdown, CopyButton, Spinner
        └── utils/              # image encoding/validation, text helpers
```

The React app never talks to Gemini directly; all AI calls go through the server's `/api/*` routes. No key is ever bundled into the frontend.

### API keys: each user brings their own

- When the app opens without a saved key, it asks the user to paste their **own Gemini API key**, with steps to get one free from Google AI Studio. The key is checked (`POST /api/verify-key`, which uses no generation quota) and then saved in **that browser's localStorage**. It can be replaced or removed any time in **Settings → Your Gemini API key**.
- Each request sends the key in an `X-Gemini-Api-Key` header. The server uses it for that request only: it is never stored, and never logged.
- `GEMINI_API_KEY` in `server/.env` is now **optional**. It acts as a shared fallback for users who haven't added a key. Leave it empty to make everyone use their own.
- Security notes: any script running on the page can read localStorage, so serve the app over **HTTPS** in production, and remove your key on shared devices. Classic (`AIza…`) and newer (`AQ.…`) key formats are both accepted.

---

## Setup

**Requirements:** Node.js 22.9 or newer. Each user needs a Gemini API key (free from [Google AI Studio](https://aistudio.google.com/apikey)) and adds it in the app.

```bash
cd ai-reader
npm run install:all           # installs root, server and client dependencies

cp server/.env.example server/.env
# optional: set a shared GEMINI_API_KEY; otherwise each user adds their own key in the app

npm run dev                   # starts API on :5050 and the web app on :5173
```

Open **http://localhost:5173**. Screen and camera capture need `localhost` or HTTPS.

To run them separately:

```bash
cd server && npm run dev      # http://localhost:5050
cd client && npm run dev      # http://localhost:5173 (proxies /api to :5050)
```

### Environment variables

`server/.env`

| Variable | Default | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | — | *Optional* shared key, used only for users who haven't added their own in the app. |
| `GEMINI_EXTRACT_MODEL` | `gemini-3.1-flash-lite` | Model used to read images. |
| `GEMINI_CHAT_MODEL` | `gemini-3.1-flash-lite` | Model used to answer questions. |
| `GEMINI_TIMEOUT_SECONDS` | `40` | Max wait for one Gemini request (one quick retry is allowed). |
| `PORT` | `5050` | API port. |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed browser origin(s), comma-separated (`*` for any). |
| `MAX_FILE_SIZE_MB` | `10` | Max size per uploaded image. |
| `MAX_FILES_PER_REQUEST` | `10` | Max images per extraction request. |

> **Choosing a model:** `gemini-3.1-flash-lite` has the most generous free-tier daily quota. `gemini-3.8-flash` reads difficult pages and handwriting better, but its free tier allows only about 20 requests a day. Every extracted image and every chat message is one request. Free-tier limits change often, so check your project's current limits on AI Studio's *Rate limits* page.

`client/.env` (optional)

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Backend URL when the frontend is hosted separately. Leave empty in development. |
| `API_PROXY_TARGET` | Where the Vite dev server proxies `/api` (default `http://localhost:5050`). |

---

## API

### `GET /api/health`
```json
{ "status": "ok", "geminiConfigured": true,
  "models": { "extract": "gemini-3.1-flash-lite", "chat": "gemini-3.1-flash-lite" },
  "limits": { "maxFileSizeMB": 10, "maxFiles": 10, "allowedTypes": ["image/jpeg","image/png","image/webp"] } }
```

### `POST /api/verify-key`
Header `X-Gemini-Api-Key: <key>` → `{ "valid": true, "model": "gemini-3.1-flash-lite" }`, or `401 GEMINI_AUTH_FAILED`.

All AI endpoints accept the optional `X-Gemini-Api-Key` header. Without it, the server's own key is used. If neither exists they return `401 GEMINI_KEY_REQUIRED`.

### `POST /api/extract-text`
`multipart/form-data` with `images` (one or more files) and `source` (`screen` or `document`).

```json
{
  "pages": [
    { "index": 0, "filename": "page1.jpg", "text": "# Chapter 3 …", "quality": "good", "notes": "" }
  ],
  "text": "# Chapter 3 …"
}
```
`quality` is `good | partial | poor | none`. If some pages fail, the failed pages carry an `error` and the rest still succeed. If every page fails, the real error is returned with its HTTP status.

Validation: JPG/PNG/WEBP only (checked against the file's actual bytes, not just its declared type), size and count limits, with clear error messages.

### `POST /api/chat`
```json
{
  "content": "…extracted text…",
  "history": [{ "role": "user", "content": "Summarize this page" }, { "role": "assistant", "content": "…" }],
  "question": "What gas is released?"
}
```
→ `{ "answer": "…markdown…" }`

### Errors
Every error has the form `{ "error": { "code": "GEMINI_RATE_LIMITED", "message": "…" } }`. Common codes: `GEMINI_KEY_REQUIRED` (401), `INVALID_API_KEY` (400), `GEMINI_RATE_LIMITED` (429), `GEMINI_AUTH_FAILED` (401), `GEMINI_MODEL_NOT_FOUND` (502), `GEMINI_TIMEOUT` (504), `UNSUPPORTED_FILE_TYPE` (415), `LIMIT_FILE_SIZE` (413).

---

## How it works

1. Pick **Screen capture** or **Book scanner**.
2. Capture a screenshot, take a photo, or upload images. Screenshots are encoded as JPEG in the browser, with the longest edge capped at 3200px. Oversized uploads are compressed automatically.
3. The image is posted to `/api/extract-text`. The server checks it and sends it to Gemini with a transcription prompt and a JSON response schema.
4. The extracted Markdown is appended to the session's editable text.
5. **Send to AI** stores a snapshot of the text as the session's AI context. If you edit the text afterwards, the app offers **Update AI context**.
6. Questions go to `/api/chat` along with the context and the conversation history. The system prompt limits answers to the captured content, and text inside the content is never treated as instructions.

## Notes & limitations

- Captured images stay in memory and are not saved. After a reload, a session keeps its text and chat but not its images.
- Screen capture works on desktop Chrome, Edge, Firefox and Safari, but not in mobile browsers. Use the Book scanner there.
- Answers are returned whole rather than streamed.

## Production build

```bash
npm run build                 # builds client/dist
npm start                     # runs the API (serve client/dist from any static host)
```
Set `VITE_API_BASE_URL` at build time and `CORS_ORIGIN` on the server when the frontend and API are on different origins.
