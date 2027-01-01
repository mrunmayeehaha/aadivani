import { useCallback, useEffect, useState } from 'react';
import {
  BookmarkCheck,
  BookOpen,
  Cloud,
  CloudOff,
  Compass,
  Home,
  Settings,
  UserCircle2,
} from 'lucide-react';
import { DEFAULT_LANGUAGES_FALLBACK, loadLanguageRegistry } from './data/languageRegistry';
import { loadLanguageDataset, loadValidationReport } from './data/datasetLoader';
import { useAppStore } from './store/useAppStore';
import type {
  DatasetLoadResult,
  LanguageId,
  LanguageMeta,
  NormalizedItem,
  QuizQuestion,
} from './types/language';
import { generateQuizQuestions } from './utils/quizGenerator';
import { OverviewView } from './components/OverviewView';
import { LessonsWorkspace } from './components/LessonsWorkspace';
import { QuizRunner } from './components/QuizRunner';
import { ExploreAuditView } from './components/ExploreAuditView';
import { ReviewRewardsView } from './components/ReviewRewardsView';
import { SettingsView } from './components/SettingsView';
import { AuthModal } from './components/AuthModal';

type ViewId = 'home' | 'lessons' | 'explore' | 'review' | 'settings' | 'quiz';

export default function App() {
  const store = useAppStore();
  const [languages, setLanguages] = useState<LanguageMeta[]>(DEFAULT_LANGUAGES_FALLBACK);
  const [dataset, setDataset] = useState<DatasetLoadResult | null>(null);
  const [loadingDataset, setLoadingDataset] = useState(true);
  const [customOverrides, setCustomOverrides] = useState<Record<LanguageId, unknown>>({});
  const [validationReport, setValidationReport] = useState<Record<string, unknown> | null>(null);
  const [view, setView] = useState<ViewId>('home');
  const [authOpen, setAuthOpen] = useState(false);

  // Active quiz session state
  const [quizTitle, setQuizTitle] = useState('');
  const [quizSourceItems, setQuizSourceItems] = useState<NormalizedItem[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);

  useEffect(() => {
    loadLanguageRegistry().then((list) => {
      setLanguages(list);
    });
    loadValidationReport().then((rep) => setValidationReport(rep));
  }, []);

  const activeMeta =
    languages.find((l) => l.id === store.activeLanguageId) ?? languages[0];

  useEffect(() => {
    let cancelled = false;
    setLoadingDataset(true);
    loadLanguageDataset(activeMeta, customOverrides[activeMeta.id] ?? null).then((res) => {
      if (!cancelled) {
        setDataset(res);
        setLoadingDataset(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeMeta, customOverrides]);

  const handleSelectLanguage = useCallback(
    (id: LanguageId, goToLessons = false) => {
      store.setActiveLanguageId(id);
      if (goToLessons) setView('lessons');
    },
    [store]
  );

  const launchQuiz = useCallback(
    (title: string, items: NormalizedItem[]) => {
      if (!dataset) return;
      const qs = generateQuizQuestions(items, dataset.items, {
        maxQuestions: 8,
        scriptPreference: store.quizScriptPreference,
        includeListening: store.includeListeningInQuiz,
        allowNeedsReview: activeMeta.id === 'ahirani',
      });
      setQuizTitle(title);
      setQuizSourceItems(items);
      setQuizQuestions(qs);
      setView('quiz');
    },
    [activeMeta.id, dataset, store.includeListeningInQuiz, store.quizScriptPreference]
  );

  const retryQuiz = useCallback(() => {
    if (!dataset) return;
    setQuizQuestions(
      generateQuizQuestions(quizSourceItems, dataset.items, {
        maxQuestions: 8,
        scriptPreference: store.quizScriptPreference,
        includeListening: store.includeListeningInQuiz,
        allowNeedsReview: activeMeta.id === 'ahirani',
      })
    );
  }, [activeMeta.id, dataset, quizSourceItems, store.includeListeningInQuiz, store.quizScriptPreference]);

  const activeProgress = store.getProgress(activeMeta.id);

  const navItems: Array<{ id: ViewId; label: string; icon: typeof Home; badge?: number }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'lessons', label: 'Lessons', icon: BookOpen },
    { id: 'explore', label: 'Dictionary', icon: Compass },
    { id: 'review', label: 'Review', icon: BookmarkCheck, badge: activeProgress.reviewIds.length || undefined },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EF] text-[#1A2421]">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#DDD7CA] bg-[#F6F4EF]/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setView('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0F4C4C] text-[#F6F4EF] font-display text-lg font-semibold">
              L
            </span>
            <span className="font-display text-xl font-semibold tracking-tight text-[#1A2421]">
              LinguaRoot
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1 rounded-full border border-[#DDD7CA] bg-white/80 p-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id || (view === 'quiz' && item.id === 'lessons');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active ? 'bg-[#0F4C4C] text-white' : 'text-[#52615C] hover:text-[#1A2421]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-mono ${active ? 'bg-white/20 text-white' : 'bg-[#F9EBE4] text-[#9E4C27]'}`}>
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Active Language Picker + Sync + Auth */}
          <div className="flex items-center gap-2">
            <select
              aria-label="Active language"
              value={activeMeta.id}
              onChange={(e) => handleSelectLanguage(e.target.value, false)}
              className="rounded-full border border-[#DDD7CA] bg-white px-3 py-1.5 text-xs font-semibold text-[#1A2421] focus:border-[#0F4C4C] focus:outline-none cursor-pointer"
            >
              {languages.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} {l.tier === 'primary' ? '★' : ''}
                </option>
              ))}
            </select>

            <span
              title={`Sync status: ${store.syncStatus}`}
              className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                store.syncStatus === 'offline'
                  ? 'bg-[#FEF3E2] text-[#9A5B13]'
                  : store.syncStatus === 'pending'
                    ? 'bg-[#F9EBE4] text-[#9E4C27]'
                    : 'bg-[#E8F1F1] text-[#0F4C4C]'
              }`}
            >
              {store.syncStatus === 'offline' ? (
                <CloudOff className="h-3 w-3" />
              ) : (
                <Cloud className="h-3 w-3" />
              )}
              <span className="capitalize">{store.syncStatus}</span>
            </span>

            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              aria-label="Account and cloud sync"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD7CA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1A2421] hover:bg-[#EFECE4] cursor-pointer"
            >
              <UserCircle2 className="h-4 w-4 text-[#0F4C4C]" />
              <span className="hidden sm:inline">{store.authUserEmail ? 'Synced' : 'Guest'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {view === 'home' && (
          <OverviewView
            languages={languages}
            activeLanguageId={activeMeta.id}
            progressByLang={store.progressByLang}
            totalXp={store.totalXp}
            maxStreak={store.maxStreak}
            totalLearned={store.totalLearned}
            dailyGoalXp={store.dailyGoalXp}
            onSelectLanguage={handleSelectLanguage}
            onOpenAudit={() => setView('explore')}
          />
        )}

        {view !== 'home' && (loadingDataset || !dataset) && (
          <div className="paper-card rounded-2xl p-12 text-center text-sm text-[#52615C]">
            Loading {activeMeta.name} dataset…
          </div>
        )}

        {view === 'lessons' && dataset && !loadingDataset && (
          <LessonsWorkspace
            meta={activeMeta}
            dataset={dataset}
            progress={activeProgress}
            onToggleLearned={(itemId) => store.markItemLearned(activeMeta.id, itemId)}
            onToggleReview={(itemId) => store.toggleReviewItem(activeMeta.id, itemId)}
            onStartQuiz={launchQuiz}
          />
        )}

        {view === 'quiz' && dataset && (
          <QuizRunner
            meta={activeMeta}
            topicTitle={quizTitle}
            questions={quizQuestions}
            onClose={() => setView('lessons')}
            onFinish={(score, total, missed) =>
              store.recordQuizResult(activeMeta.id, activeMeta.name, quizTitle, score, total, missed)
            }
            onRetry={retryQuiz}
          />
        )}

        {view === 'explore' && dataset && !loadingDataset && (
          <ExploreAuditView
            meta={activeMeta}
            dataset={dataset}
            validationReport={validationReport}
          />
        )}

        {view === 'review' && dataset && !loadingDataset && (
          <ReviewRewardsView
            meta={activeMeta}
            dataset={dataset}
            languages={languages}
            progressByLang={store.progressByLang}
            rewards={store.rewards}
            todayStr={store.todayStr}
            onRemoveReview={(itemId) => store.toggleReviewItem(activeMeta.id, itemId)}
            onStartReviewQuiz={(items) => launchQuiz('Revision Queue', items)}
            onClaimReward={store.claimReward}
            onClaimDaily={store.claimDailyReward}
          />
        )}

        {view === 'settings' && (
          <SettingsView
            meta={activeMeta}
            dailyGoalXp={store.dailyGoalXp}
            quizScriptPreference={store.quizScriptPreference}
            includeListeningInQuiz={store.includeListeningInQuiz}
            isOnline={store.isOnline}
            isSyncing={store.isSyncing}
            syncQueue={store.syncQueue}
            lastSyncedAt={store.lastSyncedAt}
            onUpdateSettings={store.updateSettings}
            onSyncNow={store.flushSyncQueue}
            onImportCustomJson={(raw) =>
              setCustomOverrides((prev) => ({ ...prev, [activeMeta.id]: raw }))
            }
            onResetLanguage={() => store.resetProgress(activeMeta.id)}
            onResetAll={() => store.resetProgress()}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#DDD7CA] bg-[#F6F4EF]/95 backdrop-blur-md px-2 py-2 flex items-center justify-around"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.id || (view === 'quiz' && item.id === 'lessons');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-medium cursor-pointer ${
                active ? 'text-[#0F4C4C] font-semibold' : 'text-[#52615C]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer Attribution */}
      <footer className="hidden md:block border-t border-[#E5E0D5] bg-[#F6F4EF] py-5 text-center text-xs text-[#52615C]">
        LinguaRoot Capstone • Four Initial Languages: <strong>Nihali</strong> (Primary), Tiwa, Juang &amp; Ahirani • Built with transparent linguistic sources &amp; zero fabrication.
      </footer>

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        userEmail={store.authUserEmail}
      />
    </div>
  );
}