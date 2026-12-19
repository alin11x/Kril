import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { COPY } from '../i18n/translations';
import type { AppNotification, Language } from '../types';

interface NotificationBellProps {
  language: Language;
  notifications: AppNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onSelectNotification: (notification: AppNotification) => void;
}

export function NotificationBell({
  language,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onSelectNotification,
}: NotificationBellProps) {
  const t = COPY[language];
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t.notifications.bellAria}
        aria-expanded={open}
        className="relative inline-flex items-center justify-center w-9 h-[38px] rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-white/65 dark:bg-white/8 hover:bg-white dark:hover:bg-white/15 text-[#102c40] dark:text-[#f7fafc] cursor-pointer transition-colors"
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#dbff00] text-[#102c40] font-mono text-[10px] font-bold flex items-center justify-center border border-[#102c40]/20 tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t.notifications.title}
          className="absolute end-0 mt-2 w-80 sm:w-96 max-h-[70vh] overflow-y-auto rounded-[20px] bg-white/95 dark:bg-[#0b1f2e]/95 backdrop-blur-xl border border-[#102c40]/15 dark:border-white/16 kril-shadow-3 z-50"
        >
          <div className="px-4 py-3 border-b border-[#102c40]/10 dark:border-white/10 flex items-center justify-between gap-2 sticky top-0 bg-white/95 dark:bg-[#0b1f2e]/95 backdrop-blur-xl">
            <span className="font-display text-sm font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.notifications.title}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#14907f] dark:text-[#dbff00] hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.notifications.markAllRead}</span>
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="p-6 text-center space-y-1">
              <div className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc]">
                {t.notifications.emptyTitle}
              </div>
              <p className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65">
                {t.notifications.emptyBody}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#102c40]/10 dark:divide-white/10">
              {notifications.map((notif) => {
                const title =
                  language === 'darija' ? notif.titleDarija : notif.titleFr;
                const body =
                  language === 'darija' ? notif.bodyDarija : notif.bodyFr;
                return (
                  <li key={notif.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (!notif.read) onMarkRead(notif.id);
                        setOpen(false);
                        onSelectNotification(notif);
                      }}
                      className={`w-full text-start p-3.5 hover:bg-[#102c40]/5 dark:hover:bg-white/6 transition-colors flex items-start gap-2.5 cursor-pointer ${
                        notif.read ? 'opacity-70' : ''
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          notif.read
                            ? 'bg-transparent'
                            : 'bg-[#14907f] dark:bg-[#dbff00]'
                        }`}
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc]">
                          {title}
                        </div>
                        <p className="text-xs text-[#102c40]/75 dark:text-[#f7fafc]/75 leading-snug">
                          {body}
                        </p>
                        <div className="text-[10px] font-mono text-[#102c40]/50 dark:text-[#f7fafc]/50">
                          {notif.createdAt.slice(0, 10)}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
