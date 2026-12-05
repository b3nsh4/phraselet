import { useEffect } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type { AppSettings, DailyProgress, SentenceItem, WordEntry } from '../types/vocab';
import { HighlightSentence } from './HighlightSentence';

interface ReviewStageProps {
  activeWords: WordEntry[];
  learnedCount: number;
  currentWord: WordEntry | null;
  currentSentence: SentenceItem | null;
  cyclePosition: number;
  cycleTotal: number;
  revealed: boolean;
  daily: DailyProgress;
  settings: AppSettings;
  isGeneratingMore: boolean;
  statusMessage: string | null;
  canGenerateMoreAI: boolean;
  onToggleReveal: () => void;
  onNextCard: () => void;
  onMarkLearned: () => void;
  onSwapSentence: () => void;
  onGenerateMoreSentences: () => void;
  onToggleStudyMode: () => void;
  onGoToAddWord: () => void;
  onLoadStarters: () => void;
  onOpenWordBank: () => void;
}

export function ReviewStage({
  activeWords,
  learnedCount,
  currentWord,
  currentSentence,
  cyclePosition,
  cycleTotal,
  revealed,
  daily,
  settings,
  isGeneratingMore,
  statusMessage,
  canGenerateMoreAI,
  onToggleReveal,
  onNextCard,
  onMarkLearned,
  onSwapSentence,
  onGenerateMoreSentences,
  onToggleStudyMode,
  onGoToAddWord,
  onLoadStarters,
  onOpenWordBank,
}: ReviewStageProps) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!currentWord) return;

      if (e.code === 'Space') {
        e.preventDefault();
        onToggleReveal();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        onNextCard();
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        onMarkLearned();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        onSwapSentence();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentWord, onMarkLearned, onNextCard, onSwapSentence, onToggleReveal]);

  const goalPct = Math.min(100, Math.round((daily.count / Math.max(1, settings.dailyGoal)) * 100));

  if (activeWords.length === 0 || !currentWord) {
    return (
      <section className="retro-card stack-md" style={{ textAlign: 'center', paddingBlock: 36 }}>
        <div style={{ fontSize: '2.2rem' }} aria-hidden="true">
          {learnedCount > 0 ? '🎉' : '📇'}
        </div>
        <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.65rem' }}>
          {learnedCount > 0
            ? 'All caught up! Every word is marked learned.'
            : 'Your Phraselet deck is empty'}
        </h2>
        <p className="muted" style={{ maxWidth: 460, margin: '0 auto' }}>
          {learnedCount > 0
            ? `You've mastered ${learnedCount} word${learnedCount === 1 ? '' : 's'}. Add a new word to keep practicing, or review your Learned archive.`
            : 'Add a word you just discovered to get its meaning and practice sentences—or load 5 starter words to try the deck right away.'}
        </p>
        <div className="row-gap" style={{ justifyContent: 'center', marginTop: 8 }}>
          <button type="button" className="retro-btn retro-btn--primary" onClick={onGoToAddWord}>
            <Plus size={18} />
            Add New Word
          </button>
          {learnedCount === 0 ? (
            <button type="button" className="retro-btn retro-btn--secondary" onClick={onLoadStarters}>
              <Sparkles size={18} />
              Load 5 Starter Words
            </button>
          ) : (
            <button type="button" className="retro-btn" onClick={onOpenWordBank}>
              <BookOpenCheck size={18} />
              View Learned ({learnedCount})
            </button>
          )}
        </div>
      </section>
    );
  }

  const isClozeHidden = settings.studyMode === 'sentence_recall' && !revealed;

  return (
    <div className="stack-md">
      {/* Daily Progress & Mode Controls */}
      <div className="row-between">
        <div className="row-gap">
          <span className="badge">
            Cycle {cyclePosition} / {cycleTotal}
          </span>
          <span className="mono-hint">
            Today: {daily.count}/{settings.dailyGoal} ({goalPct}%)
          </span>
        </div>
        <button
          type="button"
          className="retro-btn retro-btn--sm"
          onClick={onToggleStudyMode}
          title="Switch how flashcards test you"
        >
          {settings.studyMode === 'word_sentence' ? 'Mode: Word + Sentence' : 'Mode: Blank Recall'}
        </button>
      </div>

      {/* Main Flashcard */}
      <article className="retro-card flashcard" aria-live="polite">
        <div className="stack-md">
          <div className="row-between">
            <div className="row-gap">
              <span className="badge">{currentWord.partOfSpeech}</span>
              {currentWord.phonetic && (
                <span className="mono-hint">{currentWord.phonetic}</span>
              )}
            </div>
            <span className="mono-hint">
              Seen {currentWord.reviewCount}× · {currentWord.sentences.length} sentence
              {currentWord.sentences.length === 1 ? '' : 's'}
            </span>
          </div>

          {/* Target Word */}
          {!isClozeHidden ? (
            <h1 className="flashcard-word">{currentWord.word}</h1>
          ) : (
            <div className="row-gap">
              <span className="badge">Guess the word & meaning</span>
            </div>
          )}

          {/* Practice Sentence Box */}
          <div className="flashcard-sentence-box">
            {currentSentence ? (
              <HighlightSentence
                sentence={currentSentence.text}
                targetWord={currentWord.word}
                maskWord={isClozeHidden}
              />
            ) : (
              <span className="muted">No practice sentences saved for this word yet.</span>
            )}
          </div>

          <div className="row-between">
            <button
              type="button"
              className="retro-btn retro-btn--sm"
              onClick={onSwapSentence}
              disabled={currentWord.sentences.length <= 1}
              title="Show a different sentence for this word (S)"
            >
              <RefreshCw size={15} />
              Another Sentence
            </button>

            {canGenerateMoreAI && (
              <button
                type="button"
                className="retro-btn retro-btn--sm"
                onClick={onGenerateMoreSentences}
                disabled={isGeneratingMore}
              >
                <Sparkles size={15} />
                {isGeneratingMore ? 'Generating...' : 'More AI Sentences'}
              </button>
            )}
          </div>

          {statusMessage && <div className="alert-banner">{statusMessage}</div>}

          {/* Revealed Meaning Drawer */}
          {revealed && (
            <div className="meaning-drawer">
              {settings.studyMode === 'sentence_recall' && (
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700 }}>
                  {currentWord.word}
                </div>
              )}
              <div style={{ fontSize: '1.05rem', fontWeight: 600 }}>{currentWord.meaning}</div>
              {currentWord.nuance && <div className="muted">{currentWord.nuance}</div>}
            </div>
          )}
        </div>

        {/* Bottom Card Actions */}
        <div className="stack-sm">
          <div className="card-actions">
            <button type="button" className="retro-btn" onClick={onToggleReveal}>
              {revealed ? <EyeOff size={17} /> : <Eye size={17} />}
              {revealed ? 'Hide Meaning' : 'Reveal Meaning'}
            </button>

            <button type="button" className="retro-btn retro-btn--success" onClick={onMarkLearned}>
              <CheckCircle2 size={17} />
              Mark Learned
            </button>

            <button type="button" className="retro-btn retro-btn--primary" onClick={onNextCard}>
              Next Card
              <ArrowRight size={17} />
            </button>
          </div>

          <div className="row-gap desktop-only mono-hint" style={{ justifyContent: 'center', paddingTop: 4 }}>
            <span>
              <span className="kbd">Space</span> Reveal
            </span>
            <span>
              <span className="kbd">→</span> Next
            </span>
            <span>
              <span className="kbd">L</span> Learned
            </span>
            <span>
              <span className="kbd">S</span> Sentence
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}
