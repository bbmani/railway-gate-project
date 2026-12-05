'use client';

import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { GateDashboardPayload, Locale } from '@/types/gate';
import { formatIstClock } from '@/lib/engine/time';

interface VoiceBriefingButtonProps {
  data: GateDashboardPayload;
  locale: Locale;
}

function buildSpokenBriefing(data: GateDashboardPayload, locale: Locale): string {
  const { gate, fusion, verdict } = data;

  if (locale === 'ta') {
    const stateText =
      fusion.state === 'CLOSED'
        ? 'கேட் தற்போது மூடப்பட்டிருக்க வாய்ப்புள்ளது.'
        : fusion.state === 'CLOSING_SOON'
          ? 'கேட் விரைவில் மூடப்படும்.'
          : 'கேட் தற்போது திறந்திருக்க வாய்ப்புள்ளது.';

    const timeText =
      fusion.expectedChangeIso && fusion.minutesUntilChange !== null
        ? fusion.state === 'CLOSED'
          ? `சுமார் ${fusion.minutesUntilChange} நிமிடங்களில் திறக்க வாய்ப்புள்ளது.`
          : `அடுத்த மூடல் சுமார் ${fusion.minutesUntilChange} நிமிடங்களில்.`
        : '';

    return `${gate.nameTa}. ${stateText} ${timeText} ${verdict.headlineTa}.`;
  }

  const stateText =
    fusion.state === 'CLOSED'
      ? 'is likely closed right now.'
      : fusion.state === 'CLOSING_SOON'
        ? 'is closing soon.'
        : 'is likely open.';

  const timeText =
    fusion.expectedChangeIso && fusion.minutesUntilChange !== null
      ? fusion.state === 'CLOSED'
        ? `Expected to reopen in about ${fusion.minutesUntilChange} minutes, around ${formatIstClock(fusion.expectedChangeIso)}.`
        : `Next train closure in about ${fusion.minutesUntilChange} minutes.`
      : 'No upcoming train closures in the current window.';

  return `${gate.code}, ${gate.nameEn}, ${stateText} ${timeText} ${verdict.headlineEn}.`;
}

export function VoiceBriefingButton({
  data,
  locale,
}: VoiceBriefingButtonProps) {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSupported(
      typeof window !== 'undefined' && 'speechSynthesis' in window
    );
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!supported) return null;

  function handleToggleSpeak() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      buildSpokenBriefing(data, locale)
    );
    utterance.lang = locale === 'ta' ? 'ta-IN' : 'en-IN';
    utterance.rate = 0.98;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <button
      type="button"
      onClick={handleToggleSpeak}
      title={
        locale === 'ta'
          ? 'குரல் வழியாக கேட் நிலவரம் கேட்க'
          : 'Listen to hands-free gate briefing'
      }
      aria-label={
        speaking
          ? 'Stop voice briefing'
          : 'Play hands-free gate status voice briefing'
      }
      className={`liquid-glass-pill flex h-8 w-8 items-center justify-center rounded-full transition hover:scale-[1.05] active:scale-[0.95] sm:h-9 sm:w-9 ${
        speaking
          ? 'text-sky-600 ring-2 ring-sky-400/60 dark:text-sky-300'
          : 'text-slate-700 dark:text-slate-200'
      }`}
    >
      {speaking ? (
        <VolumeX className="h-4 w-4 animate-pulse" />
      ) : (
        <Volume2 className="h-4 w-4" />
      )}
    </button>
  );
}
