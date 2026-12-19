import { RefreshCw, WifiOff } from 'lucide-react';
import { COPY } from '../i18n/translations';
import { useOnlineStatus, useServiceWorkerUpdate } from '../hooks/usePWA';
import type { Language } from '../types';

interface OfflineStatusBannerProps {
  language: Language;
}

export function OfflineStatusBanner({ language }: OfflineStatusBannerProps) {
  const isOnline = useOnlineStatus();
  const { updateAvailable, applyUpdate } = useServiceWorkerUpdate();
  const t = COPY[language].pwa;

  if (isOnline && !updateAvailable) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 start-4 z-[65] flex flex-col gap-2 max-w-xs sm:max-w-sm"
    >
      {!isOnline && (
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[14px] bg-[#102c40] text-[#f7fafc] border border-amber-400/50 kril-shadow-2 text-xs font-medium">
          <WifiOff className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          <span>{t.offlineNotice}</span>
        </div>
      )}

      {updateAvailable && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[14px] bg-[#102c40] text-[#f7fafc] border border-[#dbff00]/45 kril-shadow-2 text-xs">
          <span className="font-medium">{t.updateReadyLabel}</span>
          <button
            type="button"
            onClick={applyUpdate}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] bg-[#dbff00] text-[#102c40] font-bold whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.updateActionBtn}</span>
          </button>
        </div>
      )}
    </div>
  );
}
