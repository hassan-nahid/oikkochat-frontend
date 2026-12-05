import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import BrandLogo from './ui/BrandLogo';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISSED_KEY = 'oikko_pwa_install_dismissed';

export default function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISSED_KEY) === 'true');

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      localStorage.setItem(DISMISSED_KEY, 'true');
      setDismissed(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (Capacitor.isNativePlatform() || !deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISSED_KEY, 'true');
    setDismissed(true);
  };

  return (
    <div className="oikko-glass-strong animate-oikko-pop fixed bottom-4 left-4 right-4 z-50 flex items-center justify-between gap-3 rounded-[22px] px-4 py-3 text-[#eef3f6] sm:right-auto sm:w-[340px]">
      <div className="flex min-w-0 items-center gap-3">
        <BrandLogo compact size="md" />
        <div className="min-w-0">
          <p className="truncate text-xs font-extrabold text-[#eef3f6]">Install Oikko.me</p>
          <p className="truncate text-[11px] text-[#8895a1]">Full-screen encrypted app</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={handleInstall}
          className="oikko-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Install</span>
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          className="grid h-8 w-8 cursor-pointer place-items-center rounded-xl text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6]"
          aria-label="Dismiss install banner"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
