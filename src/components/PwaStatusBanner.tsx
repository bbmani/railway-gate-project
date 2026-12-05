'use client';

import { useEffect, useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import type { Locale } from '@/types/gate';
import { pickLocale } from '@/lib/i18n/translations';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaStatusBannerProps {
  locale: Locale;
  onOnlineStatusChange: (offline: boolean) => void;
}

const DISMISS_KEY = 'hosur-gate-pwa-dismissed';

export function PwaStatusBanner({
  locale,
  onOnlineStatusChange,
}: PwaStatusBannerProps) {
  const [isOffline, setIsOffline] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    // Register offline Service Worker
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration errors in restricted contexts
      });
    }

    const syncOnline = () => {
      const offline = typeof navigator !== 'undefined' && !navigator.onLine;
      setIsOffline(offline);
      onOnlineStatusChange(offline);
    };

    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);

    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === '1');
    } catch {
      setDismissed(false);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, [onOnlineStatusChange]);

  async function handleInstall() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }

  function handleDismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }

  if (!isOffline && (!installPrompt || dismissed)) {
    return null;
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-2 px-4 pb-1.5 sm:px-6">
      {isOffline && (
        <div className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-200">
          <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
          <span>
            {pickLocale(locale, {
              en: 'Offline — running live from cached HSRA timetable',
              ta: 'ஆஃப்லைன் — ரயில் அட்டவணை பயன்முறை',
              kn: 'ಆಫ್‌ಲೈನ್ — ರೈಲು ವೇಳಾಪಟ್ಟಿ ಮೋಡ್',
              te: 'ఆఫ్‌లైన్ — రైలు షెడ్యూల్ మోడ్',
            })}
          </span>
        </div>
      )}

      {installPrompt && !dismissed && (
        <div className="liquid-glass-pill inline-flex items-center gap-2 rounded-full py-1 pr-1.5 pl-3 text-[11px] font-semibold text-slate-800 dark:text-slate-100">
          <span>
            {pickLocale(locale, {
              en: 'Add to Home Screen for 1-tap gate checks',
              ta: '1-தட்டில் கேட் நிலவரம் அறிய ஆப் நிறுவுக',
              kn: '1-ಟ್ಯಾಪ್ ಗೇಟ್ ಸ್ಥಿತಿಗಾಗಿ ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ಗೆ ಸೇರಿಸಿ',
              te: '1-ట్యాప్ గేట్ స్థితి కోసం హోమ్ స్క్రీన్‌కు యాడ్ చేయండి',
            })}
          </span>
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-2.5 py-0.5 text-[11px] font-bold text-white transition hover:bg-sky-700"
          >
            <Download className="h-3 w-3" />
            {pickLocale(locale, {
              en: 'Install',
              ta: 'நிறுவு',
              kn: 'ಇನ್‌ಸ್ಟಾಲ್',
              te: 'ఇన్‌స్టాల్',
            })}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install banner"
            className="flex h-5 w-5 items-center justify-center rounded-full text-slate-500 hover:bg-black/10 dark:text-slate-300 dark:hover:bg-white/10"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
}
