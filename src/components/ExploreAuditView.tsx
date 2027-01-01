import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileJson,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { DatasetLoadResult, LanguageMeta } from '../types/language';
import { AudioPlayButton } from './AudioPlayButton';

interface ExploreAuditViewProps {
  meta: LanguageMeta;
  dataset: DatasetLoadResult;
  validationReport: Record<string, unknown> | null;
}

export function ExploreAuditView({
  meta,
  dataset,
  validationReport,
}: ExploreAuditViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'clear' | 'needs_review'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dataset.items.filter((item) => {
      if (statusFilter === 'clear' && item.isUnverified) return false;
      if (statusFilter === 'needs_review' && !item.isUnverified) return false;
      if (!q) return true;
      return (
        item.primaryText.toLowerCase().includes(q) ||
        (item.transliteration ?? '').toLowerCase().includes(q) ||
        (item.meaningEn ?? '').toLowerCase().includes(q) ||
        (item.meaningAlt ?? '').toLowerCase().includes(q) ||
        (item.pronunciationNote ?? '').toLowerCase().includes(q) ||
        item.topicLabel.toLowerCase().includes(q)
      );
    });
  }, [dataset.items, query, statusFilter]);

  const checks =
    validationReport?.checks && typeof validationReport.checks === 'object'
      ? (validationReport.checks as Record<string, boolean>)
      : null;

  const ahiraniAudit =
    validationReport?.ahirani_source_audit &&
    typeof validationReport.ahirani_source_audit === 'object'
      ? (validationReport.ahirani_source_audit as Record<string, unknown>)
      : null;

  return (
    <div className="space-y-6">
      {/* Validation Summary Banner */}
      {checks && (
        <section className="paper-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#0F4C4C]">
              <ShieldCheck className="h-5 w-5" />
              <h1 className="font-display text-2xl font-semibold text-[#1A2421]">
                Dictionary &amp; Data Integrity Audit
              </h1>
            </div>
            <span className="font-mono text-xs text-[#52615C]">
              Schema v{String(validationReport?.schema_version ?? '1.0.0')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {Object.entries(checks).map(([key, passed]) => (
              <div
                key={key}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 border ${
                  passed
                    ? 'border-[#C9D8D8] bg-[#E8F1F1] text-[#0F4C4C]'
                    : 'border-[#F2CDD6] bg-[#FCEEF2] text-[#9F1239]'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="font-mono">{key}</span>
              </div>
            ))}
          </div>

          {meta.id === 'ahirani' && ahiraniAudit && (
            <div className="rounded-xl border border-[#E6C79C] bg-[#FEF3E2] p-4 text-xs text-[#7C440D] space-y-1.5">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" />
                Ahirani Source Forensic Audit ({String(ahiraniAudit.total_source_rows_processed)} rows, parts 01–05)
              </p>
              <p>
                Detected heavy systemic font/OCR macro substitutions (e.g., <code className="font-mono">रोण</code>←र,{' '}
                <code className="font-mono">दोन</code>←द, <code className="font-mono">बिलबा</code>←बि,{' '}
                <code className="font-mono">चारपाई</code>←च, CJK UTF-16LE artifacts, ASCII symbols, and biblical proper nouns).
                Corrupted rows are preserved transparently with raw source text in{' '}
                <code className="font-mono">datasets/reports/ahirani_full_audit.csv</code> — zero text was fabricated.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <a
              href={meta.datasetPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD7CA] bg-white px-3 py-1.5 font-medium text-[#1A2421] hover:bg-[#EFECE4]"
            >
              <FileJson className="h-3.5 w-3.5 text-[#0F4C4C]" />
              <span>View {meta.name} JSON</span>
            </a>
            <a
              href="/data/validation_report.json"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD7CA] bg-white px-3 py-1.5 font-medium text-[#1A2421] hover:bg-[#EFECE4]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#0F4C4C]" />
              <span>Validation Report JSON</span>
            </a>
          </div>
        </section>
      )}

      {/* Search & Filter */}
      <section className="paper-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#52615C]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${meta.name} words, meanings, notes, topics…`}
              className="w-full rounded-full border border-[#DDD7CA] bg-[#FAF9F6] pl-10 pr-4 py-2 text-sm focus:border-[#0F4C4C] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="inline-flex rounded-full bg-[#EFECE4] p-1 text-xs font-medium">
            {(['all', 'clear', 'needs_review'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1.5 cursor-pointer ${
                  statusFilter === st ? 'bg-white text-[#1A2421] shadow-xs' : 'text-[#52615C]'
                }`}
              >
                {st === 'all' ? `All (${dataset.items.length})` : st === 'clear' ? `Clear (${dataset.clearItemsCount})` : `Review (${dataset.unverifiedItemsCount})`}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-[#52615C]">Showing {filtered.length} matching entries for {meta.name}.</p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#DDD7CA] text-[11px] font-semibold uppercase tracking-wider text-[#52615C]">
                <th className="py-2.5 pr-3">Entry</th>
                <th className="py-2.5 pr-3">English</th>
                <th className="py-2.5 pr-3">{meta.altScriptLabel}</th>
                <th className="py-2.5 pr-3">Topic</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 pr-3">Source</th>
                <th className="py-2.5 text-right">Audio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4]">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#FAF9F6] align-top">
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-[#1A2421]">{item.primaryText}</div>
                    {item.transliteration && item.transliteration !== item.primaryText && (
                      <div className="font-mono text-[11px] text-[#0F4C4C]">/{item.transliteration}/</div>
                    )}
                    {item.reviewFlags.length > 0 && (
                      <div className="mt-1 font-mono text-[10px] text-[#9A5B13]">
                        {item.reviewFlags.join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-3 text-[#384642]">{item.meaningEn ?? '—'}</td>
                  <td className="py-3 pr-3 text-[#52615C]">{item.meaningAlt ?? '—'}</td>
                  <td className="py-3 pr-3 text-xs text-[#52615C]">{item.topicLabel}</td>
                  <td className="py-3 pr-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        item.isUnverified
                          ? 'bg-[#FEF3E2] text-[#9A5B13]'
                          : 'bg-[#E8F1F1] text-[#0F4C4C]'
                      }`}
                    >
                      {item.isUnverified ? 'Review' : 'Clear'}
                    </span>
                  </td>
                  <td className="py-3 pr-3 font-mono text-[11px] text-[#52615C]">
                    {item.pageHint ?? '—'}
                  </td>
                  <td className="py-3 text-right">
                    <AudioPlayButton
                      text={item.transliteration ?? item.primaryText}
                      languageName={meta.name}
                      languageId={meta.id}
                      compact
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
