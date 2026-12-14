/** Suara mesin browser (Web Speech API). */

let voices: SpeechSynthesisVoice[] = [];
const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
if (supported) {
  const load = () => {
    voices = speechSynthesis.getVoices();
  };
  load();
  speechSynthesis.onvoiceschanged = load;
}

function pickVoice(lang: string) {
  const l = lang.toLowerCase();
  return (
    voices.find((v) => v.lang.replace('_', '-').toLowerCase() === l) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(l.slice(0, 2)))
  );
}

export const hasChineseVoice = () => voices.some((v) => /^zh/i.test(v.lang));

/** Ucapkan teks; resolve saat selesai, gagal, atau dibatalkan. */
export function say(text: string, lang: 'zh-CN' | 'id-ID', rate = 0.9): Promise<void> {
  return new Promise((resolve) => {
    if (!supported || !text) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = rate;
    u.onend = u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}

export function cancelSpeech() {
  if (supported) speechSynthesis.cancel();
}

/** Kecepatan pemutar (0.5–1.5) → kecepatan TTS yang terdengar wajar (suara mesin terasa cepat pada 1.0). */
export function ttsRate(rate: number): number {
  const r = Number.isFinite(rate) ? rate : 1;
  return Math.round(Math.min(1.3, Math.max(0.5, r * 0.9)) * 100) / 100;
}

/** Kecepatan yang ditawarkan di dock. */
export const SPEEDS = [0.75, 0.9, 1, 1.15, 1.25];
