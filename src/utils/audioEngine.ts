export interface SpeakResult {
  engine: 'gemini_tts' | 'web_speech' | 'unavailable';
  note: string;
}

const audioCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;

export async function speakEntry(
  text: string,
  languageName: string,
  languageId: string
): Promise<SpeakResult> {
  const cleaned = text.replace(/[:/()]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return { engine: 'unavailable', note: 'Nothing to pronounce.' };
  }

  // Stop previous playback
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  // 1) Try cached or server-side Gemini TTS proxy first (when online)
  const cacheKey = `${languageId}:${cleaned}`;
  if (navigator.onLine) {
    try {
      let dataUrl = audioCache.get(cacheKey);
      if (!dataUrl) {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cleaned, language: languageName }),
        });
        if (res.ok) {
          const payload = (await res.json()) as { audioBase64?: string; mimeType?: string };
          if (payload.audioBase64) {
            dataUrl = `data:${payload.mimeType || 'audio/wav'};base64,${payload.audioBase64}`;
            audioCache.set(cacheKey, dataUrl);
          }
        }
      }
      if (dataUrl) {
        const audio = new Audio(dataUrl);
        activeAudio = audio;
        await audio.play();
        return {
          engine: 'gemini_tts',
          note: 'Gemini TTS guide audio (verify exact phonology with native speakers).',
        };
      }
    } catch {
      // Fall through cleanly to Web Speech API
    }
  }

  // 2) Graceful browser Web Speech synthesis fallback (works offline!)
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    return new Promise((resolve) => {
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.rate = 0.85;
      utter.lang =
        languageId === 'ahirani'
          ? 'mr-IN'
          : languageId === 'juang'
          ? 'or-IN'
          : languageId === 'tiwa'
          ? 'as-IN'
          : 'en-IN';
      utter.onend = () =>
        resolve({
          engine: 'web_speech',
          note: 'Browser speech synthesis fallback (approximate pronunciation guide).',
        });
      utter.onerror = () =>
        resolve({
          engine: 'web_speech',
          note: 'Speech attempted via browser voice (voice availability varies by device).',
        });
      window.speechSynthesis.speak(utter);
    });
  }

  return {
    engine: 'unavailable',
    note: 'Audio synthesis is unavailable on this browser/device.',
  };
}
