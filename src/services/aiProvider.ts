import type { AppSettings, GeneratedWordData } from '../types/vocab';

const SYSTEM_INSTRUCTION =
  'You are a concise, natural English vocabulary coach. Always return valid JSON only.';

function buildWordPrompt(word: string, sentenceCount: number = 6): string {
  return [
    `Create a vocabulary study card for the English word "${word.trim()}".`,
    `Return ONLY a JSON object with this exact shape:`,
    `{`,
    `  "word": "${word.trim()}",`,
    `  "partOfSpeech": "noun | verb | adjective | adverb | phrase",`,
    `  "phonetic": "/optional IPA/",`,
    `  "meaning": "Clear, plain-English definition in 1 short sentence.",`,
    `  "nuance": "1 brief tip on tone, connotation, or everyday usage.",`,
    `  "sentences": [`,
    `    "${sentenceCount} diverse, natural, memorable everyday sentences that each use the exact word '${word.trim()}' (or a natural inflection) in varied contexts (work, daily life, travel, conversation, storytelling). Keep each sentence under 22 words."`,
    `  ]`,
    `}`,
  ].join('\n');
}

export function buildMoreSentencesPrompt(
  word: string,
  meaning: string,
  existingSentences: string[],
  count: number = 4,
): string {
  return [
    `Generate ${count} brand-new, natural English practice sentences for the word "${word}" (meaning: "${meaning}").`,
    existingSentences.length > 0
      ? `Avoid repeating ideas or phrasing from these existing sentences:\n- ${existingSentences.join('\n- ')}`
      : '',
    `Return ONLY a JSON object: { "sentences": ["...", "..."] }`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function buildCopyPromptBridge(word: string): string {
  return buildWordPrompt(word, 6);
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Could not find a JSON object in the AI response.');
  }
  return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
}

export function parseGeneratedWordPayload(
  rawText: string,
  fallbackWord: string,
): GeneratedWordData {
  const parsed = extractJsonObject(rawText);
  const rawSentences = Array.isArray(parsed.sentences)
    ? parsed.sentences.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : [];

  const meaning = typeof parsed.meaning === 'string' ? parsed.meaning.trim() : '';
  if (!meaning) {
    throw new Error('The response did not include a meaning.');
  }

  return {
    word: typeof parsed.word === 'string' && parsed.word.trim() ? parsed.word.trim() : fallbackWord.trim(),
    partOfSpeech:
      typeof parsed.partOfSpeech === 'string' && parsed.partOfSpeech.trim()
        ? parsed.partOfSpeech.trim()
        : 'word',
    phonetic: typeof parsed.phonetic === 'string' ? parsed.phonetic.trim() : undefined,
    meaning,
    nuance: typeof parsed.nuance === 'string' ? parsed.nuance.trim() : undefined,
    sentences: rawSentences.map((s) => s.trim()),
  };
}

async function callGemini(prompt: string, apiKey: string, model: string): Promise<string> {
  const cleanModel = model.trim() || 'gemini-3.5-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    cleanModel,
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 180) || response.statusText}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }
  return text;
}

async function callOpenAI(prompt: string, apiKey: string, model: string): Promise<string> {
  const cleanModel = model.trim() || 'gpt-6-luna';
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: cleanModel,
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_INSTRUCTION },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`OpenAI API error (${response.status}): ${errText.slice(0, 180) || response.statusText}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('OpenAI returned an empty response.');
  }
  return text;
}

export function hasConfiguredAI(settings: AppSettings): boolean {
  if (settings.aiProvider === 'gemini') return settings.geminiApiKey.trim().length > 0;
  if (settings.aiProvider === 'openai') return settings.openaiApiKey.trim().length > 0;
  return false;
}

async function runConfiguredAI(prompt: string, settings: AppSettings): Promise<string> {
  if (settings.aiProvider === 'gemini' && settings.geminiApiKey.trim()) {
    return callGemini(prompt, settings.geminiApiKey, settings.geminiModel);
  }
  if (settings.aiProvider === 'openai' && settings.openaiApiKey.trim()) {
    return callOpenAI(prompt, settings.openaiApiKey, settings.openaiModel);
  }
  throw new Error('No AI API key is configured. Add a Gemini or OpenAI key in Settings.');
}

interface DictApiMeaning {
  partOfSpeech?: string;
  definitions?: Array<{ definition?: string; example?: string }>;
}

interface DictApiEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string }>;
  meanings?: DictApiMeaning[];
}

export async function fetchFromFreeDictionary(word: string): Promise<GeneratedWordData> {
  const cleanWord = word.trim();
  const response = await fetch(
    `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`,
  );

  if (!response.ok) {
    throw new Error(
      `No dictionary entry found for "${cleanWord}". You can still enter the meaning and sentences manually or connect an AI key in Settings.`,
    );
  }

  const entries = (await response.json()) as DictApiEntry[];
  const first = entries[0];
  if (!first || !first.meanings?.length) {
    throw new Error(`Dictionary returned no definitions for "${cleanWord}".`);
  }

  const primaryMeaning = first.meanings[0];
  const firstDef = primaryMeaning.definitions?.[0]?.definition ?? '';
  const examples: string[] = [];

  for (const m of first.meanings) {
    for (const d of m.definitions ?? []) {
      if (d.example && !examples.includes(d.example)) {
        examples.push(d.example);
      }
    }
  }

  const phonetic = first.phonetic || first.phonetics?.find((p) => p.text)?.text;

  return {
    word: first.word || cleanWord,
    partOfSpeech: primaryMeaning.partOfSpeech || 'word',
    phonetic,
    meaning: firstDef || 'Add a short meaning below.',
    nuance:
      examples.length < 2
        ? 'Tip: Connect a Gemini or OpenAI key in Settings (or use the Prompt Bridge) to generate 6 custom practice sentences.'
        : undefined,
    sentences:
      examples.length > 0
        ? examples.slice(0, 6)
        : [`Try writing your own sentence using "${cleanWord}" here.`],
  };
}

export async function generateWordCard(
  word: string,
  settings: AppSettings,
): Promise<{ data: GeneratedWordData; source: 'gemini' | 'openai' | 'dictionary' }> {
  const cleanWord = word.trim();
  if (!cleanWord) {
    throw new Error('Please type a word first.');
  }

  if (hasConfiguredAI(settings)) {
    const raw = await runConfiguredAI(buildWordPrompt(cleanWord, 6), settings);
    return {
      data: parseGeneratedWordPayload(raw, cleanWord),
      source: settings.aiProvider === 'openai' ? 'openai' : 'gemini',
    };
  }

  const dictData = await fetchFromFreeDictionary(cleanWord);
  return { data: dictData, source: 'dictionary' };
}

export async function generateAdditionalSentences(
  word: string,
  meaning: string,
  existingSentences: string[],
  settings: AppSettings,
): Promise<string[]> {
  if (!hasConfiguredAI(settings)) {
    throw new Error('Connect a Gemini or OpenAI API key in Settings to generate fresh sentences.');
  }
  const raw = await runConfiguredAI(
    buildMoreSentencesPrompt(word, meaning, existingSentences, 4),
    settings,
  );
  const parsed = extractJsonObject(raw);
  const sentences = Array.isArray(parsed.sentences)
    ? parsed.sentences.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : [];

  if (sentences.length === 0) {
    throw new Error('AI did not return any new sentences.');
  }

  const existingLower = new Set(existingSentences.map((s) => s.trim().toLowerCase()));
  return sentences
    .map((s) => s.trim())
    .filter((s) => !existingLower.has(s.toLowerCase()));
}
