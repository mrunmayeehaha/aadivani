import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Flame,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { LanguageId, LanguageMeta, LearnerProgress } from '../types/language';

interface OverviewViewProps {
  languages: LanguageMeta[];
  activeLanguageId: LanguageId;
  progressByLang: Record<LanguageId, LearnerProgress>;
  totalXp: number;
  maxStreak: number;
  totalLearned: number;
  dailyGoalXp: number;
  onSelectLanguage: (id: LanguageId, goToLessons?: boolean) => void;
  onOpenAudit: () => void;
}

export function OverviewView({
  languages,
  activeLanguageId,
  progressByLang,
  totalXp,
  maxStreak,
  totalLearned,
  dailyGoalXp,
  onSelectLanguage,
  onOpenAudit,
}: OverviewViewProps) {
  const primary = languages.find((l) => l.tier === 'primary') ?? languages[0];
  const activeProgress = progressByLang[activeLanguageId];
  const dailyPct = Math.min(100, Math.round(((activeProgress?.dailyXpToday ?? 0) / Math.max(1, dailyGoalXp)) * 100));

  return (
    <div className="space-y-8">
      {/* Editorial Hero */}
      <section className="paper-card relative overflow-hidden rounded-3xl">
        <div className="relative h-64 sm:h-72 md:h-80 w-full overflow-hidden">
          <img
            src="/images/hero.jpg"
            alt="Stylized Satpuda hills, river valleys, and community elders representing LinguaRoot languages"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#102626]/92 via-[#102626]/48 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide uppercase text-[#E6DFC8]">
              <span>Four Initial Languages</span>
              <span>•</span>
              <span>Offline-First</span>
              <span>•</span>
              <span>Verified Linguistic Sources</span>
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-tight">
              Living roots of Indian languages.
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm sm:text-base text-white/88 leading-relaxed">
              Learn <strong>Nihali</strong> as our primary deep-dive language, alongside starter modules for{' '}
              <strong>Tiwa</strong>, <strong>Juang</strong>, and <strong>Ahirani</strong> — built from genuine monographs, primers, and audited dictionaries.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {primary && (
                <button
                  type="button"
                  onClick={() => onSelectLanguage(primary.id, true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#B85C32] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#9E4C27] cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Start {primary.name} (Primary)</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAudit}
                className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/12 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-xs transition hover:bg-white/22 cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Inspect Data Audit</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Progress Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="paper-card rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#52615C]">
            <Award className="h-4 w-4 text-[#0F4C4C]" />
            <span>Total XP</span>
          </div>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[#1A2421]">{totalXp}</p>
        </div>
        <div className="paper-card rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#52615C]">
            <Flame className="h-4 w-4 text-[#B85C32]" />
            <span>Study Streak</span>
          </div>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[#1A2421]">
            {maxStreak} <span className="text-sm font-sans font-normal text-[#52615C]">days</span>
          </p>
        </div>
        <div className="paper-card rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#52615C]">
            <BookOpen className="h-4 w-4 text-[#0F4C4C]" />
            <span>Entries Learned</span>
          </div>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[#1A2421]">{totalLearned}</p>
        </div>
        <div className="paper-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#52615C]">
            <span>Daily Goal</span>
            <span className="font-mono text-[#0F4C4C]">{dailyPct}%</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFECE4]">
            <div
              className="h-full rounded-full bg-[#0F4C4C] transition-all duration-300"
              style={{ width: `${dailyPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-[#52615C]">
            {activeProgress?.dailyXpToday ?? 0} / {dailyGoalXp} XP today
          </p>
        </div>
      </section>

      {/* Four-Language Registry Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1A2421]">
              Choose a Language
            </h2>
            <p className="mt-1 text-sm text-[#52615C]">
              Driven dynamically by <code className="font-mono text-xs bg-[#EFECE4] px-1.5 py-0.5 rounded">languages.registry.json</code> — one reusable engine for all four languages.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {languages.map((lang, idx) => {
            const p = progressByLang[lang.id];
            const learned = p?.learnedIds.length ?? 0;
            const total = lang.stats?.total_items ?? 0;
            const clear = lang.stats?.clear_items ?? 0;
            const review = lang.stats?.review_required_items ?? 0;
            const isPrimary = lang.tier === 'primary';
            const isActive = lang.id === activeLanguageId;

            return (
              <motion.article
                key={lang.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05, duration: 0.28 }}
                className={`paper-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between transition hover:-translate-y-0.5 ${
                  isPrimary ? 'md:col-span-2 bg-gradient-to-br from-white via-white to-[#EEF4F3]' : ''
                } ${isActive ? 'ring-2 ring-[#0F4C4C]/30' : ''}`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-2xl font-semibold text-[#1A2421]">
                          {lang.name}
                        </h3>
                        <span className="font-mono text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EFECE4] text-[#52615C]">
                          {lang.iso639_3}
                        </span>
                        <span
                          className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                            isPrimary
                              ? 'bg-[#0F4C4C] text-white'
                              : 'bg-[#F9EBE4] text-[#9E4C27]'
                          }`}
                        >
                          {isPrimary ? 'Primary Language' : 'Starter'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#52615C]">{lang.nativeLabel}</p>
                    </div>
                    <div className="text-right text-xs text-[#52615C]">
                      <div className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{lang.regionLabel}</span>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px]">{lang.scriptSummary}</p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#384642]">
                    {lang.shortDescription}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-lg bg-[#F6F4EF] px-2.5 py-1 text-[#1A2421]">
                      <strong>{total}</strong> entries
                    </span>
                    <span className="rounded-lg bg-[#E8F1F1] px-2.5 py-1 text-[#0F4C4C]">
                      <strong>{clear}</strong> clear
                    </span>
                    {review > 0 && (
                      <span className="rounded-lg bg-[#FEF3E2] px-2.5 py-1 text-[#9A5B13]">
                        <strong>{review}</strong> review flagged
                      </span>
                    )}
                    {lang.stats?.topics_count ? (
                      <span className="rounded-lg bg-[#F6F4EF] px-2.5 py-1 text-[#52615C]">
                        <strong>{lang.stats.topics_count}</strong> lessons
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#EFECE4] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#52615C]">
                    Progress: <strong className="text-[#1A2421]">{learned}</strong> / {total} learned
                    {p?.quizzesCompleted ? ` • ${p.quizzesCompleted} quiz${p.quizzesCompleted > 1 ? 'zes' : ''}` : ''}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectLanguage(lang.id, true)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition cursor-pointer ${
                      isPrimary
                        ? 'bg-[#0F4C4C] text-white hover:bg-[#0B3A3A]'
                        : 'border border-[#0F4C4C]/30 bg-white text-[#0F4C4C] hover:bg-[#E8F1F1]'
                    }`}
                  >
                    <span>{isPrimary ? 'Open Full Course' : 'Open Starter Lessons'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
