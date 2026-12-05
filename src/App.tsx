import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookMarked, Download, Flame, Layers, PlusCircle, Settings } from 'lucide-react';
import { AddWordPanel } from './components/AddWordPanel';
import { ReviewStage } from './components/ReviewStage';
import { SettingsPanel } from './components/SettingsPanel';
import { WordBank } from './components/WordBank';
import { generateAdditionalSentences, hasConfiguredAI } from './services/aiProvider';
import {
  advanceDeckSession,
  pickFreshSentence,
  recordSentenceShown,
  syncDeckSession,
} from './services/deckEngine';
import { createStarterWords } from './services/starterWords';
import {
  clearAllWords,
  deleteWord,
  getAllWords,
  replaceAllWords,
  saveManyWords,
  saveWord,
} from './storage/db';
import {
  clearAllPreferencesStorage,
  clearDeckAndProgressStorage,
  DEFAULT_SETTINGS,
  incrementDailyProgress,
  loadDailyProgress,
  loadDeckSession,
  loadSettings,
  saveDeckSession,
  saveSettings,
} from './storage/preferences';
import type {
  AppSettings,
  BackupPayload,
  DailyProgress,
  DeckSessionState,
  WordEntry,
} from './types/vocab';

type NavView = 'review' | 'add' | 'bank' | 'settings';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const THEME_COLORS = {
  tangerine: '#FF5A1F',
  matcha: '#2D6A4F',
  cobalt: '#2563EB',
  amber: '#131312',
  slate: '#4B5563',
} as const;

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function App() {
  const [view, setView] = useState<NavView>('review');
  const [words, setWords] = useState<WordEntry[]>([]);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [daily, setDaily] = useState<DailyProgress>(() => loadDailyProgress());
  const [session, setSession] = useState<DeckSessionState>(() => loadDeckSession());
  const [currentSentenceId, setCurrentSentenceId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [isGeneratingMore, setIsGeneratingMore] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  });

  // Apply neo-retro skin and matching browser theme-color
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_COLORS[settings.theme]);
    }
  }, [settings.theme]);

  // Listen for PWA installability events
  useEffect(() => {
    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    }
    function handleAppInstalled() {
      setInstallPrompt(null);
      setIsInstalled(true);
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const activeWords = useMemo(
    () => words.filter((w) => w.status === 'learning'),
    [words],
  );
  const learnedCount = useMemo(
    () => words.filter((w) => w.status === 'learned').length,
    [words],
  );

  // Helper to select and record a fresh sentence for a given word
  const activateCardSentence = useCallback(
    async (targetWord: WordEntry, excludeSentId?: string) => {
      const picked = pickFreshSentence(targetWord, excludeSentId);
      if (!picked) {
        setCurrentSentenceId(null);
        return;
      }
      setCurrentSentenceId(picked.id);
      const updatedWord = recordSentenceShown(targetWord, picked.id);
      setWords((prev) => prev.map((w) => (w.id === updatedWord.id ? updatedWord : w)));
      await saveWord(updatedWord);
    },
    [],
  );

  // Initial database hydration
  useEffect(() => {
    let cancelled = false;
    async function init() {
      const all = await getAllWords();
      if (cancelled) return;
      const active = all.filter((w) => w.status === 'learning');
      const synced = syncDeckSession(loadDeckSession(), active);
      saveDeckSession(synced);

      const headId = synced.queueIds[synced.cursor];
      const headWord = active.find((w) => w.id === headId);

      if (headWord) {
        const picked = pickFreshSentence(headWord);
        if (picked) {
          const updated = recordSentenceShown(headWord, picked.id);
          await saveWord(updated);
          if (!cancelled) {
            setWords(all.map((w) => (w.id === updated.id ? updated : w)));
            setCurrentSentenceId(picked.id);
          }
        } else {
          setWords(all);
        }
      } else {
        setWords(all);
      }

      if (!cancelled) {
        setSession(synced);
        setLoaded(true);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const currentWordId = session.queueIds[session.cursor];
  const currentWord = useMemo(
    () => activeWords.find((w) => w.id === currentWordId) ?? null,
    [activeWords, currentWordId],
  );

  const currentSentence = useMemo(() => {
    if (!currentWord) return null;
    return (
      currentWord.sentences.find((s) => s.id === currentSentenceId) ??
      currentWord.sentences[0] ??
      null
    );
  }, [currentWord, currentSentenceId]);

  function handleUpdateSettings(next: AppSettings) {
    setSettings(next);
    saveSettings(next);
  }

  async function handleNextCard() {
    if (!currentWord || activeWords.length === 0) return;
    setStatusMessage(null);
    setRevealed(false);

    const nextDaily = incrementDailyProgress(daily);
    setDaily(nextDaily);

    const nextSession = advanceDeckSession(session, activeWords, currentWord.id);
    setSession(nextSession);
    saveDeckSession(nextSession);

    const nextWordId = nextSession.queueIds[nextSession.cursor];
    const nextWord = activeWords.find((w) => w.id === nextWordId);
    if (nextWord) {
      await activateCardSentence(nextWord);
    }
  }

  async function handleMarkLearned() {
    if (!currentWord) return;
    setStatusMessage(null);
    setRevealed(false);

    const updatedWord: WordEntry = {
      ...currentWord,
      status: 'learned',
      learnedAt: Date.now(),
    };

    const nextWords = words.map((w) => (w.id === updatedWord.id ? updatedWord : w));
    const nextActive = nextWords.filter((w) => w.status === 'learning');

    setWords(nextWords);
    await saveWord(updatedWord);

    const nextDaily = incrementDailyProgress(daily);
    setDaily(nextDaily);

    const nextSession = syncDeckSession(
      {
        queueIds: session.queueIds.filter((id) => id !== updatedWord.id),
        cursor: 0,
        lastShownWordId: updatedWord.id,
      },
      nextActive,
    );
    setSession(nextSession);
    saveDeckSession(nextSession);

    const nextWordId = nextSession.queueIds[nextSession.cursor];
    const nextWord = nextActive.find((w) => w.id === nextWordId);
    if (nextWord) {
      await activateCardSentence(nextWord);
    } else {
      setCurrentSentenceId(null);
    }
  }

  async function handleSwapSentence() {
    if (!currentWord || currentWord.sentences.length <= 1) return;
    setStatusMessage(null);
    await activateCardSentence(currentWord, currentSentence?.id);
  }

  async function handleGenerateMoreSentences() {
    if (!currentWord) return;
    setStatusMessage(null);
    setIsGeneratingMore(true);
    try {
      const freshTexts = await generateAdditionalSentences(
        currentWord.word,
        currentWord.meaning,
        currentWord.sentences.map((s) => s.text),
        settings,
      );
      if (freshTexts.length === 0) {
        setStatusMessage('No unique new sentences returned this time—try again.');
        return;
      }

      const newItems = freshTexts.map((text) => ({
        id: makeId('sent'),
        text,
        seenCount: 0,
      }));
      const firstNew = newItems[0];
      const updated: WordEntry = {
        ...currentWord,
        lastSentenceId: firstNew.id,
        sentences: [
          ...currentWord.sentences,
          ...newItems.map((item, idx) =>
            idx === 0 ? { ...item, seenCount: 1, lastSeenAt: Date.now() } : item,
          ),
        ],
      };

      setWords((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
      await saveWord(updated);
      setCurrentSentenceId(firstNew.id);
      setStatusMessage(`Added ${newItems.length} fresh AI sentences!`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Could not generate more sentences.');
    } finally {
      setIsGeneratingMore(false);
    }
  }

  async function handleSaveNewWord(newWord: WordEntry) {
    const nextWords = [newWord, ...words];
    const nextActive = nextWords.filter((w) => w.status === 'learning');

    setWords(nextWords);
    await saveWord(newWord);

    const nextSession = syncDeckSession(session, nextActive);
    setSession(nextSession);
    saveDeckSession(nextSession);

    if (nextSession.queueIds[nextSession.cursor] === newWord.id) {
      await activateCardSentence(newWord);
    }
  }

  async function handleLoadStarters() {
    const starters = createStarterWords();
    const nextWords = [...starters, ...words];
    const nextActive = nextWords.filter((w) => w.status === 'learning');

    await saveManyWords(starters);
    const nextSession = syncDeckSession(session, nextActive);
    saveDeckSession(nextSession);
    setSession(nextSession);
    setWords(nextWords);

    const head = nextActive.find((w) => w.id === nextSession.queueIds[nextSession.cursor]);
    if (head) {
      await activateCardSentence(head);
    }
  }

  async function handleToggleBankStatus(word: WordEntry) {
    const nextStatus = word.status === 'learning' ? 'learned' : 'learning';
    const updated: WordEntry = {
      ...word,
      status: nextStatus,
      learnedAt: nextStatus === 'learned' ? Date.now() : undefined,
    };

    const nextWords = words.map((w) => (w.id === updated.id ? updated : w));
    const nextActive = nextWords.filter((w) => w.status === 'learning');

    setWords(nextWords);
    await saveWord(updated);

    const nextSession = syncDeckSession(session, nextActive);
    setSession(nextSession);
    saveDeckSession(nextSession);

    if (nextActive.length > 0 && !nextActive.some((w) => w.id === currentWordId)) {
      const head = nextActive.find((w) => w.id === nextSession.queueIds[nextSession.cursor]);
      if (head) await activateCardSentence(head);
    }
  }

  async function handleDeleteWord(id: string) {
    const nextWords = words.filter((w) => w.id !== id);
    const nextActive = nextWords.filter((w) => w.status === 'learning');

    setWords(nextWords);
    await deleteWord(id);

    const nextSession = syncDeckSession(session, nextActive);
    setSession(nextSession);
    saveDeckSession(nextSession);

    if (id === currentWordId) {
      const head = nextActive.find((w) => w.id === nextSession.queueIds[nextSession.cursor]);
      if (head) {
        await activateCardSentence(head);
      } else {
        setCurrentSentenceId(null);
      }
    }
  }

  async function handleImportBackup(payload: BackupPayload) {
    await replaceAllWords(payload.words);
    setWords(payload.words);

    const nextActive = payload.words.filter((w) => w.status === 'learning');
    const nextSession = syncDeckSession({ queueIds: [], cursor: 0 }, nextActive);
    setSession(nextSession);
    saveDeckSession(nextSession);

    if (payload.settings?.theme) {
      handleUpdateSettings({ ...settings, ...payload.settings });
    }

    const head = nextActive.find((w) => w.id === nextSession.queueIds[nextSession.cursor]);
    if (head) {
      await activateCardSentence(head);
    } else {
      setCurrentSentenceId(null);
    }
  }

  async function handleClearDeckOnly() {
    await clearAllWords();
    clearDeckAndProgressStorage();
    setWords([]);
    setSession({ queueIds: [], cursor: 0 });
    setDaily(loadDailyProgress());
    setCurrentSentenceId(null);
    setRevealed(false);
    setStatusMessage(null);
  }

  async function handleResetAllData() {
    await clearAllWords();
    clearAllPreferencesStorage();
    setWords([]);
    setSettings(DEFAULT_SETTINGS);
    setSession({ queueIds: [], cursor: 0 });
    setDaily(loadDailyProgress());
    setCurrentSentenceId(null);
    setRevealed(false);
    setStatusMessage(null);
  }

  async function handleInstallPWA() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      setIsInstalled(true);
    }
  }

  const cycleTotal = activeWords.length;
  const remainingCount = Math.max(1, session.queueIds.length - session.cursor);
  const cyclePosition =
    cycleTotal === 0 ? 0 : Math.min(cycleTotal, Math.max(1, cycleTotal - remainingCount + 1));

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <a
            href="#review"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              setView('review');
            }}
          >
            <span className="brand-mark" aria-hidden="true">
              <svg width="24" height="24" viewBox="130 125 260 240">
                <path
                  d="M 192 174 C 192 134, 240 124, 276 146 C 254 158, 252 172, 258 180 Z"
                  fill="#E5E7EB"
                  stroke="#1C1917"
                  strokeWidth="14"
                  strokeLinejoin="round"
                />
                <path
                  d="M 156 352 C 156 220, 198 164, 266 164 C 312 164, 332 198, 330 242 C 328 286, 294 316, 294 352 Z"
                  fill="#FFFFFF"
                  stroke="#1C1917"
                  strokeWidth="16"
                  strokeLinejoin="round"
                />
                <path
                  d="M 314 198 C 362 198, 376 238, 354 274 C 344 252, 326 248, 310 248 Z"
                  fill="#1C1917"
                />
                <circle cx="268" cy="222" r="14" fill="#1C1917" />
              </svg>
            </span>
            <span className="brand-name">Phraselet</span>
          </a>

          <nav className="desktop-nav" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-btn ${view === 'review' ? 'nav-btn--active' : ''}`}
              onClick={() => setView('review')}
            >
              <Layers size={16} />
              Practice
            </button>
            <button
              type="button"
              className={`nav-btn ${view === 'add' ? 'nav-btn--active' : ''}`}
              onClick={() => setView('add')}
            >
              <PlusCircle size={16} />
              Add Word
            </button>
            <button
              type="button"
              className={`nav-btn ${view === 'bank' ? 'nav-btn--active' : ''}`}
              onClick={() => setView('bank')}
            >
              <BookMarked size={16} />
              Deck ({words.length})
            </button>
            <button
              type="button"
              className={`nav-btn ${view === 'settings' ? 'nav-btn--active' : ''}`}
              onClick={() => setView('settings')}
            >
              <Settings size={16} />
              Settings
            </button>
          </nav>

          <div className="header-stats">
            {installPrompt && !isInstalled && (
              <button
                type="button"
                className="retro-btn retro-btn--sm retro-btn--secondary"
                onClick={() => void handleInstallPWA()}
                title="Install Phraselet as an app"
              >
                <Download size={14} />
                Install
              </button>
            )}
            <span className="stat-chip stat-chip--accent" title="Daily review streak">
              <Flame size={14} />
              {daily.streak}d
            </span>
            <span className="stat-chip" title="Words currently in active rotation">
              {activeWords.length} active
            </span>
            <a
              href="https://github.com/b3nsh4/phraselet"
              target="_blank"
              rel="noopener noreferrer"
              className="icon-link"
              aria-label="View Phraselet on GitHub"
              title="View Phraselet on GitHub"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.95 10.95 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
            </a>
          </div>
        </div>
      </header>

      <main className="app-main">
        {!loaded ? (
          <div className="retro-card" style={{ textAlign: 'center' }}>
            Loading your Phraselet deck...
          </div>
        ) : (
          <>
            {view === 'review' && (
              <ReviewStage
                activeWords={activeWords}
                learnedCount={learnedCount}
                currentWord={currentWord}
                currentSentence={currentSentence}
                cyclePosition={cyclePosition}
                cycleTotal={cycleTotal}
                revealed={revealed}
                daily={daily}
                settings={settings}
                isGeneratingMore={isGeneratingMore}
                statusMessage={statusMessage}
                canGenerateMoreAI={hasConfiguredAI(settings)}
                onToggleReveal={() => setRevealed((v) => !v)}
                onNextCard={() => void handleNextCard()}
                onMarkLearned={() => void handleMarkLearned()}
                onSwapSentence={() => void handleSwapSentence()}
                onGenerateMoreSentences={() => void handleGenerateMoreSentences()}
                onToggleStudyMode={() =>
                  handleUpdateSettings({
                    ...settings,
                    studyMode:
                      settings.studyMode === 'word_sentence' ? 'sentence_recall' : 'word_sentence',
                  })
                }
                onGoToAddWord={() => setView('add')}
                onLoadStarters={() => void handleLoadStarters()}
                onOpenWordBank={() => setView('bank')}
              />
            )}

            {view === 'add' && (
              <AddWordPanel
                settings={settings}
                existingWords={words}
                onSaveNewWord={handleSaveNewWord}
                onOpenSettings={() => setView('settings')}
              />
            )}

            {view === 'bank' && (
              <WordBank
                words={words}
                onToggleStatus={handleToggleBankStatus}
                onDeleteWord={handleDeleteWord}
              />
            )}

            {view === 'settings' && (
              <SettingsPanel
                settings={settings}
                words={words}
                daily={daily}
                canInstallPWA={Boolean(installPrompt) && !isInstalled}
                isPWAInstalled={isInstalled}
                onInstallPWA={handleInstallPWA}
                onUpdateSettings={handleUpdateSettings}
                onImportBackup={handleImportBackup}
                onClearDeckOnly={handleClearDeckOnly}
                onResetAllData={handleResetAllData}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-nav-btn ${view === 'review' ? 'mobile-nav-btn--active' : ''}`}
          onClick={() => setView('review')}
        >
          <Layers size={19} />
          Practice
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${view === 'add' ? 'mobile-nav-btn--active' : ''}`}
          onClick={() => setView('add')}
        >
          <PlusCircle size={19} />
          Add
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${view === 'bank' ? 'mobile-nav-btn--active' : ''}`}
          onClick={() => setView('bank')}
        >
          <BookMarked size={19} />
          Deck
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${view === 'settings' ? 'mobile-nav-btn--active' : ''}`}
          onClick={() => setView('settings')}
        >
          <Settings size={19} />
          Settings
        </button>
      </nav>
    </div>
  );
}

export default App;
