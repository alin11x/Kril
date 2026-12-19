import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { COPY } from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWA';
import type { Language } from '../types';

interface PWAInstallButtonProps {
  language: Language;
  variant?: 'footer' | 'drawer';
}

export function PWAInstallButton({
  language,
  variant = 'footer',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = COPY[language].pwa;

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const buttonClass =
    variant === 'drawer'
      ? 'w-full text-start px-3 py-2.5 rounded-[14px] text-sm font-bold text-[#14907f] dark:text-[#dbff00] hover:bg-[#102c40]/8 dark:hover:bg-white/8 transition-colors inline-flex items-center gap-2 cursor-pointer'
      : 'inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] rounded-[12px] border border-[#102c40]/16 dark:border-white/16 bg-white/75 dark:bg-white/8 hover:bg-white dark:hover:bg-white/14 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] whitespace-nowrap shrink-0 cursor-pointer kril-btn';

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setShowIOSGuide(true);
          }
        }}
        className={buttonClass}
      >
        {isInstallable ? (
          <Download
            className="w-4 h-4 text-[#14907f] dark:text-[#dbff00] shrink-0"
            aria-hidden="true"
          />
        ) : (
          <Smartphone
            className="w-4 h-4 text-[#14907f] dark:text-[#dbff00] shrink-0"
            aria-hidden="true"
          />
        )}
        <span>{isInstallable ? t.installBtn : t.installIosBtn}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#071520]/70 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kril-ios-pwa-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-[24px] bg-white/95 dark:bg-[#0b1f2e]/95 border border-[#102c40]/15 dark:border-white/15 kril-shadow-3 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-[12px] bg-[#102c40] text-[#dbff00]">
                  <Share className="w-4 h-4" aria-hidden="true" />
                </span>
                <h3
                  id="kril-ios-pwa-title"
                  className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]"
                >
                  {t.iosModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={t.iosCloseBtn}
                className="p-1.5 rounded-[10px] text-[#102c40]/65 dark:text-[#f7fafc]/65 hover:bg-[#102c40]/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2.5 text-sm text-[#102c40]/85 dark:text-[#f7fafc]/85 leading-relaxed">
              <li>1. {t.iosStep1}</li>
              <li>2. {t.iosStep2}</li>
              <li>3. {t.iosStep3}</li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="kril-btn-primary w-full py-2.5 min-h-[42px] text-xs cursor-pointer"
            >
              {t.iosCloseBtn}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
