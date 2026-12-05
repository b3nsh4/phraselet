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
- **AI or Free Lookup:** Connect a **Google Gemini** (`gemini-3.5-flash-lite`) or **OpenAI** key in Settings to generate meanings and 6 practice sentences — or use the free built-in dictionary and ChatGPT/Gemini Prompt Bridge with zero setup.
- **No Back-to-Back Repeats:** Shuffled flashcards cycle through unseen words and fresh sentences each session.
- **Mark as Learned & 4 Retro Skins:** Retire mastered words to your Learned archive anytime, switch between **Tangerine**, **Matcha**, **Cobalt**, and **Amber CRT**, or export/clear storage in one tap.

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
