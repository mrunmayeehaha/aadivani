import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  Play,
  Sparkles,
} from 'lucide-react';
import type {
  DatasetLoadResult,
  LanguageMeta,
  LearnerProgress,
  NormalizedItem,
} from '../types/language';
import { AudioPlayButton } from './AudioPlayButton';

interface LessonsWorkspaceProps {
  meta: LanguageMeta;
  dataset: DatasetLoadResult;
  progress: LearnerProgress;
  onToggleLearned: (itemId: string) => void;
  onToggleReview: (itemId: string) => void;
  onStartQuiz: (topicTitle: string, items: NormalizedItem[]) => void;
}

export function LessonsWorkspace({
  meta,
  dataset,
  progress,
  onToggleLearned,
  onToggleReview,
  onStartQuiz,
}: LessonsWorkspaceProps) {
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    dataset.topics[0]?.id ?? 'all'
  );
  const [activeSubTab, setActiveSubTab] = useState<'study' | 'grammar'>('study');
  const [hideMeanings, setHideMeanings] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [showUnverified, setShowUnverified] = useState(true);

  const effectiveTopicId = dataset.topics.some((t) => t.id === selectedTopicId)
    ? selectedTopicId
    : dataset.topics[0]?.id ?? 'all';

  const activeTopic = dataset.topics.find((t) => t.id === effectiveTopicId);

  const topicItems = useMemo(() => {
    const base =
      effectiveTopicId === 'all'
        ? dataset.items
        : dataset.items.filter((i) => i.lessonTopic === effectiveTopicId);
    return showUnverified ? base : base.filter((i) => !i.isUnverified);
  }, [dataset.items, effectiveTopicId, showUnverified]);

  const learnedInTopic = topicItems.filter((i) => progress.learnedIds.includes(i.id)).length;
  const topicPct = topicItems.length > 0 ? Math.round((learnedInTopic / topicItems.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="paper-card rounded-2xl p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1A2421]">
              {meta.name} Lessons
            </h1>
            <span
              className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                meta.tier === 'primary'
                  ? 'bg-[#0F4C4C] text-white'
                  : 'bg-[#F9EBE4] text-[#9E4C27]'
              }`}
            >
              {meta.tier === 'primary' ? 'Primary Course' : 'Starter Module'}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#52615C]">
            {dataset.sourceTitle} • {dataset.clearItemsCount} clear
            {dataset.unverifiedItemsCount > 0 ? ` • ${dataset.unverifiedItemsCount} review-flagged` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-[#EFECE4] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveSubTab('study')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 cursor-pointer ${
                activeSubTab === 'study' ? 'bg-white text-[#1A2421] shadow-xs' : 'text-[#52615C]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Lessons</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('grammar')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 cursor-pointer ${
                activeSubTab === 'grammar' ? 'bg-white text-[#1A2421] shadow-xs' : 'text-[#52615C]'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Grammar &amp; Notes ({dataset.grammarNotes.length})</span>
            </button>
          </div>
        </div>
      </div>

      {activeSubTab === 'grammar' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dataset.grammarNotes.map((note) => (
            <article key={note.id} className="paper-card rounded-2xl p-5 space-y-2">
              <div className="flex items-start gap-2 text-[#0F4C4C]">
                <Sparkles className="h-4 w-4 mt-1 shrink-0" />
                <h2 className="font-display text-xl font-semibold text-[#1A2421]">
                  {note.title}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-[#384642]">{note.summary}</p>
              <p className="pt-2 border-t border-[#EFECE4] font-mono text-[11px] text-[#52615C]">
                Source: {note.source_ref}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5 items-start">
          {/* Topics Sidebar */}
          <aside className="paper-card rounded-2xl p-3 space-y-1 lg:sticky lg:top-20">
            <p className="px-3 pt-1 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#52615C]">
              Lesson Units ({dataset.topics.length})
            </p>
            {dataset.topics.map((topic) => {
              const itemsInUnit = dataset.items.filter((i) => i.lessonTopic === topic.id);
              const done = itemsInUnit.filter((i) => progress.learnedIds.includes(i.id)).length;
              const isSelected = topic.id === effectiveTopicId;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setSelectedTopicId(topic.id)}
                  className={`w-full rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#0F4C4C] text-white'
                      : 'text-[#1A2421] hover:bg-[#EFECE4]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-sm font-medium">
                    <span className="truncate">{topic.label}</span>
                    <span className={`font-mono text-[11px] ${isSelected ? 'text-white/80' : 'text-[#52615C]'}`}>
                      {done}/{topic.totalCount}
                    </span>
                  </div>
                  {topic.unverifiedCount > 0 && (
                    <p className={`mt-0.5 text-[10px] ${isSelected ? 'text-[#FDE68A]' : 'text-[#9A5B13]'}`}>
                      {topic.unverifiedCount} review-flagged
                    </p>
                  )}
                </button>
              );
            })}
          </aside>

          {/* Main Lesson Deck */}
          <div className="space-y-4">
            {/* Unit Toolbar */}
            <div className="paper-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1A2421]">
                  {activeTopic?.label ?? 'Lesson Entries'}
                </h2>
                <p className="text-xs text-[#52615C]">
                  {learnedInTopic} of {topicItems.length} learned ({topicPct}%)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHideMeanings((v) => !v);
                    setRevealedIds({});
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD7CA] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1A2421] hover:bg-[#EFECE4] cursor-pointer"
                >
                  {hideMeanings ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>{hideMeanings ? 'Show Meanings' : 'Self-Test Hide'}</span>
                </button>
                {dataset.unverifiedItemsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowUnverified((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      showUnverified
                        ? 'border-[#E6C79C] bg-[#FEF3E2] text-[#9A5B13]'
                        : 'border-[#DDD7CA] bg-white text-[#52615C]'
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{showUnverified ? 'Showing Flagged' : 'Clear Only'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onStartQuiz(activeTopic?.label ?? meta.name, topicItems)}
                  disabled={topicItems.length < 2}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#B85C32] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#9E4C27] disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Quiz This Unit</span>
                </button>
              </div>
            </div>

            {/* Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {topicItems.map((item) => {
                const isLearned = progress.learnedIds.includes(item.id);
                const isReview = progress.reviewIds.includes(item.id);
                const isHidden = hideMeanings && !revealedIds[item.id];

                return (
                  <article
                    key={item.id}
                    className={`paper-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition ${
                      isLearned ? 'border-[#0F4C4C]/40 bg-[#F4F9F9]' : ''
                    } ${item.isUnverified ? 'border-[#E6C79C]/80' : ''}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-mono uppercase tracking-wider text-[#52615C]">
                            {item.itemTypeLabel}
                            {item.originRemark && !item.originRemark.endsWith('.txt') ? ` • ${item.originRemark}` : ''}
                          </p>
                          <h3 className="text-xl font-semibold text-[#1A2421] leading-snug break-words">
                            {item.primaryText}
                          </h3>
                          {item.transliteration && item.transliteration !== item.primaryText && (
                            <p className="font-mono text-xs text-[#0F4C4C]">/{item.transliteration}/</p>
                          )}
                        </div>

                        <AudioPlayButton
                          text={item.transliteration ?? item.primaryText}
                          languageName={meta.name}
                          languageId={meta.id}
                          compact
                        />
                      </div>

                      {item.isUnverified && (
                        <div className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-[#FEF3E2] px-2.5 py-1.5 text-[11px] text-[#9A5B13]">
                          <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                          <span>Needs review: {item.confidenceNote}</span>
                        </div>
                      )}

                      <div className="mt-3">
                        {isHidden ? (
                          <button
                            type="button"
                            onClick={() => setRevealedIds((m) => ({ ...m, [item.id]: true }))}
                            className="w-full rounded-xl border border-dashed border-[#C9D8D8] bg-[#F6F4EF] px-3 py-2 text-xs font-medium text-[#0F4C4C] hover:bg-[#E8F1F1] cursor-pointer"
                          >
                            Tap to reveal meaning
                          </button>
                        ) : (
                          <div className="space-y-1.5">
                            {item.meaningEn && (
                              <p className="text-sm font-medium text-[#1A2421]">
                                <span className="text-xs font-normal text-[#52615C] mr-1.5">EN:</span>
                                {item.meaningEn}
                              </p>
                            )}
                            {item.meaningAlt && (
                              <p className="text-sm text-[#384642]">
                                <span className="text-xs text-[#52615C] mr-1.5">{item.meaningAltLabel}:</span>
                                {item.meaningAlt}
                              </p>
                            )}
                            {item.pronunciationNote && (
                              <p className="text-xs text-[#52615C] leading-relaxed">
                                {item.pronunciationNote}
                              </p>
                            )}
                            {item.exampleSentence && (
                              <div className="mt-2 rounded-xl bg-[#F6F4EF] px-3 py-2 text-xs">
                                <p className="font-medium text-[#1A2421]">{item.exampleSentence}</p>
                                {item.exampleTranslation && (
                                  <p className="text-[#52615C] mt-0.5">{item.exampleTranslation}</p>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#EFECE4] flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-[#52615C] truncate">
                        {item.pageHint ?? meta.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleReview(item.id)}
                          aria-label={isReview ? 'Remove from review queue' : 'Add to review queue'}
                          className={`rounded-full p-1.5 border transition cursor-pointer ${
                            isReview
                              ? 'border-[#B85C32] bg-[#F9EBE4] text-[#B85C32]'
                              : 'border-[#DDD7CA] text-[#52615C] hover:bg-[#EFECE4]'
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" fill={isReview ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleLearned(item.id)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium border transition cursor-pointer ${
                            isLearned
                              ? 'border-[#0F4C4C] bg-[#0F4C4C] text-white'
                              : 'border-[#DDD7CA] bg-white text-[#1A2421] hover:bg-[#EFECE4]'
                          }`}
                        >
                          <Check className="h-3 w-3" />
                          <span>{isLearned ? 'Learned' : 'Mark'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}