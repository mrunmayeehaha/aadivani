import type {
  ConfidenceStatus,
  DatasetLoadResult,
  GrammarNote,
  LanguageMeta,
  LanguageTier,
  NormalizedItem,
  TopicSummary,
} from '../types/language';

const CACHE_PREFIX = 'linguaroot_dataset_v1_';

const TOPIC_LABELS: Record<string, string> = {
  letters_and_sounds: 'Sounds & Script',
  pronouns_and_questions: 'Pronouns & Questions',
  numbers: 'Numbers & Counting',
  family: 'Family & Kinship',
  body_parts: 'Body Parts',
  body_and_community: 'Body & Community',
  food_and_household: 'Food & Household',
  nature_and_animals: 'Nature & Animals',
  objects_and_nature: 'Objects & Nature',
  nature_and_living: 'Nature & Living World',
  objects_and_tools: 'Everyday Objects & Tools',
  common_verbs: 'Common Actions & Verbs',
  adjectives_and_expressions: 'Qualities & Expressions',
  everyday_sentences: 'Phrases & Sentences',
  basic_phrases: 'Basic Phrases & Rhymes',
};

const TOPIC_ORDER = [
  'letters_and_sounds',
  'pronouns_and_questions',
  'numbers',
  'family',
  'body_parts',
  'body_and_community',
  'food_and_household',
  'nature_and_animals',
  'objects_and_nature',
  'nature_and_living',
  'objects_and_tools',
  'common_verbs',
  'adjectives_and_expressions',
  'everyday_sentences',
  'basic_phrases',
];

const ITEM_TYPE_LABELS: Record<string, string> = {
  letter_or_syllable: 'Sound / Mark',
  word: 'Word',
  phrase: 'Phrase / Sentence',
};

