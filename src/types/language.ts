export type CoreLanguageId = 'nihali' | 'tiwa' | 'juang' | 'ahirani';
export type LanguageId = string;

export type LanguageTier = 'primary' | 'starter' | 'expansion';
export type ConfidenceStatus = 'clear' | 'needs_review';
export type QuizScriptPreference = 'all' | 'en' | 'alt';

export interface LanguageStats {
  total_items: number;
  clear_items: number;
  review_required_items: number;
  topics_count: number;
  grammar_notes_count?: number;
}

export interface LanguageMeta {
  id: LanguageId;
  name: string;
  nativeLabel: string;
  iso639_3: string;
  tier: LanguageTier;
  priority: number;
  regionLabel: string;
  scriptSummary: string;
  altScriptLabel: string;
  datasetPath: string;
  csvPath?: string;
  guideName: string;
  accentColor: string;
  shortDescription: string;
  sourceAttribution: string;
  stats?: LanguageStats;
  enabled: boolean;
  officialPortalLinks: Array<{ label: string; url: string }>;
}

export interface LanguageRegistry {
  schema_version: string;
  generated_at: string;
  initial_scope_note: string;
  languages: LanguageMeta[];
}

export interface GrammarNote {
  id: string;
  title: string;
  summary: string;
  source_ref: string;
}

export interface NormalizedItem {
  id: string;
  languageId: LanguageId;
  lessonTopic: string;
  topicLabel: string;
  itemType: string;
  itemTypeLabel: string;
  primaryText: string;
  transliteration: string | null;
  pronunciationNote: string | null;
  meaningEn: string | null;
  meaningAlt: string | null;
  meaningAltLabel: string;
  exampleSentence: string | null;
  exampleTranslation: string | null;
  grammarTag: string | null;
  originRemark: string | null;
  sourceTitle: string;
  pageHint: string | null;
  confidenceStatus: ConfidenceStatus;
  confidenceNote: string;
  reviewFlags: string[];
  rawSource: string | null;
  isUnverified: boolean;
}

export interface TopicSummary {
  id: string;
  label: string;
  totalCount: number;
  clearCount: number;
  unverifiedCount: number;
}

export interface DatasetLoadResult {
  schemaVersion: string;
  languageId: LanguageId;
  detectedLanguage: string;
  nativeLabel: string | null;
  iso639_3: string | null;
  tier: LanguageTier;
  sourceTitle: string;
  sourceAttribution: string | null;
  legalNotice: string | null;
  sourcePath: string;
  isCustomImported: boolean;
  loadedFromCache: boolean;
  parseError: string | null;
  grammarNotes: GrammarNote[];
  items: NormalizedItem[];
  clearItemsCount: number;
  unverifiedItemsCount: number;
  topics: TopicSummary[];
  auditSummary?: Record<string, unknown> | null;
}

export type QuizQuestionKind =
  | 'meaning_en'
  | 'meaning_alt'
  | 'reverse_meaning'
  | 'listening'
  | 'letter_note';

export interface QuizQuestion {
  id: string;
  itemId: string;
  item: NormalizedItem;
  prompt: string;
  promptSubtext: string | null;
  questionKind: QuizQuestionKind;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface LearnerProgress {
  xp: number;
  dailyXpToday: number;
  streakDays: number;
  lastStudyDate: string | null;
  learnedIds: string[];
  reviewIds: string[];
  quizzesCompleted: number;
  totalCorrect: number;
  totalAnswered: number;
}

export interface ExerciseReward {
  id: string;
  languageId: LanguageId;
  languageName: string;
  topicTitle: string;
  score: number;
  total: number;
  bonusXp: number;
  earnedAt: string;
}

export interface RewardsState {
  lastDailyRewardDate: string | null;
  dailyRewardsClaimedCount: number;
  pendingExerciseRewards: ExerciseReward[];
  claimedExerciseRewardsCount: number;
  totalBonusXpClaimed: number;
}

export interface SyncQueueEvent {
  id: string;
  type:
    | 'QUIZ_COMPLETED'
    | 'ITEM_LEARNED'
    | 'REVIEW_UPDATED'
    | 'SETTINGS_UPDATED'
    | 'DATASET_IMPORTED'
    | 'REWARD_CLAIMED'
    | 'AUTH_SIGNED_IN';
  summary: string;
  createdAt: string;
}

export type SyncStatusKind = 'offline' | 'pending' | 'synced';