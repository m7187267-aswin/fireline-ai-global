'use client';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Plays a crisp, non-jarring two-tone tactical alert chime using Web Audio API.
 * Works 100% offline with zero external audio files.
 */
export function playAlertChime(severity: 'fire' | 'info' = 'fire'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = severity === 'fire' ? [880, 660, 990] : [520, 660];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = severity === 'fire' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);

      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.16, now + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.13);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.14);
    });
  } catch {
    // Ignore autoplay blocks silently
  }
}

/**
 * Robust cross-browser Text-to-Speech helper that avoids Chrome's silent
 * cancel+speak bug and gracefully picks an installed Tamil/English voice.
 */
export function speakTextSafely(
  text: string,
  preferredLang: 'en' | 'ta' | 'hi' | 'ml' | 'kn',
  onStart?: (voiceInfo: string) => void,
  onEnd?: () => void,
  onError?: (reason: string) => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onError?.('Speech synthesis not supported in this browser.');
    return false;
  }

  // Play a gentle confirmation click tone so the user always knows the button fired
  playAlertChime('info');

  const synth = window.speechSynthesis;
  try {
    synth.cancel();
    synth.resume();
  } catch {
    // noop
  }

  const pickVoiceAndSpeak = () => {
    try {
      const voices = synth.getVoices();
      let selected: SpeechSynthesisVoice | undefined;

      if (preferredLang !== 'en') {
        selected =
          voices.find((v) => v.lang.toLowerCase().startsWith(`${preferredLang}-in`)) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(preferredLang));
      }

      if (!selected) {
        selected =
          voices.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
          voices[0];
      }

      const usedFallbackEnglish =
        preferredLang !== 'en' &&
        (!selected || !selected.lang.toLowerCase().startsWith(preferredLang));

      const utter = new SpeechSynthesisUtterance(text);
      if (selected) {
        utter.voice = selected;
        utter.lang = selected.lang;
      } else {
        utter.lang = `${preferredLang}-IN`;
      }
      utter.rate = 0.96;
      utter.pitch = 1.0;
      utter.volume = 1.0;

      utter.onend = () => onEnd?.();
      utter.onerror = (ev) => {
        if (ev.error !== 'interrupted' && ev.error !== 'canceled') {
          onError?.(`Voice error: ${ev.error}`);
        }
        onEnd?.();
      };

      onStart?.(
        usedFallbackEnglish
          ? `Reading aloud (${selected?.name ?? 'Default voice'} — install ${preferredLang.toUpperCase()} voice on device for native speech)`
          : `Speaking: ${selected?.name ?? 'System Voice'}`
      );

      synth.speak(utter);
    } catch {
      onError?.('Could not start speech output.');
      onEnd?.();
    }
  };

  // Delay slightly after synth.cancel() so Chrome does not silently drop the utterance
  setTimeout(() => {
    const voices = synth.getVoices();
    if (voices.length === 0) {
      const handler = () => {
        synth.removeEventListener('voiceschanged', handler);
        pickVoiceAndSpeak();
      };
      synth.addEventListener('voiceschanged', handler);
      // Safety fallback if voiceschanged never fires
      setTimeout(() => {
        synth.removeEventListener('voiceschanged', handler);
        if (!synth.speaking) pickVoiceAndSpeak();
      }, 400);
    } else {
      pickVoiceAndSpeak();
    }
  }, 80);

  return true;
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // noop
    }
  }
}

export async function sendBrowserNotification(title: string, body: string): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // noop
    }
  }
}