function cleanStr(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function formatSlug(slug: string): string {
  if (TOPIC_LABELS[slug]) return TOPIC_LABELS[slug];
  return slug
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(' ');
}

function normalizeStatus(rawStatus: unknown, confidenceNote: string): ConfidenceStatus {
  if (rawStatus === 'clear' || rawStatus === 'needs_review') return rawStatus;
  const lower = confidenceNote.trim().toLowerCase();
  if (lower === 'clear' || lower === 'verified') return 'clear';
  return 'needs_review';
}

export function normalizeLanguageDataset(
  meta: LanguageMeta,
  rawInput: unknown,
  sourcePath: string,
  options: { isCustomImported?: boolean; loadedFromCache?: boolean } = {}
): DatasetLoadResult {
  const baseError = (msg: string): DatasetLoadResult => ({
    schemaVersion: '1.0.0',
    languageId: meta.id,
    detectedLanguage: meta.name,
    nativeLabel: meta.nativeLabel,
    iso639_3: meta.iso639_3,
    tier: meta.tier,
    sourceTitle: meta.sourceAttribution,
    sourceAttribution: meta.sourceAttribution,
    legalNotice: null,
    sourcePath,
    isCustomImported: Boolean(options.isCustomImported),
    loadedFromCache: Boolean(options.loadedFromCache),
    parseError: msg,
    grammarNotes: [],
    items: [],
    clearItemsCount: 0,
    unverifiedItemsCount: 0,
    topics: [],
    auditSummary: null,
  });

  if (!rawInput || typeof rawInput !== 'object') {
    return baseError('Dataset JSON is empty or not a valid object.');
  }

  const record = rawInput as Record<string, unknown>;
  const rawItems = Array.isArray(record.items) ? record.items : null;
  if (!rawItems) {
    return baseError('Dataset JSON is missing an "items" array.');
  }

  const sourceTitle = cleanStr(record.source_title) ?? meta.sourceAttribution;
  const altDefault = cleanStr(record.alt_meaning_label) ?? meta.altScriptLabel;
  const seenIds = new Set<string>();
  const items: NormalizedItem[] = [];

  rawItems.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const obj = entry as Record<string, unknown>;
    const primaryText =
      cleanStr(obj.primary_text) ??
      cleanStr(obj.tiwa_text) ??
      cleanStr(obj.juang_text) ??
      cleanStr(obj.nihali_text) ??
      cleanStr(obj.ahirani_text) ??
      cleanStr(obj.word) ??
      cleanStr(obj.text);
    if (!primaryText) return;

    const rawId = cleanStr(obj.id) ?? `${meta.id}_${idx}`;
    const id = seenIds.has(rawId) ? `${rawId}_${idx}` : rawId;
    seenIds.add(id);

    const lessonTopic = cleanStr(obj.lesson_topic) ?? cleanStr(obj.topic) ?? 'general';
    const itemType = cleanStr(obj.item_type) ?? 'word';
    const confidenceNote = cleanStr(obj.confidence_note) ?? 'clear';
    const confidenceStatus = normalizeStatus(obj.confidence_status, confidenceNote);
    const reviewFlags = Array.isArray(obj.review_flags)
      ? obj.review_flags.filter((f): f is string => typeof f === 'string')
      : [];

    items.push({
      id,
      languageId: meta.id,
      lessonTopic,
      topicLabel: formatSlug(lessonTopic),
      itemType,
      itemTypeLabel: ITEM_TYPE_LABELS[itemType] ?? formatSlug(itemType),
      primaryText,
      transliteration: cleanStr(obj.transliteration),
      pronunciationNote:
        cleanStr(obj.pronunciation_note) ?? cleanStr(obj.script_or_pronunciation_note),
      meaningEn: cleanStr(obj.meaning_en),
      meaningAlt:
        cleanStr(obj.meaning_alt) ??
        cleanStr(obj.meaning_or) ??
        cleanStr(obj.meaning_as) ??
        cleanStr(obj.meaning_hi),
      meaningAltLabel: cleanStr(obj.meaning_alt_label) ?? altDefault,
      exampleSentence: cleanStr(obj.example_sentence),
      exampleTranslation: cleanStr(obj.example_translation),
      grammarTag: cleanStr(obj.grammar_tag),
      originRemark: cleanStr(obj.origin_remark),
      sourceTitle: cleanStr(obj.source_title) ?? sourceTitle,
      pageHint: cleanStr(obj.page_hint),
      confidenceStatus,
      confidenceNote,
      reviewFlags,
      rawSource: cleanStr(obj.raw_source),
      isUnverified: confidenceStatus !== 'clear',
    });
  });

  const topicMap = new Map<string, TopicSummary>();
  for (const item of items) {
    const existing = topicMap.get(item.lessonTopic);
    if (existing) {
      existing.totalCount += 1;
      if (item.isUnverified) existing.unverifiedCount += 1;
      else existing.clearCount += 1;
    } else {
      topicMap.set(item.lessonTopic, {
        id: item.lessonTopic,
        label: item.topicLabel,
        totalCount: 1,
        clearCount: item.isUnverified ? 0 : 1,
        unverifiedCount: item.isUnverified ? 1 : 0,
      });
    }
  }

  const topics = Array.from(topicMap.values()).sort((a, b) => {
    const ia = TOPIC_ORDER.indexOf(a.id);
    const ib = TOPIC_ORDER.indexOf(b.id);
    if (ia === -1 && ib === -1) return a.label.localeCompare(b.label);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  const grammarNotes: GrammarNote[] = Array.isArray(record.grammar_notes)
    ? (record.grammar_notes as GrammarNote[]).filter((g) => g && g.title && g.summary)
    : [];

  return {
    schemaVersion: cleanStr(record.schema_version) ?? '1.0.0',
    languageId: meta.id,
    detectedLanguage: cleanStr(record.language) ?? meta.name,
    nativeLabel: cleanStr(record.native_label) ?? meta.nativeLabel,
    iso639_3: cleanStr(record.iso_639_3) ?? meta.iso639_3,
    tier: ((cleanStr(record.tier) as LanguageTier) || meta.tier),
    sourceTitle,
    sourceAttribution: cleanStr(record.source_attribution) ?? meta.sourceAttribution,
    legalNotice: cleanStr(record.legal_notice),
    sourcePath,
    isCustomImported: Boolean(options.isCustomImported),
    loadedFromCache: Boolean(options.loadedFromCache),
    parseError: null,
    grammarNotes,
    items,
    clearItemsCount: items.filter((i) => !i.isUnverified).length,
    unverifiedItemsCount: items.filter((i) => i.isUnverified).length,
    topics,
    auditSummary:
      record.audit_summary && typeof record.audit_summary === 'object'
        ? (record.audit_summary as Record<string, unknown>)
        : null,
  };
}

export async function loadLanguageDataset(
  meta: LanguageMeta,
  customJson?: unknown | null
): Promise<DatasetLoadResult> {
  if (customJson) {
    return normalizeLanguageDataset(meta, customJson, 'Imported Local JSON', {
      isCustomImported: true,
    });
  }

  const cacheKey = `${CACHE_PREFIX}${meta.id}`;
  try {
    const res = await fetch(meta.datasetPath, { cache: 'force-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    try {
      localStorage.setItem(cacheKey, JSON.stringify(json));
    } catch {
      // ignore storage quota errors
    }
    return normalizeLanguageDataset(meta, json, meta.datasetPath);
  } catch {
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        return normalizeLanguageDataset(meta, JSON.parse(cached), meta.datasetPath, {
          loadedFromCache: true,
        });
      }
    } catch {
      // fall through
    }
    return normalizeLanguageDataset(meta, null, meta.datasetPath);
  }
}

export async function loadValidationReport(): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch('/data/validation_report.json', { cache: 'no-cache' });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}