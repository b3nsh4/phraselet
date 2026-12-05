# Phraselet

**Learn new words from your mobile or desktop — nothing leaves your device.**

**Live App:** [https://phraselet.netlify.app/](https://phraselet.netlify.app/)

Phraselet is a lightweight, 100% browser-based vocabulary flashcard app with a tactile neo-retro design. There is **no server, no account, and no login**. Your word deck, practice sentences, and API keys stay strictly on your own phone or computer.

---

## Screenshots

| Desktop View (`Amber CRT` skin) | Mobile View (`Cobalt Pop` skin) |
| :---: | :---: |
| <img src="./docs/screenshots/desktop-amber.png" alt="Phraselet desktop view in Amber CRT skin" width="600" /> | <img src="./docs/screenshots/mobile-white.png" alt="Phraselet mobile view in Cobalt Pop skin" width="230" /> |

---

## Why Phraselet?

- **100% Private & Browser-Only:** Everything runs locally inside your browser (IndexedDB + `localStorage`). Nothing is sent to any Phraselet backend — nothing leaves your phone.
- **AI Sentences or Free Dictionary:**
  - **Connect AI (Optional BYOK):** Paste your own **Google Gemini** (`gemini-3.5-flash-lite` default) or **OpenAI** API key in **Settings** to generate plain-English meanings, usage tips, and 6 varied practice sentences per word.
  - **Free Zero-Key Mode:** Don't have an API key? Use the built-in **Free Dictionary** lookup (`dictionaryapi.dev`) or the **Prompt Bridge** to copy-paste a tailored prompt into your regular ChatGPT or Gemini chat.
- **Random, Non-Repeating Flashcards:** Uses a shuffle-bag queue and least-seen sentence rotation so you don't see the exact same word or sentence back-to-back.
- **Two Study Modes:** Practice with **Word + Sentence** on the front, or switch to **Blank Recall (Cloze)** to test yourself before revealing the meaning.
- **Mark as Learned:** One tap retires mastered words from daily rotation into your searchable **Learned** archive (and you can restore them anytime).
- **4 Neo-Retro Skins:** Switch instantly between **Tangerine Cassette**, **Matcha Typewriter**, **Cobalt Pop**, and **Amber CRT**.
- **Portable JSON Backups & Reset:** Export/import your deck as JSON anytime, or clear local browser storage directly from **Settings**.

---

## Quick Start

### Option 1: Try It Live in Your Browser
Open **[https://phraselet.netlify.app/](https://phraselet.netlify.app/)** on your phone or desktop and click **Load 5 Starter Words** to test the flashcards right away.

### Option 2: Open the Single-File App Offline (Zero Setup)
Phraselet builds into a single self-contained HTML file (`dist/index.html`):
1. Download or copy `dist/index.html` to your phone or desktop.
2. Open it directly in your browser.
3. Click **Load 5 Starter Words** on the home screen to try it immediately, or head to **Add Word** / **Settings**.

### Option 3: Run Locally from Source
```bash
npm install
npm run dev
```

### Option 4: Build Single-File Bundle & Run Tests
```bash
npm test
npm run build
```

---

## Keyboard Shortcuts (Desktop)

- `Space` — Reveal / hide meaning
- `→` or `Enter` — Next card
- `L` — Mark current word as learned
- `S` — Show another practice sentence

---

## Tech Stack

- **React 19 + TypeScript + Vite** (`vite-plugin-singlefile` for zero-hosting distribution)
- **Browser Storage:** IndexedDB (`phraselet_db`) + `localStorage`
- **Testing:** Vitest
