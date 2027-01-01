import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type { LanguageMeta, QuizQuestion } from '../types/language';
import { AudioPlayButton } from './AudioPlayButton';

interface QuizRunnerProps {
  meta: LanguageMeta;
  topicTitle: string;
  questions: QuizQuestion[];
  onClose: () => void;
  onFinish: (score: number, total: number, missedIds: string[]) => number;
  onRetry: () => void;
}

export function QuizRunner({
  meta,
  topicTitle,
  questions,
  onClose,
  onFinish,
  onRetry,
}: QuizRunnerProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  if (questions.length === 0) {
    return (
      <div className="paper-card mx-auto max-w-xl rounded-3xl p-8 text-center space-y-4">
        <h2 className="font-display text-2xl font-semibold">Not enough quiz-ready items yet</h2>
        <p className="text-sm text-[#52615C]">
          This unit has fewer than 2 entries with verified meanings. Try another unit or explore all entries.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-[#0F4C4C] px-5 py-2 text-sm font-medium text-white cursor-pointer"
        >
          Back to Lessons
        </button>
      </div>
    );
  }

  const current = questions[index];
  const isAnswered = selected !== null;
  const isCorrect = selected === current.correctAnswer;

  const chooseOption = (opt: string) => {
    if (isAnswered) return;
    setSelected(opt);
    if (opt === current.correctAnswer) {
      setScore((s) => s + 1);
    } else {
      setMissedIds((m) => [...m, current.itemId]);
    }
  };

  const handleNext = () => {
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelected(null);
    } else {
      const xp = onFinish(score, questions.length, missedIds);
      setEarnedXp(xp);
      setDone(true);
    }
  };

  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="paper-card mx-auto max-w-xl rounded-3xl p-8 text-center space-y-5"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F1F1] text-[#0F4C4C]">
          <Award className="h-7 w-7" />
        </div>
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[#52615C]">
            {meta.name} • {topicTitle}
          </p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-[#1A2421]">
            {score} / {questions.length} ({pct}%)
          </h2>
          <p className="mt-2 text-sm text-[#52615C]">
            Earned <strong className="text-[#0F4C4C]">+{earnedXp} XP</strong>.
            {missedIds.length > 0
              ? ` ${missedIds.length} missed item(s) were automatically added to your Revision queue.`
              : ' Flawless round!'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setSelected(null);
              setScore(0);
              setMissedIds([]);
              setDone(false);
              onRetry();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD7CA] bg-white px-4 py-2 text-sm font-medium hover:bg-[#EFECE4] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Practice Again</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#0F4C4C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0B3A3A] cursor-pointer"
          >
            Return to Lessons
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-medium text-[#52615C]">
          <span className="text-[#1A2421]">{meta.name}</span> • {topicTitle} • Q{index + 1}/{questions.length}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs text-[#52615C] hover:bg-[#EFECE4] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
          <span>Exit</span>
        </button>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE4]">
        <div
          className="h-full rounded-full bg-[#0F4C4C] transition-all duration-300"
          style={{ width: `${((index + (isAnswered ? 1 : 0)) / questions.length) * 100}%` }}
        />
      </div>

      <motion.div
        key={current.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="paper-card rounded-3xl p-6 sm:p-8 space-y-6"
      >
        <div className="space-y-3">
          <p className="text-xs font-mono uppercase tracking-wider text-[#B85C32]">
            {current.questionKind === 'listening' ? 'Listening Recognition' : current.questionKind === 'reverse_meaning' ? 'Recall Entry' : 'Meaning Recognition'}
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#1A2421]">{current.prompt}</h2>

          {current.questionKind === 'listening' ? (
            <div className="pt-1">
              <AudioPlayButton
                text={current.item.transliteration ?? current.item.primaryText}
                languageName={meta.name}
                languageId={meta.id}
                label="Play Prompt Audio"
              />
            </div>
          ) : current.questionKind !== 'reverse_meaning' ? (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#F6F4EF] px-4 py-3.5">
              <span className="text-2xl font-semibold text-[#1A2421]">{current.item.primaryText}</span>
              <AudioPlayButton
                text={current.item.transliteration ?? current.item.primaryText}
                languageName={meta.name}
                languageId={meta.id}
                compact
              />
            </div>
          ) : null}

          {current.promptSubtext && (
            <p className="text-xs text-[#52615C]">{current.promptSubtext}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {current.options.map((opt) => {
            const isPicked = selected === opt;
            const isRight = opt === current.correctAnswer;
            let cls = 'border-[#DDD7CA] bg-white text-[#1A2421] hover:bg-[#F6F4EF]';
            if (isAnswered) {
              if (isRight) cls = 'border-[#0F4C4C] bg-[#E8F1F1] text-[#0F4C4C] font-semibold';
              else if (isPicked) cls = 'border-[#9F1239] bg-[#FCEEF2] text-[#9F1239]';
              else cls = 'border-[#EFECE4] bg-[#FAF9F6] text-[#8B9692]';
            }
            return (
              <button
                key={opt}
                type="button"
                disabled={isAnswered}
                onClick={() => chooseOption(opt)}
                className={`rounded-2xl border px-4 py-3.5 text-left text-sm transition cursor-pointer disabled:cursor-default ${cls}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span>{opt}</span>
                  {isAnswered && isRight && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                  {isAnswered && isPicked && !isRight && <XCircle className="h-4 w-4 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#EFECE4]">
            <div className="space-y-0.5 text-sm">
              <p className={`font-semibold ${isCorrect ? 'text-[#0F4C4C]' : 'text-[#9F1239]'}`}>
                {isCorrect ? 'Correct!' : 'Not quite — added to Revision queue'}
              </p>
              <p className="text-xs text-[#52615C]">{current.explanation}</p>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C4C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0B3A3A] cursor-pointer"
            >
              <span>{index + 1 < questions.length ? 'Next' : 'Finish Quiz'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}