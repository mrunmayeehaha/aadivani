import { useCallback, useEffect, useState } from 'react';
import type {
  ExerciseReward,
  LanguageId,
  LearnerProgress,
  QuizScriptPreference,
  RewardsState,
  SyncQueueEvent,
  SyncStatusKind,
} from '../types/language';
import { isSupabaseConfigured, supabase, syncProgressToSupabase } from '../lib/supabase';

const STORE_KEY = 'linguaroot_state_v2';

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyProgress(): LearnerProgress {
  return {
    xp: 0,
    dailyXpToday: 0,
    streakDays: 0,
    lastStudyDate: null,
    learnedIds: [],
    reviewIds: [],
    quizzesCompleted: 0,
    totalCorrect: 0,
    totalAnswered: 0,
  };
}

interface PersistedState {
  activeLanguageId: LanguageId;
  dailyGoalXp: number;
  quizScriptPreference: QuizScriptPreference;
  includeListeningInQuiz: boolean;
  progressByLang: Record<LanguageId, LearnerProgress>;
  rewards: RewardsState;
  syncQueue: SyncQueueEvent[];
  lastSyncedAt: string | null;
}

const DEFAULT_STATE: PersistedState = {
  activeLanguageId: 'nihali',
  dailyGoalXp: 40,
  quizScriptPreference: 'all',
  includeListeningInQuiz: true,
  progressByLang: {
    nihali: emptyProgress(),
    tiwa: emptyProgress(),
    juang: emptyProgress(),
    ahirani: emptyProgress(),
  },
  rewards: {
    lastDailyRewardDate: null,
    dailyRewardsClaimedCount: 0,
    pendingExerciseRewards: [],
    claimedExerciseRewardsCount: 0,
    totalBonusXpClaimed: 0,
  },
  syncQueue: [],
  lastSyncedAt: null,
};

