import type { DeckSessionState, SentenceItem, WordEntry } from '../types/vocab';

/**
 * Fisher-Yates shuffle returning a new array.
 */
export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds a fresh shuffled queue of active word IDs, ensuring the first word
 * does not immediately repeat `lastShownWordId` when at least 2 words exist.
 */
export function buildNonRepeatingQueue(
  activeWordIds: readonly string[],
  lastShownWordId?: string,
  rng: () => number = Math.random,
): string[] {
  if (activeWordIds.length === 0) return [];
  const shuffled = shuffleArray(activeWordIds, rng);
  if (shuffled.length > 1 && lastShownWordId && shuffled[0] === lastShownWordId) {
    const swapIdx = 1 + Math.floor(rng() * (shuffled.length - 1));
    [shuffled[0], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[0]];
  }
  return shuffled;
}

/**
 * Synchronizes the saved shuffle-bag session with the current list of active
 * ('learning') words. Newly added words are mixed into the remaining queue;
 * learned/deleted words are pruned; exhausted queues reshuffle cleanly.
 */
export function syncDeckSession(
  session: DeckSessionState,
  activeWords: readonly WordEntry[],
  rng: () => number = Math.random,
): DeckSessionState {
  const activeSet = new Set(activeWords.map((w) => w.id));
  if (activeSet.size === 0) {
    return { queueIds: [], cursor: 0, lastShownWordId: session.lastShownWordId };
  }

  // Keep only active words that are still ahead of (or at) the cursor.
  const remaining = session.queueIds
    .slice(Math.max(0, session.cursor))
    .filter((id) => activeSet.has(id));

  // If the current cycle still has unseen cards, splice in any newly added active words
  // that aren't already in the remaining queue AND weren't already seen this cycle.
  if (remaining.length > 0) {
    const seenThisCycle = new Set(
      session.queueIds.slice(0, Math.max(0, session.cursor)).filter((id) => activeSet.has(id)),
    );
    const remainingSet = new Set(remaining);
    const newlyAdded = activeWords
      .map((w) => w.id)
      .filter((id) => !remainingSet.has(id) && !seenThisCycle.has(id));

    if (newlyAdded.length === 0) {
      return {
        queueIds: remaining,
        cursor: 0,
        lastShownWordId: session.lastShownWordId,
      };
    }

    // Keep current head card stable if it's already displayed, shuffle new cards into tail.
    const [head, ...tail] = remaining;
    const mergedTail = shuffleArray([...tail, ...newlyAdded], rng);
    return {
      queueIds: [head, ...mergedTail],
      cursor: 0,
      lastShownWordId: session.lastShownWordId,
    };
  }

  // Cycle finished (or empty): start a brand-new shuffle bag without repeating the boundary word.
  const freshQueue = buildNonRepeatingQueue(
    activeWords.map((w) => w.id),
    session.lastShownWordId,
    rng,
  );
  return {
    queueIds: freshQueue,
    cursor: 0,
    lastShownWordId: session.lastShownWordId,
  };
}

/**
 * Advances to the next card in the shuffle bag, reshuffling if the bag is exhausted.
 */
export function advanceDeckSession(
  session: DeckSessionState,
  activeWords: readonly WordEntry[],
  currentWordId?: string,
  rng: () => number = Math.random,
): DeckSessionState {
  const activeIds = activeWords.map((w) => w.id);
  if (activeIds.length === 0) {
    return { queueIds: [], cursor: 0, lastShownWordId: currentWordId };
  }

  const synced = syncDeckSession(
    {
      queueIds: session.queueIds,
      cursor: session.cursor + 1,
      lastShownWordId: currentWordId ?? session.lastShownWordId,
    },
    activeWords,
    rng,
  );

  return synced;
}

/**
 * Selects a practice sentence randomly among the least-seen sentences for a word,
 * avoiding repeating the immediately previous sentence whenever multiple sentences exist.
 */
export function pickFreshSentence(
  word: WordEntry,
  excludeSentenceId?: string,
  rng: () => number = Math.random,
): SentenceItem | null {
  if (word.sentences.length === 0) return null;
  if (word.sentences.length === 1) return word.sentences[0];

  const avoidId = excludeSentenceId ?? word.lastSentenceId;
  const pool =
    avoidId && word.sentences.some((s) => s.id !== avoidId)
      ? word.sentences.filter((s) => s.id !== avoidId)
      : word.sentences;

  let minSeen = Infinity;
  for (const item of pool) {
    if (item.seenCount < minSeen) minSeen = item.seenCount;
  }

  const leastSeen = pool.filter((s) => s.seenCount === minSeen);
  const idx = Math.floor(rng() * leastSeen.length);
  return leastSeen[idx];
}

/**
 * Returns an updated WordEntry with incremented seenCount for the shown sentence.
 */
export function recordSentenceShown(word: WordEntry, sentenceId: string, now: number = Date.now()): WordEntry {
  return {
    ...word,
    lastSentenceId: sentenceId,
    lastReviewedAt: now,
    reviewCount: word.reviewCount + 1,
    sentences: word.sentences.map((s) =>
      s.id === sentenceId
        ? { ...s, seenCount: s.seenCount + 1, lastSeenAt: now }
        : s,
    ),
  };
}
