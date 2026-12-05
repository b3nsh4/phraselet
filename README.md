# Phraselet

**Learn words from your mobile or desktop — nothing leaves your device.**

**[Try Live App → phraselet.netlify.app](https://phraselet.netlify.app/)**

A fast, browser-only vocabulary flashcard app with a neo-retro feel. No servers, no accounts, no tracking — your words, sentences, and keys stay right on your phone or computer.

---

## Preview

| Desktop (`Amber CRT`) | Mobile (`Cobalt Pop`) |
| :---: | :---: |
| <img src="./docs/screenshots/desktop-amber.png" alt="Phraselet desktop view" width="640" /> | <img src="./docs/screenshots/mobile-white.png" alt="Phraselet mobile view" width="215" /> |

---

## Built for Daily Practice

- **100% Local & Private:** Runs completely inside your browser (`IndexedDB` + `localStorage`). Nothing leaves your phone.
- **Installable PWA (Offline Ready):** Install Phraselet to your phone's home screen or desktop directly from [phraselet.netlify.app](https://phraselet.netlify.app/) — works offline after first load.
- **Full Control Over Browser Data:** All your words, progress, and keys live strictly in browser storage — export a JSON backup or clear your deck / reset everything anytime from **Settings**.
- **No Back-to-Back Repeats:** Shuffled flashcards cycle through unseen words and fresh sentences each session.
- **Mark as Learned & 5 Retro Skins:** Retire mastered words to your Learned archive anytime and switch between **Tangerine**, **Matcha**, **Cobalt**, **Amber CRT**, and **Slate Gray**.

### Free Version & AI Providers

- **Free Version (Zero Setup):** Out of the box, Phraselet uses the public **[Free Dictionary API](https://dictionaryapi.dev/)** (`api.dictionaryapi.dev`) to fetch meanings, phonetics, and dictionary examples — plus a **Prompt Bridge** for ChatGPT/Gemini web and full manual editing.
- **Connect AI Providers (Optional BYOK):** Want 6 tailored practice sentences generated automatically? Connect your own API key directly in **Settings** (stored only in your browser):
  - **Google Gemini:** `gemini-3.5-flash-lite` *(default)*, `gemini-3.8-flash`, `gemini-4-hydrogen`, or custom model ID
  - **OpenAI:** `gpt-6-luna` *(default)*, `gpt-6.2-sol`, or custom model ID

---

## Quick Start

- **Live in browser:** Open [phraselet.netlify.app](https://phraselet.netlify.app/) and click **Load 5 Starter Words** to try it right away.
- **Offline single file:** Download `dist/index.html` and open it directly in any browser — no server required.
- **Run locally:**
  ```bash
  npm install && npm run dev
  ```
- **Test & build:**
  ```bash
  npm test && npm run build
  ```

---

<details>
<summary><strong>Keyboard Shortcuts & Stack</strong></summary>

- **Shortcuts:** `Space` reveal meaning · `→` / `Enter` next card · `L` mark learned · `S` swap sentence
- **Stack:** React 19, TypeScript, Vite (`vite-plugin-singlefile`), Vitest, IndexedDB

</details>
