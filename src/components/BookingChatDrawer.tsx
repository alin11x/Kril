import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Ban, MessageSquare, Send, ShieldCheck, X } from 'lucide-react';
import { COPY, STATUS_LABELS, getPersonName } from '../i18n/translations';
import type { Booking, ChatMessage, Language, UserProfile } from '../types';

interface BookingChatDrawerProps {
  isOpen: boolean;
  booking: Booking | null;
  messages: ChatMessage[];
  currentUser: UserProfile | null;
  otherParticipantName: string;
  otherParticipantUid: string | null;
  isBlockedByMe: boolean;
  isBlockedByOther: boolean;
  language: Language;
  onClose: () => void;
  onSendMessage: (text: string) => Promise<void>;
  onToggleBlockUser: (targetUid: string) => Promise<void> | void;
}

function formatMessageTime(iso: string, language: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(language === 'darija' ? 'ar-MA' : language === 'en' ? 'en-GB' : 'fr-MA', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function BookingChatDrawer({
  isOpen,
  booking,
  messages,
  currentUser,
  otherParticipantName,
  otherParticipantUid,
  isBlockedByMe,
  isBlockedByOther,
  language,
  onClose,
  onSendMessage,
  onToggleBlockUser,
}: BookingChatDrawerProps) {
  const t = COPY[language];
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !sending) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, sending, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [isOpen, messages.length]);

  const slideOutX = language === 'darija' ? '-100%' : '100%';
  const isBlocked = isBlockedByMe || isBlockedByOther;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || sending || isBlocked) return;
    setSending(true);
    setErrorMsg(null);
    try {
      await onSendMessage(cleaned);
      setDraft('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.auth.errors.genericAuth
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && booking && (
        <motion.div
          key="booking-chat-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[70] flex justify-end bg-[#071520]/65 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-chat-title"
          onClick={() => !sending && onClose()}
        >
          <motion.div
            key="booking-chat-panel"
            initial={{ x: slideOutX }}
            animate={{ x: 0 }}
            exit={{ x: slideOutX }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="w-full max-w-md bg-[#f7fafc]/95 dark:bg-[#071520]/95 backdrop-blur-xl h-full flex flex-col border-s border-[#102c40]/15 dark:border-white/16 rounded-s-[24px] kril-shadow-3 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 bg-[#102c40] dark:bg-[#0b1f2e] text-[#f7fafc] border-b border-white/12 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <MessageSquare
                    className="w-4 h-4 text-[#dbff00] shrink-0"
                    aria-hidden="true"
                  />
                  <h2
                    id="booking-chat-title"
                    className="font-display text-base font-bold truncate"
                  >
                    {t.chat.title} · {getPersonName(otherParticipantName)}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#f7fafc]/75">
                  <span className="font-mono font-bold text-[#dbff00]">
                    {booking.referenceCode || booking.id}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{STATUS_LABELS[booking.status][language]}</span>
                </div>
                <p className="text-[11px] text-[#f7fafc]/65">
                  {t.chat.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {otherParticipantUid && (
                  <button
                    type="button"
                    onClick={() => void onToggleBlockUser(otherParticipantUid)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] text-[11px] font-bold transition-colors cursor-pointer ${
                      isBlockedByMe
                        ? 'bg-[#dbff00] text-[#102c40]'
                        : 'bg-white/10 text-[#f7fafc]/90 hover:bg-rose-500/80 hover:text-white'
                    }`}
                  >
                    {isBlockedByMe ? (
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {isBlockedByMe
                        ? t.chat.unblockUserBtn
                        : t.chat.blockUserBtn}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.modal.close}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-[10px] text-[#f7fafc]/80 hover:text-[#102c40] hover:bg-[#dbff00] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-4 space-y-2">
                  <div className="w-11 h-11 rounded-[14px] bg-[#102c40]/8 dark:bg-white/10 text-[#14907f] dark:text-[#dbff00] flex items-center justify-center">
                    <MessageSquare className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#102c40] dark:text-[#f7fafc]">
                    {t.chat.emptyTitle}
                  </h3>
                  <p className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65 max-w-xs">
                    {t.chat.emptyBody}
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine =
                    Boolean(currentUser?.uid) &&
                    msg.senderUid === currentUser?.uid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-[#102c40]/60 dark:text-[#f7fafc]/60 mb-1 px-1">
                        <span className="font-bold">
                          {isMine
                            ? t.chat.youLabel
                            : getPersonName(msg.senderName)}
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatMessageTime(msg.createdAt, language)}
                        </span>
                      </div>
                      <div
                        className={`max-w-[85%] px-3.5 py-2.5 rounded-[16px] text-xs leading-relaxed whitespace-pre-wrap break-words ${
                          isMine
                            ? 'bg-[#102c40] dark:bg-[#dbff00] text-[#f7fafc] dark:text-[#071520] rounded-ee-[4px]'
                            : 'bg-white dark:bg-[#0c2030] text-[#102c40] dark:text-[#f7fafc] border border-[#102c40]/12 dark:border-white/12 rounded-es-[4px]'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Blocked Banner or Composer */}
            <div className="p-4 border-t border-[#102c40]/12 dark:border-white/12 bg-white/85 dark:bg-[#0b1f2e]/90 shrink-0 space-y-2">
              {errorMsg && (
                <p className="text-xs text-rose-700 dark:text-rose-300">
                  {errorMsg}
                </p>
              )}

              {isBlocked ? (
                <div className="p-3 rounded-[12px] bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-500/40 text-xs font-medium text-amber-950 dark:text-amber-200 flex items-center justify-between gap-2">
                  <span>
                    {isBlockedByMe
                      ? t.chat.blockedBanner
                      : t.chat.blockedByOtherBanner}
                  </span>
                  {isBlockedByMe && otherParticipantUid && (
                    <button
                      type="button"
                      onClick={() => void onToggleBlockUser(otherParticipantUid)}
                      className="px-2.5 py-1 rounded-[8px] bg-[#102c40] text-[#dbff00] text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      {t.chat.unblockUserBtn}
                    </button>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex items-end gap-2">
                  <textarea
                    rows={1}
                    maxLength={2000}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSubmit(e);
                      }
                    }}
                    placeholder={t.chat.inputPlaceholder}
                    className="flex-1 px-3.5 py-2.5 min-h-[42px] max-h-28 text-xs rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] resize-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    aria-label={t.chat.sendBtn}
                    className="kril-btn-primary px-4 py-2.5 min-h-[42px] inline-flex items-center gap-1.5 text-xs shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                    <span>{t.chat.sendBtn}</span>
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
