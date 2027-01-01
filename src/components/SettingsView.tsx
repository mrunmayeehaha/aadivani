import { useRef, useState } from 'react';
import {
  CloudUpload,
  FileUp,
  RotateCcw,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { LanguageMeta, QuizScriptPreference, SyncQueueEvent } from '../types/language';

interface SettingsViewProps {
  meta: LanguageMeta;
  dailyGoalXp: number;
  quizScriptPreference: QuizScriptPreference;
  includeListeningInQuiz: boolean;
  isOnline: boolean;
  isSyncing: boolean;
  syncQueue: SyncQueueEvent[];
  lastSyncedAt: string | null;
  onUpdateSettings: (patch: {
    dailyGoalXp?: number;
    quizScriptPreference?: QuizScriptPreference;
    includeListeningInQuiz?: boolean;
  }) => void;
  onSyncNow: () => Promise<{ ok: boolean; message: string }>;
  onImportCustomJson: (raw: unknown) => void;
  onResetLanguage: () => void;
  onResetAll: () => void;
}

export function SettingsView({
  meta,
  dailyGoalXp,
  quizScriptPreference,
  includeListeningInQuiz,
  isOnline,
  isSyncing,
  syncQueue,
  lastSyncedAt,
  onUpdateSettings,
  onSyncNow,
  onImportCustomJson,
  onResetLanguage,
  onResetAll,
}: SettingsViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      onImportCustomJson(parsed);
      setMessage(`Loaded custom dataset "${file.name}" for ${meta.name}.`);
    } catch {
      setMessage('Could not parse JSON file. Please verify it matches schema v1.0.0.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="paper-card rounded-2xl p-6 space-y-5">
        <h1 className="font-display text-2xl font-semibold text-[#1A2421]">
          Learning &amp; Offline Settings
        </h1>

        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium text-[#1A2421]">Daily XP Goal</p>
              <p className="text-xs text-[#52615C]">Used for your daily streak progress ring.</p>
            </div>
            <div className="flex gap-1.5">
              {[20, 40, 60, 100].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onUpdateSettings({ dailyGoalXp: g })}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium cursor-pointer ${
                    dailyGoalXp === g
                      ? 'bg-[#0F4C4C] text-white'
                      : 'bg-[#EFECE4] text-[#1A2421] hover:bg-[#E2DDD2]'
                  }`}
                >
                  {g} XP
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EFECE4]">
            <div>
              <p className="font-medium text-[#1A2421]">Quiz Meaning Mode</p>
              <p className="text-xs text-[#52615C]">Choose English, alternate script, or mixed prompts.</p>
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  ['all', 'Mixed'],
                  ['en', 'English'],
                  ['alt', meta.altScriptLabel],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onUpdateSettings({ quizScriptPreference: val })}
                  className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                    quizScriptPreference === val
                      ? 'bg-[#0F4C4C] text-white'
                      : 'bg-[#EFECE4] text-[#1A2421]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#EFECE4]">
            <div>
              <p className="font-medium text-[#1A2421]">Include Listening Questions in Quizzes</p>
              <p className="text-xs text-[#52615C]">Uses server Gemini TTS when configured, or offline device voice.</p>
            </div>
            <input
              type="checkbox"
              checked={includeListeningInQuiz}
              onChange={(e) => onUpdateSettings({ includeListeningInQuiz: e.target.checked })}
              className="h-4 w-4 accent-[#0F4C4C] cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Offline Sync Queue */}
      <div className="paper-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isOnline ? (
              <Wifi className="h-4 w-4 text-[#0F4C4C]" />
            ) : (
              <WifiOff className="h-4 w-4 text-[#9A5B13]" />
            )}
            <h2 className="font-display text-xl font-semibold text-[#1A2421]">
              Offline Sync Queue ({syncQueue.length})
            </h2>
          </div>
          <button
            type="button"
            disabled={isSyncing}
            onClick={async () => {
              const res = await onSyncNow();
              setMessage(res.message);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C4C] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0B3A3A] disabled:opacity-60 cursor-pointer"
          >
            <CloudUpload className="h-3.5 w-3.5" />
            <span>{isSyncing ? 'Syncing…' : 'Sync / Checkpoint Now'}</span>
          </button>
        </div>
        <p className="text-xs text-[#52615C]">
          Last synced: {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : 'Local only'}.
        </p>
        {message && (
          <p className="rounded-xl bg-[#E8F1F1] px-3.5 py-2 text-xs text-[#0F4C4C]">{message}</p>
        )}
      </div>

      {/* Custom Dataset Import & Reset */}
      <div className="paper-card rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#1A2421]">Dataset Tools &amp; Reset</h2>
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD7CA] bg-white px-4 py-2 text-xs font-medium hover:bg-[#EFECE4] cursor-pointer"
          >
            <FileUp className="h-3.5 w-3.5" />
            <span>Import JSON for {meta.name}</span>
          </button>
          <button
            type="button"
            onClick={onResetLanguage}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD7CA] bg-white px-4 py-2 text-xs font-medium hover:bg-[#FEF3E2] hover:text-[#9A5B13] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset {meta.name} Progress</span>
          </button>
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F2CDD6] bg-white px-4 py-2 text-xs font-medium text-[#9F1239] hover:bg-[#FCEEF2] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Reset All Local Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}