import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, RotateCcw, Search, Trash2 } from 'lucide-react';
import type { WordEntry } from '../types/vocab';
import { HighlightSentence } from './HighlightSentence';

interface WordBankProps {
  words: WordEntry[];
  onToggleStatus: (word: WordEntry) => Promise<void>;
  onDeleteWord: (id: string) => Promise<void>;
}

export function WordBank({ words, onToggleStatus, onDeleteWord }: WordBankProps) {
  const [tab, setTab] = useState<'learning' | 'learned'>('learning');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const learningCount = words.filter((w) => w.status === 'learning').length;
  const learnedCount = words.filter((w) => w.status === 'learned').length;

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = words.filter((w) => {
    if (w.status !== tab) return false;
    if (!normalizedQuery) return true;
    return (
      w.word.toLowerCase().includes(normalizedQuery) ||
      w.meaning.toLowerCase().includes(normalizedQuery) ||
      w.sentences.some((s) => s.text.toLowerCase().includes(normalizedQuery))
    );
  });

  return (
    <div className="stack-md">
      <section className="retro-card stack-md">
        <div className="row-between">
          <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.5rem' }}>
            Word Bank
          </h2>
          <div className="row-gap">
            <button
              type="button"
              className={`retro-btn retro-btn--sm ${tab === 'learning' ? 'retro-btn--primary' : ''}`}
              onClick={() => setTab('learning')}
            >
              Practicing ({learningCount})
            </button>
            <button
              type="button"
              className={`retro-btn retro-btn--sm ${tab === 'learned' ? 'retro-btn--primary' : ''}`}
              onClick={() => setTab('learned')}
            >
              Learned ({learnedCount})
            </button>
          </div>
        </div>

        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 13,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--ink-muted)',
            }}
          />
          <input
            type="search"
            inputMode="search"
            autoComplete="off"
            spellCheck={true}
            className="retro-input"
            style={{ paddingLeft: 38 }}
            placeholder="Search words, meanings, or sentences..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <div className="alert-banner" style={{ textAlign: 'center' }}>
            {tab === 'learning'
              ? 'No words in your practicing queue matching this filter.'
              : 'No learned words yet. Mark a card as Learned during practice to archive it here.'}
          </div>
        ) : (
          <div className="stack-sm">
            {filtered.map((item) => {
              const isExpanded = expandedId === item.id;
              return (
                <article
                  key={item.id}
                  style={{
                    border: 'var(--border-width) solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: 14,
                    background: 'var(--bg-surface-alt)',
                  }}
                >
                  <div className="row-between">
                    <div className="stack-sm" style={{ gap: 4, flex: 1 }}>
                      <div className="row-gap">
                        <strong
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: '1.22rem',
                          }}
                        >
                          {item.word}
                        </strong>
                        <span className="badge">{item.partOfSpeech}</span>
                        {item.status === 'learned' && (
                          <span className="badge badge--learned">Learned</span>
                        )}
                      </div>
                      <span className="muted">{item.meaning}</span>
                    </div>

                    <div className="row-gap">
                      <button
                        type="button"
                        className="retro-btn retro-btn--sm"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        aria-expanded={isExpanded}
                      >
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        {item.sentences.length}
                      </button>
                      <button
                        type="button"
                        className="retro-btn retro-btn--sm"
                        onClick={() => void onToggleStatus(item)}
                        title={
                          item.status === 'learning'
                            ? 'Mark as Learned'
                            : 'Move back to Practicing'
                        }
                      >
                        {item.status === 'learning' ? (
                          <>
                            <CheckCircle2 size={15} /> Learned
                          </>
                        ) : (
                          <>
                            <RotateCcw size={15} /> Practice
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="retro-btn retro-btn--sm"
                        onClick={() => void onDeleteWord(item.id)}
                        aria-label={`Delete ${item.word}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div
                      className="stack-sm"
                      style={{
                        marginTop: 12,
                        paddingTop: 12,
                        borderTop: '1.5px dashed var(--border-color)',
                      }}
                    >
                      {item.nuance && <div className="mono-hint">Tip: {item.nuance}</div>}
                      {item.sentences.map((s) => (
                        <div
                          key={s.id}
                          style={{
                            background: 'var(--bg-surface)',
                            padding: '8px 12px',
                            borderRadius: 'var(--radius-sm)',
                            border: '1.5px solid var(--border-color)',
                            fontSize: '0.93rem',
                          }}
                        >
                          <HighlightSentence sentence={s.text} targetWord={item.word} />
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
