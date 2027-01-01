-- ===========================================================================
-- LinguaRoot Supabase PostgreSQL Schema (Row-Level Security Enabled)
-- Initial scope: Nihali (primary), Tiwa, Juang, Ahirani (NO Santali)
-- ===========================================================================

create extension if not exists "pgcrypto";

-- 1. Dynamic Language Registry
create table if not exists public.languages (
  id text primary key check (id ~ '^[a-z0-9_]+$'),
  name text not null,
  native_label text not null,
  iso_639_3 char(3) not null,
  tier text not null check (tier in ('primary', 'starter', 'expansion')),
  region_label text not null,
  script_summary text not null,
  alt_script_label text not null,
  source_attribution text not null,
  enabled boolean not null default true,
  priority integer not null default 10,
  created_at timestamptz not null default now()
);

-- Seed initial four languages ONLY
insert into public.languages (id, name, native_label, iso_639_3, tier, region_label, script_summary, alt_script_label, source_attribution, priority)
values
  ('nihali', 'Nihali', 'Nihali / Nahali', 'nll', 'primary', 'Buldhana district, Maharashtra', 'Latin phonetic (CIIL)', 'Linguistic Note', 'K.S. Nagaraja, The Nihali Language (CIIL, Mysore)', 1),
  ('tiwa', 'Tiwa', 'তিৱা / Tiwa (Lalung)', 'lax', 'starter', 'Assam & Meghalaya', 'Khurang Morman & Assamese', 'Assamese', 'Tiwa Primer (reused from prototype)', 2),
  ('juang', 'Juang', 'ଜୁଆଙ୍ଗ / Juang', 'jun', 'starter', 'Keonjhar & Dhenkanal, Odisha', 'Odia script (CIIL–NCERT)', 'Odia', 'CIIL–NCERT Juang Primer (2024)', 3),
  ('ahirani', 'Ahirani', 'अहिराणी / Ahirani', 'ahr', 'starter', 'Khandesh, Maharashtra', 'Devanagari', 'Hindi', 'Uploaded Ahirani Dictionary TXT (6,982 rows audited)', 4)
on conflict (id) do update set
  name = excluded.name,
  tier = excluded.tier,
  priority = excluded.priority;

-- 2. Common Lexical & Lesson Entries
create table if not exists public.language_items (
  id text primary key,
  language_id text not null references public.languages(id) on delete cascade,
  lesson_topic text not null,
  item_type text not null,
  primary_text text not null,
  transliteration text,
  pronunciation_note text,
  meaning_en text,
  meaning_alt text,
  meaning_alt_label text not null default 'Alt Meaning',
  example_sentence text,
  example_translation text,
  grammar_tag text,
  origin_remark text,
  source_title text not null,
  page_hint text,
  confidence_status text not null check (confidence_status in ('clear', 'needs_review')),
  confidence_note text not null default 'clear',
  review_flags text[] not null default '{}',
  raw_source text,
  created_at timestamptz not null default now()
);

create index if not exists idx_language_items_lang_topic on public.language_items(language_id, lesson_topic);
create index if not exists idx_language_items_status on public.language_items(confidence_status);

-- 3. Learner Profiles & Overall Progress (per authenticated user)
create table if not exists public.learner_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  language_id text not null references public.languages(id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  daily_xp_today integer not null default 0 check (daily_xp_today >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  last_study_date date,
  learned_ids text[] not null default '{}',
  review_ids text[] not null default '{}',
  quizzes_completed integer not null default 0 check (quizzes_completed >= 0),
  total_correct integer not null default 0 check (total_correct >= 0),
  total_answered integer not null default 0 check (total_answered >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, language_id)
);

-- 4. Quiz Attempts Log
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  language_id text not null references public.languages(id) on delete cascade,
  topic_id text not null,
  score integer not null check (score >= 0),
  total integer not null check (total > 0),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  created_at timestamptz not null default now()
);

-- 5. Sync Queue Audit / Rewards Log
create table if not exists public.learner_rewards (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  language_id text not null references public.languages(id) on delete cascade,
  reward_type text not null check (reward_type in ('daily', 'exercise')),
  bonus_xp integer not null check (bonus_xp >= 0),
  claimed_at timestamptz not null default now()
);

-- ===========================================================================
-- Row-Level Security (RLS)
-- ===========================================================================
alter table public.languages enable row level security;
alter table public.language_items enable row level security;
alter table public.learner_progress enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.learner_rewards enable row level security;

-- Public read access to language registry & verified items
create policy "Public can read languages" on public.languages for select using (true);
create policy "Public can read language_items" on public.language_items for select using (true);

-- Strict user-scoped access to learner progress, quizzes & rewards
create policy "Users manage own progress" on public.learner_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own quiz_attempts" on public.quiz_attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own rewards" on public.learner_rewards
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
