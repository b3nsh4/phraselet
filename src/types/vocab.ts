export type ThemeSkin = 'tangerine' | 'matcha' | 'cobalt' | 'amber' | 'slate';

export type AIProvider = 'gemini' | 'openai' | 'none';

export type StudyMode = 'word_sentence' | 'sentence_recall';

export type WordStatus = 'learning' | 'learned';

export interface SentenceItem {
  id: string;
  text: string;
  seenCount: number;
  lastSeenAt?: number;
}

export interface WordEntry {
  id: string;
  word: string;
  partOfSpeech: string;
  phonetic?: string;
  meaning: string;
  nuance?: string;
  sentences: SentenceItem[];
  status: WordStatus;
  createdAt: number;
  lastReviewedAt?: number;
  lastSentenceId?: string;
  reviewCount: number;
  learnedAt?: number;
}

export interface DeckSessionState {
  queueIds: string[];
  cursor: number;
  lastShownWordId?: string;
}

export interface DailyProgress {
  date: string; // YYYY-MM-DD
  count: number;
  streak: number;
  lastActiveDate?: string;
}

export interface AppSettings {
  theme: ThemeSkin;
  aiProvider: AIProvider;
  geminiApiKey: string;
  geminiModel: string;
  openaiApiKey: string;
  openaiModel: string;
  dailyGoal: number;
  studyMode: StudyMode;
}

export interface GeneratedWordData {
  word: string;
  partOfSpeech: string;
  phonetic?: string;
  meaning: string;
  nuance?: string;
  sentences: string[];
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  words: WordEntry[];
  settings?: Partial<AppSettings>;
  daily?: DailyProgress;
}
