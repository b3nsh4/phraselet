import { describe, expect, it } from 'vitest';
import {
  advanceDeckSession,
  buildNonRepeatingQueue,
  pickFreshSentence,
  recordSentenceShown,
  syncDeckSession,
} from './deckEngine';
import { parseGeneratedWordPayload } from './aiProvider';
import type { WordEntry } from '../types/vocab';

function makeWord(id: string, status: 'learning' | 'learned' = 'learning', sentenceCount = 3): WordEntry {
  return {
    id,
    word: id,
    partOfSpeech: 'adjective',
    meaning: `Meaning of ${id}`,
    status,
    createdAt: 1000,
    reviewCount: 0,
    sentences: Array.from({ length: sentenceCount }, (_, idx) => ({
      id: `${id}_s${idx}`,
      text: `Sentence ${idx} using ${id}.`,
      seenCount: 0,
    })),
  };
}

describe('deckEngine', () => {
  it('never repeats the boundary word when reshuffling a multi-word queue', () => {
    const ids = ['a', 'b', 'c'];
    for (let i = 0; i < 30; i += 1) {
      const queue = buildNonRepeatingQueue(ids, 'b');
      expect(queue).toHaveLength(3);
      expect(new Set(queue)).toEqual(new Set(ids));
      expect(queue[0]).not.toBe('b');
    }
  });

  it('cycles through every active word once before reshuffling and excludes learned words', () => {
    const w1 = makeWord('w1', 'learning');
    const w2 = makeWord('w2', 'learning');
    const w3 = makeWord('w3', 'learned');

    // Simulate w3 previously being in the queue before being marked learned
    let session = syncDeckSession({ queueIds: [w3.id], cursor: 0 }, [w1, w2]);
    expect(session.queueIds).toHaveLength(2);
    expect(session.queueIds).not.toContain(w3.id);

    const firstId = session.queueIds[0];
    session = advanceDeckSession(session, [w1, w2], firstId);
    expect(session.queueIds).toHaveLength(1);
    const secondId = session.queueIds[0];
    expect(secondId).not.toBe(firstId);

    // Exhausting the cycle starts a fresh cycle whose first card is not secondId
    session = advanceDeckSession(session, [w1, w2], secondId);
    expect(session.queueIds).toHaveLength(2);
    expect(session.queueIds[0]).not.toBe(secondId);
  });

  it('rotates through least-seen sentences without immediate repeats', () => {
    let word = makeWord('fabulous', 'learning', 3);
    const seenOrder: string[] = [];

    for (let i = 0; i < 3; i += 1) {
      const picked = pickFreshSentence(word);
      expect(picked).not.toBeNull();
      seenOrder.push(picked!.id);
      word = recordSentenceShown(word, picked!.id);
    }

    // All 3 unique sentences must have been visited once before any repeats
    expect(new Set(seenOrder).size).toBe(3);

    // 4th pick must not equal the 3rd pick
    const fourth = pickFreshSentence(word);
    expect(fourth!.id).not.toBe(seenOrder[2]);
  });

  it('parses fenced JSON responses from AI providers', () => {
    const raw = [
      '```json',
      '{',
      '  "word": "fabulous",',
      '  "partOfSpeech": "adjective",',
      '  "meaning": "Extraordinarily good or wonderful.",',
      '  "sentences": ["We had a fabulous dinner.", "That was a fabulous idea."]',
      '}',
      '```',
    ].join('\n');

    const parsed = parseGeneratedWordPayload(raw, 'fabulous');
    expect(parsed.word).toBe('fabulous');
    expect(parsed.meaning).toBe('Extraordinarily good or wonderful.');
    expect(parsed.sentences).toHaveLength(2);
  });
});
