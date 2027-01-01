import { Award, BookmarkCheck, Flame, Gift, Play, Trash2 } from 'lucide-react';
import type {
  DatasetLoadResult,
  LanguageId,
  LanguageMeta,
  LearnerProgress,
  NormalizedItem,
  RewardsState,
} from '../types/language';
import { AudioPlayButton } from './AudioPlayButton';

interface ReviewRewardsViewProps {
  meta: LanguageMeta;
  dataset: DatasetLoadResult;
  languages: LanguageMeta[];
  progressByLang: Record<LanguageId, LearnerProgress>;
  rewards: RewardsState;
  todayStr: string;
  onRemoveReview: (itemId: string) => void;
  onStartReviewQuiz: (items: NormalizedItem[]) => void;
  onClaimReward: (rewardId: string) => void;
  onClaimDaily: () => void;
}

export function ReviewRewardsView({
  meta,
  dataset,
  languages,
  progressByLang,
  rewards,
  todayStr,
  onRemoveReview,
  onStartReviewQuiz,
  onClaimReward,
  onClaimDaily,
}: ReviewRewardsViewProps) {
  const activeProgress = progressByLang[meta.id];
  const reviewItems = dataset.items.filter((i) => activeProgress?.reviewIds.includes(i.id));
  const dailyClaimed = rewards.lastDailyRewardDate === todayStr;

  return (
    <div className="space-y-6">
      {/* Daily Reward & Pending Exercise Rewards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="paper-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[#B85C32]">
              <Flame className="h-5 w-5" />
              <h2 className="font-display text-2xl font-semibold text-[#1A2421]">
                Daily Study Bonus
              </h2>
            </div>
            <p className="mt-1.5 text-sm text-[#52615C]">
              Claim +15 bonus XP each day to keep your {meta.name} streak moving. Total bonus claimed: <strong>{rewards.totalBonusXpClaimed} XP</strong>.
            </p>
          </div>
          <button
            type="button"
            disabled={dailyClaimed}
            onClick={onClaimDaily}
            className="inline-flex w-fit items-center gap-2 rounded-full bg-[#B85C32] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#9E4C27] disabled:bg-[#DDD7CA] disabled:text-[#52615C] cursor-pointer"
          >
            <Gift className="h-4 w-4" />
            <span>{dailyClaimed ? 'Claimed Today' : 'Claim +15 XP Today'}</span>
          </button>
        </div>

        <div className="paper-card rounded-2xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#0F4C4C]">
            <Award className="h-5 w-5" />
            <h2 className="font-display text-2xl font-semibold text-[#1A2421]">
              Exercise Rewards ({rewards.pendingExerciseRewards.length})
            </h2>
          </div>
          {rewards.pendingExerciseRewards.length === 0 ? (
            <p className="text-sm text-[#52615C]">
              Finish any lesson quiz to unlock bonus XP rewards here.
            </p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {rewards.pendingExerciseRewards.map((rw) => (
                <div
                  key={rw.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#F6F4EF] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1A2421]">
                      {rw.languageName}: {rw.topicTitle}
                    </p>
                    <p className="text-[#52615C]">Score {rw.score}/{rw.total}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onClaimReward(rw.id)}
                    className="rounded-full bg-[#0F4C4C] px-3 py-1 font-semibold text-white cursor-pointer"
                  >
                    +{rw.bonusXp} XP
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Per-Language Progress Summary */}
      <section className="paper-card rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#1A2421]">Progress by Language</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {languages.map((lang) => {
            const p = progressByLang[lang.id];
            const total = lang.stats?.total_items ?? 1;
            const learned = p?.learnedIds.length ?? 0;
            const pct = Math.min(100, Math.round((learned / Math.max(1, total)) * 100));
            const acc =
              p && p.totalAnswered > 0
                ? `${Math.round((p.totalCorrect / p.totalAnswered) * 100)}%`
                : '—';
            return (
              <div key={lang.id} className="rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span>{lang.name}</span>
                  <span className="font-mono text-xs text-[#0F4C4C]">{pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E0D5]">
                  <div className="h-full rounded-full bg-[#0F4C4C]" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[11px] text-[#52615C]">
                  {learned}/{total} learned • {p?.xp ?? 0} XP • Accuracy {acc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Spaced Revision Queue */}
      <section className="paper-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1A2421] flex items-center gap-2">
              <BookmarkCheck className="h-5 w-5 text-[#B85C32]" />
              <span>{meta.name} Revision Queue ({reviewItems.length})</span>
            </h2>
            <p className="text-sm text-[#52615C]">
              Items bookmarked during lessons or missed in quizzes appear here for quick revision.
            </p>
          </div>
          {reviewItems.length >= 2 && (
            <button
              type="button"
              onClick={() => onStartReviewQuiz(reviewItems)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C4C] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Quiz Review Queue</span>
            </button>
          )}
        </div>

        {reviewItems.length === 0 ? (
          <div className="rounded-xl bg-[#FAF9F6] border border-dashed border-[#DDD7CA] p-6 text-center text-sm text-[#52615C]">
            No {meta.name} items saved for revision yet. Bookmark tricky entries in Lessons or take a quiz!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {reviewItems.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-4"
              >
                <div className="space-y-1">
                  <p className="font-semibold text-[#1A2421]">{item.primaryText}</p>
                  <p className="text-sm text-[#384642]">
                    {item.meaningEn ?? item.meaningAlt ?? '—'}
                  </p>
                  <p className="text-[11px] font-mono text-[#52615C]">{item.topicLabel}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <AudioPlayButton
                    text={item.transliteration ?? item.primaryText}
                    languageName={meta.name}
                    languageId={meta.id}
                    compact
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveReview(item.id)}
                    aria-label="Remove from review"
                    className="rounded-full p-1.5 text-[#52615C] hover:bg-[#FCEEF2] hover:text-[#9F1239] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
