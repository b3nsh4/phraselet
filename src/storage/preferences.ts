import type { AppSettings, DailyProgress, DeckSessionState } from '../types/vocab';

const SETTINGS_KEY = 'phraselet_settings_v1';
const SESSION_KEY = 'phraselet_deck_session_v1';
const DAILY_KEY = 'phraselet_daily_progress_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'tangerine',
  aiProvider: 'gemini',
  geminiApiKey: '',
  geminiModel: 'gemini-3.5-flash-lite',
  openaiApiKey: '',
  openaiModel: 'gpt-6-luna',
  dailyGoal: 10,
  studyMode: 'word_sentence',
};

export function getTodayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayKey(date: Date = new Date()): string {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getTodayKey(prev);
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const merged = { ...DEFAULT_SETTINGS, ...parsed };
    if (!merged.geminiModel || merged.geminiModel === 'gemini-2.5-flash') {
      merged.geminiModel = DEFAULT_SETTINGS.geminiModel;
    }
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function loadDeckSession(): DeckSessionState {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return { queueIds: [], cursor: 0 };
    const parsed = JSON.parse(raw) as Partial<DeckSessionState>;
    return {
      queueIds: Array.isArray(parsed.queueIds) ? parsed.queueIds : [],
      cursor: typeof parsed.cursor === 'number' ? parsed.cursor : 0,
      lastShownWordId: parsed.lastShownWordId,
    };
  } catch {
    return { queueIds: [], cursor: 0 };
  }
}

export function saveDeckSession(session: DeckSessionState): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore quota errors
  }
}

export function loadDailyProgress(): DailyProgress {
  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    if (!raw) {
      return { date: today, count: 0, streak: 0 };
    }
    const parsed = JSON.parse(raw) as Partial<DailyProgress>;
    const lastActive = parsed.lastActiveDate ?? parsed.date;

    if (parsed.date === today) {
      return {
        date: today,
        count: parsed.count ?? 0,
        streak: parsed.streak ?? 0,
        lastActiveDate: lastActive,
      };
    }

    // New calendar day: preserve streak only if yesterday was active.
    const streak = lastActive === yesterday ? parsed.streak ?? 0 : 0;
    return {
      date: today,
      count: 0,
      streak,
      lastActiveDate: lastActive,
    };
  } catch {
    return { date: today, count: 0, streak: 0 };
  }
}

export function incrementDailyProgress(current: DailyProgress): DailyProgress {
  const today = getTodayKey();
  const yesterday = getYesterdayKey();

  const isSameDay = current.date === today;
  const baseCount = isSameDay ? current.count : 0;
  const newCount = baseCount + 1;

  let nextStreak = current.streak;
  if (baseCount === 0) {
    if (current.lastActiveDate === today) {
      nextStreak = Math.max(1, current.streak);
    } else if (current.lastActiveDate === yesterday) {
      nextStreak = current.streak + 1;
    } else {
      nextStreak = 1;
    }
  } else {
    nextStreak = Math.max(1, current.streak);
  }

  const next: DailyProgress = {
    date: today,
    count: newCount,
    streak: nextStreak,
    lastActiveDate: today,
  };
  saveDailyProgress(next);
  return next;
}

export function saveDailyProgress(progress: DailyProgress): void {
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors
  }
}

export function clearDeckAndProgressStorage(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(DAILY_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function clearAllPreferencesStorage(): void {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(DAILY_KEY);
  } catch {
    // Ignore storage errors
  }
}
