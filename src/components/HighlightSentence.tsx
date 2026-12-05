interface HighlightSentenceProps {
  sentence: string;
  targetWord: string;
  maskWord?: boolean;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function HighlightSentence({
  sentence,
  targetWord,
  maskWord = false,
}: HighlightSentenceProps) {
  const clean = targetWord.trim();
  if (!clean) return <>{sentence}</>;

  // Match whole word or common English inflections starting with targetWord
  const pattern = new RegExp(`(\\b${escapeRegExp(clean)}[a-z]*\\b)`, 'gi');
  const parts = sentence.split(pattern);

  if (parts.length === 1) {
    return <>{sentence}</>;
  }

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = idx % 2 === 1;
        if (!isMatch) return <span key={idx}>{part}</span>;
        if (maskWord) {
          return (
            <span key={idx} className="word-blank" aria-label="hidden word">
              ••••••
            </span>
          );
        }
        return (
          <mark key={idx} className="word-highlight">
            {part}
          </mark>
        );
      })}
    </>
  );
}
