import { useState } from 'react';
import { ClipboardCopy, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react';
import {
  buildCopyPromptBridge,
  generateWordCard,
  hasConfiguredAI,
  parseGeneratedWordPayload,
} from '../services/aiProvider';
import type { AppSettings, WordEntry } from '../types/vocab';

interface AddWordPanelProps {
  settings: AppSettings;
  existingWords: WordEntry[];
  onSaveNewWord: (word: WordEntry) => Promise<void>;
  onOpenSettings: () => void;
}

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function AddWordPanel({
  settings,
  existingWords,
  onSaveNewWord,
  onOpenSettings,
}: AddWordPanelProps) {
  const [wordInput, setWordInput] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('adjective');
  const [phonetic, setPhonetic] = useState('');
  const [meaning, setMeaning] = useState('');
  const [nuance, setNuance] = useState('');
  const [sentences, setSentences] = useState<string[]>(['']);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const [showBridge, setShowBridge] = useState(false);
  const [bridgePaste, setBridgePaste] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const aiReady = hasConfiguredAI(settings);
  const normalizedTarget = wordInput.trim().toLowerCase();
  const duplicateWord = normalizedTarget
    ? existingWords.find((w) => w.word.trim().toLowerCase() === normalizedTarget)
    : undefined;

  async function handleAutoGenerate() {
    const clean = wordInput.trim();
    if (!clean) {
      setErrorMsg('Type a word first (for example: "fabulous").');
      return;
    }

    setErrorMsg(null);
    setInfoMsg(null);
    setIsLoading(true);
    try {
      const { data, source } = await generateWordCard(clean, settings);
      setWordInput(data.word);
      setPartOfSpeech(data.partOfSpeech || 'word');
      setPhonetic(data.phonetic ?? '');
      setMeaning(data.meaning);
      setNuance(data.nuance ?? '');
      setSentences(data.sentences.length > 0 ? data.sentences : ['']);

      if (source === 'dictionary') {
        setInfoMsg(
          'Loaded definition from Free Dictionary. You can edit sentences below, or add a Gemini/OpenAI key in Settings for 6 tailored AI sentences.',
        );
      } else {
        setInfoMsg(
          `Generated meaning & ${data.sentences.length} practice sentences via ${
            source === 'gemini' ? 'Google Gemini' : 'OpenAI'
          }. Review or save below!`,
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate word details.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCopyBridgePrompt() {
    const clean = wordInput.trim();
    if (!clean) {
      setErrorMsg('Enter a word first so we can build its prompt.');
      return;
    }
    const prompt = buildCopyPromptBridge(clean);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setErrorMsg('Could not access clipboard—try copying manually.');
    }
  }

  function handleParseBridge() {
    setErrorMsg(null);
    try {
      const data = parseGeneratedWordPayload(bridgePaste, wordInput || 'word');
      setWordInput(data.word);
      setPartOfSpeech(data.partOfSpeech);
      setPhonetic(data.phonetic ?? '');
      setMeaning(data.meaning);
      setNuance(data.nuance ?? '');
      setSentences(data.sentences.length > 0 ? data.sentences : ['']);
      setBridgePaste('');
      setShowBridge(false);
      setInfoMsg('Parsed ChatGPT/Gemini response! Ready to save.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not parse pasted JSON.');
    }
  }

  function updateSentenceAt(index: number, value: string) {
    setSentences((prev) => prev.map((s, i) => (i === index ? value : s)));
  }

  function removeSentenceAt(index: number) {
    setSentences((prev) => (prev.length <= 1 ? [''] : prev.filter((_, i) => i !== index)));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanWord = wordInput.trim();
    const cleanMeaning = meaning.trim();
    const cleanSentences = sentences.map((s) => s.trim()).filter(Boolean);

    if (!cleanWord) {
      setErrorMsg('Please enter the word.');
      return;
    }
    if (!cleanMeaning) {
      setErrorMsg('Please enter or generate a meaning first.');
      return;
    }
    if (cleanSentences.length === 0) {
      setErrorMsg('Add at least one practice sentence.');
      return;
    }

    const entry: WordEntry = {
      id: makeId('word'),
      word: cleanWord,
      partOfSpeech: partOfSpeech.trim() || 'word',
      phonetic: phonetic.trim() || undefined,
      meaning: cleanMeaning,
      nuance: nuance.trim() || undefined,
      sentences: cleanSentences.map((text) => ({
        id: makeId('sent'),
        text,
        seenCount: 0,
      })),
      status: 'learning',
      createdAt: Date.now(),
      reviewCount: 0,
    };

    await onSaveNewWord(entry);
    setWordInput('');
    setPhonetic('');
    setMeaning('');
    setNuance('');
    setSentences(['']);
    setInfoMsg(`Saved "${cleanWord}" with ${cleanSentences.length} practice sentences to your deck!`);
  }

  return (
    <div className="stack-md">
      <section className="retro-card stack-md">
        <div className="row-between">
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.5rem' }}>
              Add a New Word
            </h2>
            <p className="muted" style={{ margin: '4px 0 0' }}>
              Type a word you learned and generate its meaning + practice sentences.
            </p>
          </div>
          {!aiReady && (
            <button type="button" className="retro-btn retro-btn--sm" onClick={onOpenSettings}>
              Connect AI Key
            </button>
          )}
        </div>

        {/* Word Lookup Row */}
        <div className="row-gap">
          <input
            id="new-word-input"
            name="vocab_word"
            type="search"
            inputMode="text"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="on"
            autoCapitalize="none"
            spellCheck={true}
            data-lpignore="true"
            data-1p-ignore="true"
            className="retro-input"
            style={{ flex: '1 1 210px', fontWeight: 600 }}
            placeholder="e.g., fabulous, candid, serendipity..."
            value={wordInput}
            onChange={(e) => setWordInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleAutoGenerate();
              }
            }}
          />
          <button
            type="button"
            className="retro-btn retro-btn--primary"
            onClick={handleAutoGenerate}
            disabled={isLoading}
          >
            <Sparkles size={17} />
            {isLoading
              ? 'Generating...'
              : aiReady
                ? 'AI Meaning & Sentences'
                : 'Lookup Dictionary'}
          </button>
        </div>

        {duplicateWord && (
          <div className="alert-banner">
            <strong>"{duplicateWord.word}"</strong> is already in your{' '}
            <strong>{duplicateWord.status === 'learned' ? 'Learned' : 'Practicing'}</strong> list.
          </div>
        )}

        {/* Zero-key Prompt Bridge */}
        <div className="row-between">
          <span className="mono-hint">
            {aiReady
              ? `Using ${settings.aiProvider === 'gemini' ? 'Google Gemini' : 'OpenAI'} direct browser API`
              : 'No API key set — using Free Dictionary + manual/prompt bridge'}
          </span>
          <button
            type="button"
            className="retro-btn retro-btn--sm"
            onClick={() => setShowBridge((v) => !v)}
          >
            <Wand2 size={14} />
            {showBridge ? 'Hide Prompt Bridge' : 'Use ChatGPT/Gemini Web'}
          </button>
        </div>

        {showBridge && (
          <div className="alert-banner stack-sm">
            <div className="row-between">
              <strong>Copy-Paste Prompt Bridge (Zero API Key)</strong>
              <button type="button" className="retro-btn retro-btn--sm" onClick={handleCopyBridgePrompt}>
                <ClipboardCopy size={14} />
                {copiedPrompt ? 'Copied!' : 'Copy Prompt'}
              </button>
            </div>
            <span className="muted">
              1) Copy the prompt, 2) paste it into ChatGPT or Gemini, 3) paste the JSON reply below:
            </span>
            <textarea
              className="retro-textarea"
              placeholder='Paste JSON response from ChatGPT or Gemini here...'
              value={bridgePaste}
              onChange={(e) => setBridgePaste(e.target.value)}
            />
            <div>
              <button
                type="button"
                className="retro-btn retro-btn--secondary retro-btn--sm"
                onClick={handleParseBridge}
                disabled={!bridgePaste.trim()}
              >
                Import Response into Card
              </button>
            </div>
          </div>
        )}

        {errorMsg && <div className="alert-banner alert-banner--error">{errorMsg}</div>}
        {infoMsg && <div className="alert-banner">{infoMsg}</div>}

        {/* Card Editor Form */}
        <form className="stack-md" autoComplete="off" onSubmit={handleSave}>
          <div className="row-gap">
            <div style={{ flex: '1 1 150px' }} className="stack-sm">
              <label className="mono-hint" htmlFor="pos-input">
                Part of Speech
              </label>
              <input
                id="pos-input"
                name="part_of_speech"
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={true}
                data-lpignore="true"
                className="retro-input"
                value={partOfSpeech}
                onChange={(e) => setPartOfSpeech(e.target.value)}
                placeholder="adjective, noun, verb..."
              />
            </div>
            <div style={{ flex: '1 1 150px' }} className="stack-sm">
              <label className="mono-hint" htmlFor="phonetic-input">
                Phonetic (optional)
              </label>
              <input
                id="phonetic-input"
                name="phonetic_ipa"
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                data-lpignore="true"
                className="retro-input"
                value={phonetic}
                onChange={(e) => setPhonetic(e.target.value)}
                placeholder="/ˈfæb.jə.ləs/"
              />
            </div>
          </div>

          <div className="stack-sm">
            <label className="mono-hint" htmlFor="meaning-input">
              Meaning
            </label>
            <textarea
              id="meaning-input"
              className="retro-textarea"
              style={{ minHeight: 68 }}
              autoComplete="off"
              autoCapitalize="sentences"
              spellCheck={true}
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              placeholder="Clear definition of the word..."
            />
          </div>

          <div className="stack-sm">
            <label className="mono-hint" htmlFor="nuance-input">
              Usage Note / Memory Tip (optional)
            </label>
            <input
              id="nuance-input"
              name="usage_note"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="sentences"
              spellCheck={true}
              data-lpignore="true"
              className="retro-input"
              value={nuance}
              onChange={(e) => setNuance(e.target.value)}
              placeholder="e.g., Warm and enthusiastic in everyday conversation"
            />
          </div>

          <div className="stack-sm">
            <div className="row-between">
              <span className="mono-hint">
                Practice Sentences ({sentences.filter((s) => s.trim()).length})
              </span>
              <button
                type="button"
                className="retro-btn retro-btn--sm"
                onClick={() => setSentences((prev) => [...prev, ''])}
              >
                <Plus size={14} />
                Add Sentence
              </button>
            </div>

            {sentences.map((sentence, idx) => (
              <div key={idx} className="row-gap" style={{ alignItems: 'center' }}>
                <textarea
                  rows={2}
                  className="retro-textarea"
                  style={{ flex: 1, minHeight: 54 }}
                  autoComplete="off"
                  autoCapitalize="sentences"
                  spellCheck={true}
                  value={sentence}
                  onChange={(e) => updateSentenceAt(idx, e.target.value)}
                  placeholder={`Practice sentence #${idx + 1}`}
                />
                <button
                  type="button"
                  className="retro-btn retro-btn--sm"
                  onClick={() => removeSentenceAt(idx)}
                  aria-label={`Remove sentence ${idx + 1}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>

          <button type="submit" className="retro-btn retro-btn--primary">
            <Plus size={18} />
            Save Word to Daily Deck
          </button>
        </form>
      </section>
    </div>
  );
}
