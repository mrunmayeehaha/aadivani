import type { NormalizedItem, QuizQuestion, QuizScriptPreference } from '../types/language';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function uniquePick(pool: string[], correct: string, maxOptions = 4): string[] {
  const distinct = Array.from(new Set(pool.filter((v) => v && v !== correct)));
  const picked = shuffle(distinct).slice(0, maxOptions - 1);
  return shuffle([correct, ...picked]);
}

export function generateQuizQuestions(
  items: NormalizedItem[],
  allLanguageItems: NormalizedItem[],
  options: {
    maxQuestions?: number;
    scriptPreference?: QuizScriptPreference;
    includeListening?: boolean;
    allowNeedsReview?: boolean;
  } = {}
): QuizQuestion[] {
  const maxQ = options.maxQuestions ?? 8;
  const pref = options.scriptPreference ?? 'all';
  const eligibleBase = options.allowNeedsReview
    ? items
    : items.filter((i) => !i.isUnverified);
  const poolItems = eligibleBase.length >= 4 ? eligibleBase : items;

  const quizCandidates = shuffle(
    poolItems.filter(
      (i) =>
        (pref === 'en' && i.meaningEn) ||
        (pref === 'alt' && i.meaningAlt) ||
        (pref === 'all' && (i.meaningEn || i.meaningAlt))
    )
  ).slice(0, maxQ);

  const enPool = allLanguageItems
    .filter((i) => i.meaningEn && (!i.isUnverified || options.allowNeedsReview))
    .map((i) => i.meaningEn!);
  const altPool = allLanguageItems
    .filter((i) => i.meaningAlt && (!i.isUnverified || options.allowNeedsReview))
    .map((i) => i.meaningAlt!);
  const wordPool = allLanguageItems
    .filter((i) => i.primaryText && (!i.isUnverified || options.allowNeedsReview))
    .map((i) => i.primaryText);

  const questions: QuizQuestion[] = [];

  quizCandidates.forEach((item, idx) => {
    const canEn = Boolean(item.meaningEn) && enPool.length >= 4;
    const canAlt = Boolean(item.meaningAlt) && altPool.length >= 4;
    const canReverse = Boolean(item.meaningEn || item.meaningAlt) && wordPool.length >= 4;

    // Mix listening, forward meaning, reverse recognition, and alt meaning
    if (options.includeListening && canEn && idx % 4 === 2) {
      const correct = item.meaningEn!;
      questions.push({
        id: `q_${item.id}_listen_${idx}`,
        itemId: item.id,
        item,
        prompt: 'Listen carefully and choose the matching meaning:',
        promptSubtext: item.pronunciationNote ? 'Tap Play Audio above to listen.' : null,
        questionKind: 'listening',
        options: uniquePick(enPool, correct),
        correctAnswer: correct,
        explanation: `${item.primaryText} means "${correct}"${item.pageHint ? ` (${item.pageHint})` : ''}.`,
      });
      return;
    }

    if (pref === 'alt' && canAlt) {
      const correct = item.meaningAlt!;
      questions.push({
        id: `q_${item.id}_alt_${idx}`,
        itemId: item.id,
        item,
        prompt: `What is the ${item.meaningAltLabel} meaning of:`,
        promptSubtext: item.transliteration ? `Pronunciation: ${item.transliteration}` : item.pronunciationNote,
        questionKind: 'meaning_alt',
        options: uniquePick(altPool, correct),
        correctAnswer: correct,
        explanation: `${item.primaryText} → ${correct}.`,
      });
      return;
    }

    if (canReverse && idx % 3 === 1) {
      const meaning = item.meaningEn ?? item.meaningAlt!;
      const correct = item.primaryText;
      questions.push({
        id: `q_${item.id}_rev_${idx}`,
        itemId: item.id,
        item,
        prompt: `Which ${item.languageId.toUpperCase()} entry means "${meaning}"?`,
        promptSubtext: item.topicLabel,
        questionKind: 'reverse_meaning',
        options: uniquePick(wordPool, correct),
        correctAnswer: correct,
        explanation: `"${meaning}" is "${correct}"${item.transliteration ? ` (${item.transliteration})` : ''}.`,
      });
      return;
    }

    if (canEn) {
      const correct = item.meaningEn!;
      questions.push({
        id: `q_${item.id}_en_${idx}`,
        itemId: item.id,
        item,
        prompt: 'What does this mean in English?',
        promptSubtext: item.transliteration ? `Reading guide: ${item.transliteration}` : null,
        questionKind: 'meaning_en',
        options: uniquePick(enPool, correct),
        correctAnswer: correct,
        explanation: `${item.primaryText} means "${correct}"${item.originRemark ? ` [${item.originRemark}]` : ''}.`,
      });
      return;
    }

    if (canAlt) {
      const correct = item.meaningAlt!;
      questions.push({
        id: `q_${item.id}_alt2_${idx}`,
        itemId: item.id,
        item,
        prompt: `Choose the ${item.meaningAltLabel} meaning:`,
        promptSubtext: item.pronunciationNote,
        questionKind: 'meaning_alt',
        options: uniquePick(altPool, correct),
        correctAnswer: correct,
        explanation: `${item.primaryText} → ${correct}.`,
      });
    }
  });

  return questions;
}