import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Palette,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { generateWordCard } from '../services/aiProvider';
import type {
  AIProvider,
  AppSettings,
  BackupPayload,
  DailyProgress,
  StudyMode,
  ThemeSkin,
  WordEntry,
} from '../types/vocab';

interface SettingsPanelProps {
  settings: AppSettings;
  words: WordEntry[];
  daily: DailyProgress;
  canInstallPWA: boolean;
  isPWAInstalled: boolean;
  onInstallPWA: () => Promise<void>;
  onUpdateSettings: (next: AppSettings) => void;
  onImportBackup: (payload: BackupPayload) => Promise<void>;
  onClearDeckOnly: () => Promise<void>;
  onResetAllData: () => Promise<void>;
}

const SKIN_OPTIONS: Array<{
  id: ThemeSkin;
  name: string;
  tagline: string;
  swatches: [string, string, string];
}> = [
  {
    id: 'tangerine',
    name: 'Tangerine Cassette',
    tagline: 'Warm cream paper & burnt orange',
    swatches: ['#FAF4E8', '#FF5A1F', '#FFD166'],
  },
  {
    id: 'matcha',
    name: 'Matcha Typewriter',
    tagline: 'Sage paper & forest green ink',
    swatches: ['#F3F5EC', '#2D6A4F', '#E9C46A'],
  },
  {
    id: 'cobalt',
    name: 'Cobalt Pop',
    tagline: 'Crisp white & electric blue',
    swatches: ['#F5F6FB', '#2563EB', '#FF4D6D'],
  },
  {
    id: 'amber',
    name: 'Amber CRT',
    tagline: 'Dark terminal & phosphor amber',
    swatches: ['#131312', '#FFB000', '#4ADE80'],
  },
  {
    id: 'slate',
    name: 'Slate Gray',
    tagline: 'Monochrome gray paper & charcoal',
    swatches: ['#ECEEF1', '#4B5563', '#D1D5DB'],
  },
];

