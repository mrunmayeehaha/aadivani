import { useState } from 'react';
import { Loader2, Volume2 } from 'lucide-react';
import { speakEntry } from '../utils/audioEngine';

interface AudioPlayButtonProps {
  text: string;
  languageName: string;
  languageId: string;
  compact?: boolean;
  label?: string;
}

export function AudioPlayButton({
  text,
  languageName,
  languageId,
  compact = false,
  label = 'Listen',
}: AudioPlayButtonProps) {
  const [loading, setLoading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handlePlay = async () => {
    setLoading(true);
    setStatusNote(null);
    const res = await speakEntry(text, languageName, languageId);
    setLoading(false);
    setStatusNote(res.engine === 'gemini_tts' ? 'Gemini TTS' : 'Device voice');
    window.setTimeout(() => setStatusNote(null), 2600);
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handlePlay}
        disabled={loading}
        aria-label={`Play pronunciation for ${text}`}
        className={`inline-flex items-center gap-1.5 rounded-full border border-[#C9D8D8] bg-[#E8F1F1] text-[#0F4C4C] font-medium transition hover:bg-[#D5E6E6] disabled:opacity-60 cursor-pointer ${
          compact ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
        }`}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Volume2 className="h-3.5 w-3.5" />
        )}
        {!compact && <span>{label}</span>}
      </button>
      {statusNote && (
        <span className="text-[11px] font-mono text-[#52615C]">{statusNote}</span>
      )}
    </div>
  );
}