function readPersisted(): PersistedState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      progressByLang: {
        ...DEFAULT_STATE.progressByLang,
        ...(parsed.progressByLang || {}),
      },
      rewards: {
        ...DEFAULT_STATE.rewards,
        ...(parsed.rewards || {}),
      },
      syncQueue: Array.isArray(parsed.syncQueue) ? parsed.syncQueue : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useAppStore() {
  const [state, setState] = useState<PersistedState>(readPersisted);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [authUserEmail, setAuthUserEmail] = useState<string | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota
    }
  }, [state]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setAuthUserEmail(data.session?.user?.email ?? null);
      setAuthUserId(data.session?.user?.id ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUserEmail(session?.user?.email ?? null);
      setAuthUserId(session?.user?.id ?? null);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const bumpStreakAndXp = useCallback((prev: LearnerProgress, addXp: number): LearnerProgress => {
    const today = todayStr();
    let streak = prev.streakDays;
    let dailyXp = prev.lastStudyDate === today ? prev.dailyXpToday : 0;
    if (prev.lastStudyDate !== today) {
      if (prev.lastStudyDate) {
        const diffDays = Math.round(
          (new Date(today).getTime() - new Date(prev.lastStudyDate).getTime()) / 86_400_000
        );
        streak = diffDays === 1 ? Math.max(1, prev.streakDays + 1) : 1;
      } else {
        streak = 1;
      }
    }
    dailyXp += addXp;
    return {
      ...prev,
      xp: prev.xp + addXp,
      dailyXpToday: dailyXp,
      streakDays: streak,
      lastStudyDate: today,
    };
  }, []);

  const pushEvent = useCallback((type: SyncQueueEvent['type'], summary: string): SyncQueueEvent => {
    return {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      summary,
      createdAt: new Date().toISOString(),
    };
  }, []);

  const setActiveLanguageId = useCallback((languageId: LanguageId) => {
    setState((s) => ({
      ...s,
      activeLanguageId: languageId,
      progressByLang: s.progressByLang[languageId]
        ? s.progressByLang
        : { ...s.progressByLang, [languageId]: emptyProgress() },
    }));
  }, []);

  const getProgress = useCallback(
    (languageId: LanguageId): LearnerProgress => {
      return state.progressByLang[languageId] ?? emptyProgress();
    },
    [state.progressByLang]
  );

  const markItemLearned = useCallback(
    (languageId: LanguageId, itemId: string) => {
      setState((s) => {
        const curr = s.progressByLang[languageId] ?? emptyProgress();
        if (curr.learnedIds.includes(itemId)) {
          return {
            ...s,
            progressByLang: {
              ...s.progressByLang,
              [languageId]: {
                ...curr,
                learnedIds: curr.learnedIds.filter((id) => id !== itemId),
              },
            },
          };
        }
        const updated = bumpStreakAndXp(
          { ...curr, learnedIds: [...curr.learnedIds, itemId] },
          5
        );
        return {
          ...s,
          progressByLang: { ...s.progressByLang, [languageId]: updated },
          syncQueue: [...s.syncQueue.slice(-49), pushEvent('ITEM_LEARNED', `Learned ${itemId} (${languageId})`)],
        };
      });
    },
    [bumpStreakAndXp, pushEvent]
  );

  const toggleReviewItem = useCallback(
    (languageId: LanguageId, itemId: string) => {
      setState((s) => {
        const curr = s.progressByLang[languageId] ?? emptyProgress();
        const exists = curr.reviewIds.includes(itemId);
        const nextReview = exists
          ? curr.reviewIds.filter((id) => id !== itemId)
          : [...curr.reviewIds, itemId];
        return {
          ...s,
          progressByLang: {
            ...s.progressByLang,
            [languageId]: { ...curr, reviewIds: nextReview },
          },
          syncQueue: [
            ...s.syncQueue.slice(-49),
            pushEvent('REVIEW_UPDATED', `${exists ? 'Removed' : 'Saved'} ${itemId} in review (${languageId})`),
          ],
        };
      });
    },
    [pushEvent]
  );

  const recordQuizResult = useCallback(
    (languageId: LanguageId, languageName: string, topicTitle: string, score: number, total: number, missedIds: string[]) => {
      const earnedXp = score * 10 + (score === total && total > 0 ? 15 : 0);
      setState((s) => {
        const curr = s.progressByLang[languageId] ?? emptyProgress();
        const mergedReview = Array.from(new Set([...curr.reviewIds, ...missedIds]));
        const updated = bumpStreakAndXp(
          {
            ...curr,
            reviewIds: mergedReview,
            quizzesCompleted: curr.quizzesCompleted + 1,
            totalCorrect: curr.totalCorrect + score,
            totalAnswered: curr.totalAnswered + total,
          },
          earnedXp
        );
        const reward: ExerciseReward = {
          id: `rw_${Date.now()}`,
          languageId,
          languageName,
          topicTitle,
          score,
          total,
          bonusXp: score === total ? 20 : 10,
          earnedAt: new Date().toISOString(),
        };
        return {
          ...s,
          progressByLang: { ...s.progressByLang, [languageId]: updated },
          rewards: {
            ...s.rewards,
            pendingExerciseRewards: [...s.rewards.pendingExerciseRewards, reward],
          },
          syncQueue: [
            ...s.syncQueue.slice(-49),
            pushEvent('QUIZ_COMPLETED', `${languageName} ${topicTitle}: ${score}/${total} (+${earnedXp} XP)`),
          ],
        };
      });
      return earnedXp;
    },
    [bumpStreakAndXp, pushEvent]
  );

  const claimReward = useCallback(
    (rewardId: string) => {
      setState((s) => {
        const found = s.rewards.pendingExerciseRewards.find((r) => r.id === rewardId);
        if (!found) return s;
        const curr = s.progressByLang[found.languageId] ?? emptyProgress();
        const updated = bumpStreakAndXp(curr, found.bonusXp);
        return {
          ...s,
          progressByLang: { ...s.progressByLang, [found.languageId]: updated },
          rewards: {
            ...s.rewards,
            pendingExerciseRewards: s.rewards.pendingExerciseRewards.filter((r) => r.id !== rewardId),
            claimedExerciseRewardsCount: s.rewards.claimedExerciseRewardsCount + 1,
            totalBonusXpClaimed: s.rewards.totalBonusXpClaimed + found.bonusXp,
          },
          syncQueue: [...s.syncQueue.slice(-49), pushEvent('REWARD_CLAIMED', `Claimed +${found.bonusXp} bonus XP`)],
        };
      });
    },
    [bumpStreakAndXp, pushEvent]
  );

  const claimDailyReward = useCallback(() => {
    const today = todayStr();
    setState((s) => {
      if (s.rewards.lastDailyRewardDate === today) return s;
      const curr = s.progressByLang[s.activeLanguageId] ?? emptyProgress();
      const updated = bumpStreakAndXp(curr, 15);
      return {
        ...s,
        progressByLang: { ...s.progressByLang, [s.activeLanguageId]: updated },
        rewards: {
          ...s.rewards,
          lastDailyRewardDate: today,
          dailyRewardsClaimedCount: s.rewards.dailyRewardsClaimedCount + 1,
          totalBonusXpClaimed: s.rewards.totalBonusXpClaimed + 15,
        },
        syncQueue: [...s.syncQueue.slice(-49), pushEvent('REWARD_CLAIMED', 'Claimed daily streak bonus (+15 XP)')],
      };
    });
  }, [bumpStreakAndXp, pushEvent]);

  const flushSyncQueue = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (!isOnline) {
      return { ok: false, message: 'Currently offline. Changes remain safely queued locally.' };
    }
    setIsSyncing(true);
    try {
      if (isSupabaseConfigured && authUserId) {
        const synced = await syncProgressToSupabase(authUserId, state.progressByLang);
        if (!synced) {
          return { ok: false, message: 'Supabase sync returned an error. Kept in local queue.' };
        }
        setState((s) => ({
          ...s,
          syncQueue: [],
          lastSyncedAt: new Date().toISOString(),
        }));
        return { ok: true, message: 'Progress synced to Supabase cloud account.' };
      }
      setState((s) => ({
        ...s,
        syncQueue: [],
        lastSyncedAt: new Date().toISOString(),
      }));
      return {
        ok: true,
        message: 'Local offline queue checkpointed (connect Supabase in .env.local for cloud sync).',
      };
    } finally {
      setIsSyncing(false);
    }
  }, [authUserId, isOnline, state.progressByLang]);

  const updateSettings = useCallback(
    (patch: Partial<Pick<PersistedState, 'dailyGoalXp' | 'quizScriptPreference' | 'includeListeningInQuiz'>>) => {
      setState((s) => ({ ...s, ...patch }));
    },
    []
  );

  const resetProgress = useCallback((languageId?: LanguageId) => {
    setState((s) => {
      if (languageId) {
        return {
          ...s,
          progressByLang: { ...s.progressByLang, [languageId]: emptyProgress() },
        };
      }
      return DEFAULT_STATE;
    });
  }, []);

  const totalXp = Object.values(state.progressByLang).reduce((acc, p) => acc + p.xp, 0);
  const maxStreak = Object.values(state.progressByLang).reduce((acc, p) => Math.max(acc, p.streakDays), 0);
  const totalLearned = Object.values(state.progressByLang).reduce((acc, p) => acc + p.learnedIds.length, 0);
  const totalReviewCount = Object.values(state.progressByLang).reduce((acc, p) => acc + p.reviewIds.length, 0);

  const syncStatus: SyncStatusKind = !isOnline
    ? 'offline'
    : state.syncQueue.length > 0
      ? 'pending'
      : 'synced';

  return {
    activeLanguageId: state.activeLanguageId,
    dailyGoalXp: state.dailyGoalXp,
    quizScriptPreference: state.quizScriptPreference,
    includeListeningInQuiz: state.includeListeningInQuiz,
    progressByLang: state.progressByLang,
    rewards: state.rewards,
    syncQueue: state.syncQueue,
    lastSyncedAt: state.lastSyncedAt,
    isOnline,
    isSyncing,
    syncStatus,
    authUserEmail,
    authUserId,
    totalXp,
    maxStreak,
    totalLearned,
    totalReviewCount,
    todayStr: todayStr(),
    setActiveLanguageId,
    getProgress,
    markItemLearned,
    toggleReviewItem,
    recordQuizResult,
    claimReward,
    claimDailyReward,
    flushSyncQueue,
    updateSettings,
    resetProgress,
  };
}