export function SettingsPanel({
  settings,
  words,
  daily,
  canInstallPWA,
  isPWAInstalled,
  onInstallPWA,
  onUpdateSettings,
  onImportBackup,
  onClearDeckOnly,
  onResetAllData,
}: SettingsPanelProps) {
  const [showKey, setShowKey] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'deck' | 'all' | null>(null);
  const [clearing, setClearing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalSentences = words.reduce((acc, w) => acc + w.sentences.length, 0);
  const learnedCount = words.filter((w) => w.status === 'learned').length;

  function updateField<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
    onUpdateSettings({ ...settings, [key]: value });
  }

  async function handleTestAI() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await generateWordCard('vivid', settings);
      setTestResult(
        `Connected (${res.source})! Sample meaning for "vivid": ${res.data.meaning}`,
      );
    } catch (err) {
      setTestResult(err instanceof Error ? err.message : 'Connection check failed.');
    } finally {
      setTesting(false);
    }
  }

  function handleExport() {
    const payload: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      words,
      settings: {
        theme: settings.theme,
        dailyGoal: settings.dailyGoal,
        studyMode: settings.studyMode,
      },
      daily,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `phraselet-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupMsg(`Exported ${words.length} words (API keys excluded for safety).`);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      if (!Array.isArray(parsed.words)) {
        throw new Error('Invalid backup file: missing words array.');
      }
      await onImportBackup(parsed);
      setBackupMsg(`Imported ${parsed.words.length} words successfully!`);
    } catch (err) {
      setBackupMsg(err instanceof Error ? err.message : 'Failed to import backup.');
    } finally {
      e.target.value = '';
    }
  }

  async function handleConfirmedClear() {
    if (!confirmAction) return;
    setClearing(true);
    try {
      if (confirmAction === 'deck') {
        await onClearDeckOnly();
        setBackupMsg('Cleared all saved words, sentences, and daily streak. Skins & API keys kept.');
      } else {
        await onResetAllData();
        setTestResult(null);
        setBackupMsg('All local browser storage cleared and settings restored to default.');
      }
    } finally {
      setClearing(false);
      setConfirmAction(null);
    }
  }

  return (
    <div className="stack-md">
      {/* Skin Picker */}
      <section className="retro-card stack-md">
        <div className="row-gap">
          <Palette size={20} />
          <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.4rem' }}>
            Skins & Appearance
          </h2>
        </div>

        <div className="skin-grid">
          {SKIN_OPTIONS.map((skin) => (
            <button
              key={skin.id}
              type="button"
              className={`skin-option ${settings.theme === skin.id ? 'skin-option--active' : ''}`}
              onClick={() => updateField('theme', skin.id)}
            >
              <div className="skin-swatches">
                {skin.swatches.map((hex) => (
                  <span key={hex} className="skin-swatch" style={{ background: hex }} />
                ))}
              </div>
              <strong>{skin.name}</strong>
              <span className="mono-hint">{skin.tagline}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Study Preferences */}
      <section className="retro-card stack-md">
        <div className="row-gap">
          <SlidersHorizontal size={20} />
          <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.4rem' }}>
            Practice Preferences
          </h2>
        </div>

        <div className="row-between">
          <div>
            <strong>Flashcard Style</strong>
            <div className="mono-hint">Choose what appears on the front of each card</div>
          </div>
          <select
            className="retro-select"
            style={{ width: 210 }}
            value={settings.studyMode}
            onChange={(e) => updateField('studyMode', e.target.value as StudyMode)}
          >
            <option value="word_sentence">Word + Sentence</option>
            <option value="sentence_recall">Blank Recall (Cloze)</option>
          </select>
        </div>

        <div className="row-between">
          <div>
            <strong>Daily Review Target</strong>
            <div className="mono-hint">Cards per day to complete your goal</div>
          </div>
          <select
            className="retro-select"
            style={{ width: 130 }}
            value={settings.dailyGoal}
            onChange={(e) => updateField('dailyGoal', Number(e.target.value))}
          >
            {[5, 10, 15, 20, 30].map((n) => (
              <option key={n} value={n}>
                {n} cards
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* AI Connection */}
      <section className="retro-card stack-md">
        <div className="row-gap">
          <KeyRound size={20} />
          <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.4rem' }}>
            Browser AI Connection
          </h2>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          100% browser-only—your API key stays in your browser&apos;s local storage and talks directly to
          Google Gemini or OpenAI. Without a key, Phraselet uses Free Dictionary + manual entry.
        </p>

        <div className="stack-sm">
          <label className="mono-hint" htmlFor="ai-provider">
            AI Provider
          </label>
          <select
            id="ai-provider"
            className="retro-select"
            value={settings.aiProvider}
            onChange={(e) => updateField('aiProvider', e.target.value as AIProvider)}
          >
            <option value="gemini">Google Gemini (Direct API Key)</option>
            <option value="openai">OpenAI / ChatGPT API (Direct API Key)</option>
            <option value="none">None (Free Dictionary + Manual Entry)</option>
          </select>
        </div>

        {settings.aiProvider === 'gemini' && (
          <div className="stack-sm">
            <label className="mono-hint" htmlFor="gemini-key">
              Gemini API Key (from Google AI Studio)
            </label>
            <div className="row-gap">
              <input
                id="gemini-key"
                type={showKey ? 'text' : 'password'}
                autoComplete="new-password"
                data-lpignore="true"
                className="retro-input"
                style={{ flex: 1 }}
                placeholder="AIza..."
                value={settings.geminiApiKey}
                onChange={(e) => updateField('geminiApiKey', e.target.value)}
              />
              <button type="button" className="retro-btn" onClick={() => setShowKey((v) => !v)}>
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="mono-hint" style={{ lineHeight: 1.5 }}>
              Need a key? Go to{' '}
              <a
                href="https://aistudio.google.com/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--accent-primary)', fontWeight: 600 }}
              >
                aistudio.google.com/api-keys
              </a>{' '}
              → click <strong>Create API key</strong>, copy it, and paste it above.
            </div>
            <label className="mono-hint" htmlFor="gemini-model">
              Model
            </label>
            <input
              id="gemini-model"
              type="text"
              className="retro-input"
              placeholder="gemini-3.5-flash-lite"
              value={settings.geminiModel}
              onChange={(e) => updateField('geminiModel', e.target.value)}
            />
            <div className="row-gap">
              {['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen'].map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`retro-btn retro-btn--sm ${
                    settings.geminiModel === m ? 'retro-btn--primary' : ''
                  }`}
                  onClick={() => updateField('geminiModel', m)}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        )}

        {settings.aiProvider === 'openai' && (
          <div className="stack-sm">
            <label className="mono-hint" htmlFor="openai-key">
              OpenAI API Key
            </label>
            <div className="row-gap">
              <input
                id="openai-key"
                type={showKey ? 'text' : 'password'}
                autoComplete="new-password"
                data-lpignore="true"
                className="retro-input"
                style={{ flex: 1 }}
                placeholder="sk-..."
                value={settings.openaiApiKey}
                onChange={(e) => updateField('openaiApiKey', e.target.value)}
              />
              <button type="button" className="retro-btn" onClick={() => setShowKey((v) => !v)}>
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="mono-hint" style={{ lineHeight: 1.5 }}>
              Need a key? Generate one at{' '}
              <a
                href="https://platform.openai.com/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--accent-primary)', fontWeight: 600 }}
              >
                platform.openai.com/api-keys
              </a>{' '}
              and paste it above.
            </div>
            <label className="mono-hint" htmlFor="openai-model">
              Model
            </label>
            <input
              id="openai-model"
              type="text"
              className="retro-input"
              placeholder="gpt-6-luna"
              value={settings.openaiModel}
              onChange={(e) => updateField('openaiModel', e.target.value)}
            />
            <div className="row-gap">
              {['gpt-6-luna', 'gpt-6.2-sol'].map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`retro-btn retro-btn--sm ${
                    settings.openaiModel === m ? 'retro-btn--primary' : ''
                  }`}
                  onClick={() => updateField('openaiModel', m)}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="row-gap">
          <button
            type="button"
            className="retro-btn retro-btn--secondary"
            onClick={handleTestAI}
            disabled={testing}
          >
            {testing ? 'Testing...' : 'Test Lookup / AI'}
          </button>
        </div>

        {testResult && <div className="alert-banner">{testResult}</div>}
      </section>

      {/* Backup & Clear Storage */}
      <section className="retro-card stack-md">
        <div className="row-gap">
          <Database size={20} />
          <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.4rem' }}>
            Backup & Local Storage
          </h2>
        </div>

        <div className="alert-banner row-between">
          <span className="mono-hint">
            Stored in browser: <strong>{words.length}</strong> words ({learnedCount} learned) ·{' '}
            <strong>{totalSentences}</strong> sentences · <strong>{daily.streak}d</strong> streak
          </span>
        </div>

        <div className="row-gap">
          <button type="button" className="retro-btn" onClick={handleExport}>
            <Download size={16} />
            Export Deck JSON
          </button>
          <button
            type="button"
            className="retro-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} />
            Import Deck JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
        </div>

        <div
          style={{
            borderTop: '2px dashed var(--border-color)',
            paddingTop: 14,
          }}
          className="stack-sm"
        >
          <strong>Clear Browser Storage</strong>
          <span className="muted">
            Export a JSON backup first if you want to keep your words.
          </span>

          {confirmAction ? (
            <div className="alert-banner alert-banner--error stack-sm">
              <div className="row-gap">
                <AlertTriangle size={17} />
                <strong>
                  {confirmAction === 'deck'
                    ? 'Clear all words, sentences, and daily progress?'
                    : 'Reset ALL storage including skins, API keys, and word deck?'}
                </strong>
              </div>
              <div className="row-gap">
                <button
                  type="button"
                  className="retro-btn retro-btn--primary retro-btn--sm"
                  onClick={() => void handleConfirmedClear()}
                  disabled={clearing}
                >
                  {clearing
                    ? 'Clearing...'
                    : confirmAction === 'deck'
                      ? 'Yes, Clear Words & Progress'
                      : 'Yes, Reset Everything'}
                </button>
                <button
                  type="button"
                  className="retro-btn retro-btn--sm"
                  onClick={() => setConfirmAction(null)}
                  disabled={clearing}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="row-gap">
              <button
                type="button"
                className="retro-btn retro-btn--sm"
                onClick={() => {
                  setBackupMsg(null);
                  setConfirmAction('deck');
                }}
              >
                <Trash2 size={15} />
                Clear Words & Progress
              </button>
              <button
                type="button"
                className="retro-btn retro-btn--sm"
                onClick={() => {
                  setBackupMsg(null);
                  setConfirmAction('all');
                }}
              >
                <Trash2 size={15} />
                Reset All Storage
              </button>
            </div>
          )}
        </div>

        {backupMsg && <div className="alert-banner">{backupMsg}</div>}
      </section>

      {/* Installable PWA */}
      <section className="retro-card stack-md">
        <div className="row-gap">
          <Smartphone size={20} />
          <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.4rem' }}>
            Install as App (PWA)
          </h2>
        </div>

        {isPWAInstalled ? (
          <div className="alert-banner">
            Phraselet is running as an installed app on your device.
          </div>
        ) : canInstallPWA ? (
          <div className="row-between">
            <span className="muted">
              Install Phraselet to your home screen or desktop for offline access.
            </span>
            <button
              type="button"
              className="retro-btn retro-btn--primary"
              onClick={() => void onInstallPWA()}
            >
              <Download size={16} />
              Install Phraselet
            </button>
          </div>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            Open <strong>phraselet.netlify.app</strong> in Chrome/Edge and choose{' '}
            <strong>Install App</strong> from the address bar, or in Safari on iPhone/iPad tap{' '}
            <strong>Share → Add to Home Screen</strong>.
          </p>
        )}
      </section>
    </div>
  );
}
