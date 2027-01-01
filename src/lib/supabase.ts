import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { LanguageId, LearnerProgress } from '../types/language';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export async function syncProgressToSupabase(
  userId: string,
  progressByLang: Record<LanguageId, LearnerProgress>
): Promise<boolean> {
  if (!supabase) return false;
  const rows = Object.entries(progressByLang).map(([language_id, p]) => ({
    user_id: userId,
    language_id,
    xp: p.xp,
    daily_xp_today: p.dailyXpToday,
    streak_days: p.streakDays,
    last_study_date: p.lastStudyDate,
    learned_ids: p.learnedIds,
    review_ids: p.reviewIds,
    quizzes_completed: p.quizzesCompleted,
    total_correct: p.totalCorrect,
    total_answered: p.totalAnswered,
    updated_at: new Date().toISOString(),
  }));
  const { error } = await supabase.from('learner_progress').upsert(rows, {
    onConflict: 'user_id,language_id',
  });
  return !error;
}
