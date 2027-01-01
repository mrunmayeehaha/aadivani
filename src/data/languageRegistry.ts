import type { LanguageMeta, LanguageRegistry } from '../types/language';

const REGISTRY_CACHE_KEY = 'linguaroot_registry_v1';

// Strictly four initial languages — Santali is intentionally excluded.
export const DEFAULT_LANGUAGES_FALLBACK: LanguageMeta[] = [
  {
    id: 'nihali',
    name: 'Nihali',
    nativeLabel: 'Nihali / Nahali',
    iso639_3: 'nll',
    tier: 'primary',
    priority: 1,
    regionLabel: 'Buldhana district, Maharashtra',
    scriptSummary: 'Latin phonetic (CIIL)',
    altScriptLabel: 'Linguistic Note',
    datasetPath: '/data/nihali.json',
    csvPath: '/datasets/nihali.csv',
    guideName: 'Nihali Study Guide',
    accentColor: '#0F4C4C',
    shortDescription:
      "Primary capstone language — India's fascinating language isolate, built from K.S. Nagaraja's CIIL monograph (Grammar, Texts & Vocabulary).",
    sourceAttribution: 'K.S. Nagaraja, The Nihali Language (CIIL, Mysore)',
    enabled: true,
    officialPortalLinks: [
      { label: 'CIIL Mysore', url: 'https://www.ciil.org' },
      { label: 'Endangered Languages Project', url: 'https://www.endangeredlanguages.com' },
    ],
  },
  {
    id: 'tiwa',
    name: 'Tiwa',
    nativeLabel: 'তিৱা / Tiwa (Lalung)',
    iso639_3: 'lax',
    tier: 'starter',
    priority: 2,
    regionLabel: 'Assam & Meghalaya',
    scriptSummary: 'Khurang Morman & Assamese',
    altScriptLabel: 'Assamese',
    datasetPath: '/data/tiwa.json',
    csvPath: '/datasets/tiwa.csv',
    guideName: 'Tiwa Primer Guide',
    accentColor: '#B45309',
    shortDescription:
      'Starter module reusing all 153 genuine Tiwa Primer entries from the uploaded LinguaRoot prototype.',
    sourceAttribution: 'Tiwa Primer (reused from prototype)',
    enabled: true,
    officialPortalLinks: [{ label: 'CIIL Mysore', url: 'https://www.ciil.org' }],
  },
  {
    id: 'juang',
    name: 'Juang',
    nativeLabel: 'ଜୁଆଙ୍ଗ / Juang',
    iso639_3: 'jun',
    tier: 'starter',
    priority: 3,
    regionLabel: 'Keonjhar & Dhenkanal, Odisha',
    scriptSummary: 'Odia script (CIIL–NCERT)',
    altScriptLabel: 'Odia',
    datasetPath: '/data/juang.json',
    csvPath: '/datasets/juang.csv',
    guideName: 'Juang Primer Guide',
    accentColor: '#1D4ED8',
    shortDescription:
      'Starter module reusing all 120 verified Juang Primer entries from the uploaded LinguaRoot prototype.',
    sourceAttribution: 'CIIL–NCERT Juang Primer (2024)',
    enabled: true,
    officialPortalLinks: [
      { label: 'ePathshala', url: 'https://epathshala.nic.in' },
      { label: 'DIKSHA', url: 'https://diksha.gov.in' },
    ],
  },
  {
    id: 'ahirani',
    name: 'Ahirani',
    nativeLabel: 'अहिराणी / Ahirani',
    iso639_3: 'ahr',
    tier: 'starter',
    priority: 4,
    regionLabel: 'Khandesh, Maharashtra',
    scriptSummary: 'Devanagari',
    altScriptLabel: 'Hindi',
    datasetPath: '/data/ahirani.json',
    csvPath: '/datasets/ahirani.csv',
    guideName: 'Ahirani Dictionary Audit',
    accentColor: '#9F1239',
    shortDescription:
      'Starter module audited across 6,982 dictionary rows (parts 01–05) with transparent OCR & encoding review flags.',
    sourceAttribution: 'Uploaded Ahirani Dictionary TXT (6,982 rows audited)',
    enabled: true,
    officialPortalLinks: [{ label: 'CIIL Mysore', url: 'https://www.ciil.org' }],
  },
];

export async function loadLanguageRegistry(): Promise<LanguageMeta[]> {
  try {
    const res = await fetch('/data/languages.registry.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as LanguageRegistry;
    if (!Array.isArray(data.languages) || data.languages.length === 0) {
      throw new Error('Registry missing languages array');
    }
    const enabled = data.languages
      .filter((l) => l.enabled !== false)
      .sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99));
    try {
      localStorage.setItem(REGISTRY_CACHE_KEY, JSON.stringify(enabled));
    } catch {
      // ignore storage quota
    }
    return enabled;
  } catch {
    try {
      const cached = localStorage.getItem(REGISTRY_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as LanguageMeta[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fall through
    }
    return DEFAULT_LANGUAGES_FALLBACK;
  }
}
