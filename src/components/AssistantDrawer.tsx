import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  MessageSquare,
  Mic,
  Plus,
  RotateCcw,
  Send,
  Square,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { COPY } from '../i18n/translations';
import { buildApiUrl, clientEnv } from '../lib/env';
import {
  AI_DAILY_GUEST_LIMIT,
  AI_DAILY_USER_LIMIT,
  consumeAiUsageInFirestore,
  getTodayAiDateKey,
  getTodayAiUsageInFirestore,
  submitAiFeedbackInFirestore,
} from '../lib/krilService';
import { formatMad } from '../lib/pricing';
import type {
  Booking,
  EquipmentItem,
  Language,
  UserProfile,
} from '../types';
import { KrilLogo } from './brand/KrilLogo';

interface RecommendedQuote {
  equipmentId: string;
  rentalDays: number;
  quantity: number;
  discountPercent: number;
  rentalSubtotalMad: number;
  totalCautionMad: number;
  grandTotalWithCautionMad: number;
}

interface AssistantToolItem {
  id: string;
  title: string;
  titleDarija: string;
  city: string;
  dailyPriceMad: number;
  cautionMad: number;
  availableUnits: number;
}

type AssistantAction =
  | { kind: 'add_to_cart'; equipmentId: string; title: string; quantity: number; rentalDays: number; startDate?: string }
  | { kind: 'navigate'; view: string; label: string }
  | { kind: 'handoff'; label: string };

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  items?: AssistantToolItem[];
  actions?: AssistantAction[];
  doneActions?: string[];
  quote?: RecommendedQuote;
  mode?: 'gemini' | 'search_fallback';
  feedback?: 'up' | 'down';
}

interface AssistantDrawerProps {
  language: Language;
  equipment: EquipmentItem[];
  bookings: Booking[];
  selectedCity: string;
  userProfile: UserProfile | null;
  isFirebaseConfigured: boolean;
  firestoreReady: boolean;
  onSelectItem: (item: EquipmentItem) => void;
  onQuickAdd: (item: EquipmentItem) => void;
  onNavigate?: (view: string) => void;
  /** What the user is looking at, so the agent understands "this item" / "my cart". */
  pageContext?: {
    view?: string;
    openItemId?: string;
    openItemTitle?: string;
    cartTitles?: string[];
  };
}

function readLocalDailyUsage(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
  } catch {
    return 0;
  }
}

function writeLocalDailyUsage(key: string, count: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, String(count));
  } catch {
    // Ignore storage access errors
  }
}

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF]/;

function hasArabicScript(text: string): boolean {
  return ARABIC_SCRIPT_RE.test(text);
}

const LTR_ISOLATE_RE =
  /(-?\d+%|\+?\d[\d\s.,:/-]*(?:\s*(?:MAD|DH|%|j|jours?))?|\b(?:MAD|DH)\b)/gi;

function renderBidiText(text: string) {
  const parts = text.split(LTR_ISOLATE_RE);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    if (!part) return null;
    if (
      /^\+?\d|^-\d+%$|^(?:MAD|DH)$/i.test(part.trim()) ||
      /\d\s*(?:MAD|DH|%|j|jours?)$/i.test(part.trim())
    ) {
      return (
        <bdi key={idx} dir="ltr" className="inline-block font-mono tabular-nums">
          {part}
        </bdi>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

const MULTILINGUAL_CHIP_GROUPS: Array<{
  id: string;
  label: string;
  dir: 'ltr' | 'rtl';
  prompts: string[];
}> = [
  {
    id: 'fr',
    label: 'FR',
    dir: 'ltr',
    prompts: [
      'Caméra Sony à Casablanca pour 7 jours',
      'Comment fonctionne la caution et le paiement ?',
    ],
  },
  {
    id: 'darija_ar',
    label: 'الدارجة',
    dir: 'rtl',
    prompts: [
      'بغيت نكري شنيور فـ الرباط لـ 3 أيام',
      'كيفاش كتخدم الضمانة والأداء؟',
    ],
  },
  {
    id: 'darija_lat',
    label: 'Arabizi',
    dir: 'ltr',
    prompts: [
      'Bghit kamira f Casa l 3 ayam',
      'Kifach katkhdem damane w khlas?',
    ],
  },
];

export function AssistantDrawer({
  language,
  equipment,
  bookings,
  selectedCity,
  pageContext,
  userProfile,
  isFirebaseConfigured,
  firestoreReady,
  onSelectItem,
  onQuickAdd,
  onNavigate,
}: AssistantDrawerProps) {
  const t = COPY[language];
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceSupported = getSpeechRecognitionCtor() !== null;
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [activeMode, setActiveMode] = useState<'gemini' | 'search_fallback' | null>(
    null
  );
  const [fallbackReason, setFallbackReason] = useState<'offline' | 'quota' | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [usageCount, setUsageCount] = useState(0);

  const abortRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const useFirestoreQuota = Boolean(
    isFirebaseConfigured && firestoreReady && userProfile
  );
  const dailyLimit = useFirestoreQuota
    ? AI_DAILY_USER_LIMIT
    : AI_DAILY_GUEST_LIMIT;
  const localQuotaKey = useMemo(() => {
    const actor = userProfile?.uid ?? 'guest';
    return `kril_ai_usage_${actor}_${getTodayAiDateKey()}`;
  }, [userProfile?.uid]);

  useEffect(() => {
    let cancelled = false;
    if (useFirestoreQuota && userProfile) {
      void getTodayAiUsageInFirestore(userProfile.uid).then((count) => {
        if (!cancelled) setUsageCount(count);
      });
    } else {
      setUsageCount(readLocalDailyUsage(localQuotaKey));
    }
    return () => {
      cancelled = true;
    };
  }, [useFirestoreQuota, userProfile, localQuotaKey]);

  useEffect(() => {
    if (!isOpen) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const remainingQuota = Math.max(0, dailyLimit - usageCount);

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  }, []);

  const handleReset = useCallback(() => {
    handleStop();
    setMessages([]);
    setActiveMode(null);
    setFallbackReason(null);
    setErrorMsg(null);
  }, [handleStop]);

  const sendPrompt = useCallback(
    async (rawText: string) => {
      const cleanText = rawText.trim();
      if (!cleanText || streaming) return;

      setErrorMsg(null);

      if (useFirestoreQuota && userProfile) {
        try {
          const quota = await consumeAiUsageInFirestore(userProfile.uid);
          setUsageCount(quota.count);
          if (!quota.allowed) {
            setErrorMsg(t.assistant.quotaReached);
            return;
          }
        } catch {
          // Allow graceful local fallback count if transaction hits transient error
          const next = usageCount + 1;
          if (next > dailyLimit) {
            setErrorMsg(t.assistant.quotaReached);
            return;
          }
          setUsageCount(next);
        }
      } else {
        const current = readLocalDailyUsage(localQuotaKey);
        if (current >= dailyLimit) {
          setUsageCount(current);
          setErrorMsg(t.assistant.quotaReached);
          return;
        }
        const next = current + 1;
        writeLocalDailyUsage(localQuotaKey, next);
        setUsageCount(next);
      }

      const userMsg: AssistantMessage = {
        id: `usr_${Date.now()}`,
        role: 'user',
        text: cleanText,
      };
      const assistantMsgId = `ast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const assistantPlaceholder: AssistantMessage = {
        id: assistantMsgId,
        role: 'assistant',
        text: '',
      };

      const conversationForApi = [...messages, userMsg]
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);
      setDraft('');
      setStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const catalogPayload = equipment.slice(0, 80).map((item) => ({
          id: item.id,
          title: item.title,
          titleDarija: item.titleDarija,
          category: item.category,
          city: item.city,
          dailyPriceMad: item.dailyPriceMad,
          cautionMad: item.cautionMad,
          availableUnits: item.availableUnits,
          condition: item.condition,
          conditionDarija: item.conditionDarija,
          ownerName: item.ownerName,
          averageRating: item.averageRating,
          reviewCount: item.reviewCount,
          isPaused: item.isPaused,
          description: (item.description ?? '').slice(0, 120),
          specs: (item.specs ?? []).slice(0, 3),
        }));

        const myBookingsPayload = userProfile
          ? bookings
              .filter((b) => b.customerUid === userProfile.uid || b.userId === userProfile.uid)
              .slice(0, 20)
              .map((b) => ({
                id: b.id,
                referenceCode: b.referenceCode,
                status: b.status,
                startDate: b.startDate,
                endDate: b.endDate,
                rentalDays: b.rentalDays,
                titles: b.items.map((l) => l.title),
                rentalSubtotalMad: b.rentalSubtotalMad,
                totalCautionMad: b.totalCautionMad,
              }))
          : [];

        const bookingsPayload = bookings
          .filter((b) => b.status !== 'Terminée' && b.status !== 'Annulée' && b.status !== 'Refusée')
          .slice(0, 80)
          .map((b) => ({
          id: b.id,
          startDate: b.startDate,
          endDate: b.endDate,
          rentalDays: b.rentalDays,
          status: b.status,
          items: b.items.map((l) => ({
            equipmentId: l.equipmentId,
            quantity: l.quantity,
          })),
        }));

        const res = await fetch(buildApiUrl('/api/agent/chat'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            messages: conversationForApi,
            language,
            agentScope: clientEnv.agentScope,
            selectedCity,
            catalog: catalogPayload,
            bookings: bookingsPayload,
            signedIn: Boolean(userProfile),
            myBookings: myBookingsPayload,
            ...(pageContext ? { pageContext } : {}),
          }),
        });

        if (res.status === 429) {
          setErrorMsg(t.assistant.rateLimitError);
          setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
          return;
        }

        if (!res.ok || !res.body) {
          setErrorMsg(t.assistant.genericError);
          setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const applySseLine = (linePayload: string) => {
          const trimmed = linePayload.trim();
          if (!trimmed) return;
          let evt: {
            type?: string;
            mode?: 'gemini' | 'search_fallback';
            fallbackReason?: 'offline' | 'quota';
            text?: string;
            items?: AssistantToolItem[];
            quote?: RecommendedQuote;
            message?: string;
            action?: AssistantAction;
          };
          try {
            evt = JSON.parse(trimmed) as typeof evt;
          } catch {
            return;
          }

          if (evt.type === 'meta' && evt.mode) {
            setActiveMode(evt.mode);
            setFallbackReason(
              evt.mode === 'search_fallback'
                ? evt.fallbackReason ?? 'offline'
                : null
            );
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, mode: evt.mode } : m
              )
            );
          } else if (evt.type === 'tool') {
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id !== assistantMsgId) return m;
                const existingIds = new Set((m.items ?? []).map((it) => it.id));
                const mergedItems = [...(m.items ?? [])];
                for (const nextItem of evt.items ?? []) {
                  if (!existingIds.has(nextItem.id)) {
                    existingIds.add(nextItem.id);
                    mergedItems.push(nextItem);
                  }
                }
                return {
                  ...m,
                  items: mergedItems.slice(0, 4),
                  quote: evt.quote ?? m.quote,
                };
              })
            );
          } else if (evt.type === 'action' && evt.action) {
            const act = evt.action;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, actions: [...(m.actions ?? []), act].slice(0, 6) }
                  : m
              )
            );
          } else if (evt.type === 'delta' && typeof evt.text === 'string') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, text: m.text + evt.text }
                  : m
              )
            );
          } else if (evt.type === 'error' && evt.message) {
            setErrorMsg(evt.message);
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let nl = buffer.indexOf('\n');
          while (nl !== -1) {
            const line = buffer.slice(0, nl).replace(/\r$/, '');
            buffer = buffer.slice(nl + 1);
            if (line.startsWith('data:')) {
              applySseLine(line.slice(5));
            }
            nl = buffer.indexOf('\n');
          }
        }

        if (buffer.trim().startsWith('data:')) {
          applySseLine(buffer.trim().slice(5));
        }
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          setErrorMsg(t.assistant.genericError);
          setMessages((prev) =>
            prev.filter((m) => !(m.id === assistantMsgId && m.text.length === 0))
          );
        }
      } finally {
        abortRef.current = null;
        setStreaming(false);
      }
    },
    [
      streaming,
      useFirestoreQuota,
      userProfile,
      usageCount,
      dailyLimit,
      localQuotaKey,
      messages,
      equipment,
      bookings,
      language,
      selectedCity,
      t,
    ]
  );

  const handleFeedback = async (
    messageId: string,
    rating: 'up' | 'down'
  ) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, feedback: rating } : m))
    );
    if (useFirestoreQuota && userProfile) {
      try {
        await submitAiFeedbackInFirestore({
          uid: userProfile.uid,
          messageId,
          rating,
        });
      } catch {
        // Non-blocking feedback write
      }
    }
  };

  return (
    <>
      {/* Floating Assistant Launcher */}
      <div className="fixed bottom-5 start-4 sm:start-5 z-40">
        <button
          type="button"
          onClick={() => {
            setIsOpen((prev) => !prev);
            setTimeout(() => inputRef.current?.focus(), 120);
          }}
          aria-expanded={isOpen}
          aria-controls="kril-assistant-drawer"
          className="inline-flex items-center gap-2.5 px-4 py-3 min-h-[46px] rounded-[16px] bg-[#102c40] text-[#dbff00] border border-[#dbff00]/35 kril-shadow-2 hover:bg-[#173c57] transition-colors text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dbff00]"
        >
          <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.assistant.launcherLabel}</span>
        </button>
      </div>

      {/* Assistant Slide-over Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="kril-assistant-drawer"
            aria-label={t.assistant.title}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="fixed bottom-20 start-4 sm:start-5 z-40 w-[calc(100vw-2rem)] sm:w-[420px] max-h-[76vh] flex flex-col bg-white/95 dark:bg-[#0b1f2e]/95 backdrop-blur-xl border border-[#102c40]/15 dark:border-white/16 rounded-[22px] kril-shadow-3 overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3.5 bg-[#102c40] dark:bg-[#071520] text-[#f7fafc] flex items-center justify-between gap-3 border-b border-white/12 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <KrilLogo variant="mark" theme="dark" size={26} />
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold text-[#f7fafc] truncate">
                    {t.assistant.title}
                  </h2>
                  <p className="text-[11px] text-[#f7fafc]/70 truncate">
                    {activeMode === 'gemini'
                      ? t.assistant.modeGemini
                      : activeMode === 'search_fallback'
                        ? t.assistant.modeFallback
                        : t.assistant.subtitle}
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">
                      {t.assistant.quotaRemaining(remainingQuota, dailyLimit)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    title={t.assistant.newChatBtn}
                    aria-label={t.assistant.newChatBtn}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-[10px] text-[#f7fafc]/75 hover:text-[#dbff00] hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label={t.assistant.closeAria}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-[10px] text-[#f7fafc]/80 hover:text-[#102c40] hover:bg-[#dbff00] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Bilingual Fallback Banner when AI is offline or quota exceeded */}
            {activeMode === 'search_fallback' && (
              <div
                role="status"
                className="px-4 py-2 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200/80 dark:border-amber-500/30 text-[11px] text-amber-950 dark:text-amber-100 space-y-0.5 shrink-0"
              >
                <p dir="ltr" className="font-medium leading-snug">
                  {fallbackReason === 'quota'
                    ? 'IA temporairement indisponible (quota atteint) — recherche catalogue & FAQ actives.'
                    : 'IA temporairement indisponible — mode recherche catalogue & FAQ actif.'}
                </p>
                <p dir="rtl" className="font-medium leading-snug opacity-90">
                  الذكاء الاصطناعي غير متاح مؤقتاً — البحث فالكاطالوغ والأسئلة خدامين.
                </p>
              </div>
            )}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-sm">
              {messages.length === 0 ? (
                <div className="space-y-4 py-2">
                  <div className="space-y-1.5">
                    <h3 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
                      {t.assistant.welcomeTitle}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#102c40]/75 dark:text-[#f7fafc]/75">
                      {t.assistant.welcomeBody}
                    </p>
                  </div>

                  <div className="space-y-3 pt-1">
                    {MULTILINGUAL_CHIP_GROUPS.map((group) => (
                      <div key={group.id} className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#102c40]/55 dark:text-[#f7fafc]/55">
                          {group.label}
                        </div>
                        <div className="space-y-1.5">
                          {group.prompts.map((prompt) => (
                            <button
                              key={prompt}
                              type="button"
                              dir={group.dir}
                              onClick={() => void sendPrompt(prompt)}
                              className="w-full text-start px-3.5 py-2 min-h-[38px] rounded-[12px] border border-[#102c40]/14 dark:border-white/14 bg-[#f7fafc] dark:bg-[#071520] hover:border-[#14907f] dark:hover:border-[#dbff00]/60 text-xs font-medium text-[#102c40] dark:text-[#f7fafc] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                            >
                              <span>{renderBidiText(prompt)}</span>
                              <ArrowRight
                                className={`w-3.5 h-3.5 shrink-0 opacity-60 ${
                                  group.dir === 'rtl' ? 'rotate-180' : ''
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const fallbackDir =
                    idx > 0 && hasArabicScript(messages[idx - 1].text)
                      ? 'rtl'
                      : language === 'darija'
                        ? 'rtl'
                        : 'ltr';
                  const msgDir = msg.text.trim()
                    ? hasArabicScript(msg.text)
                      ? 'rtl'
                      : 'ltr'
                    : fallbackDir;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === 'user' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        dir={msgDir}
                        className={`max-w-[90%] rounded-[14px] px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                          msgDir === 'rtl' ? 'text-right' : 'text-left'
                        } ${
                          msg.role === 'user'
                            ? 'bg-[#102c40] text-[#f7fafc] dark:bg-[#dbff00] dark:text-[#102c40] font-medium'
                            : 'bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] border border-[#102c40]/12 dark:border-white/12'
                        }`}
                      >
                        {msg.text ? (
                          renderBidiText(msg.text)
                        ) : (
                          <span className="opacity-65 italic">
                            {t.assistant.thinkingLabel}
                          </span>
                        )}
                      </div>

                      {/* Quote summary when calculated */}
                      {msg.role === 'assistant' && msg.quote && (
                        <div
                          dir={msgDir}
                          className="mt-1.5 px-2.5 py-1.5 text-[11px] font-mono tabular-nums text-[#14907f] dark:text-[#33c2ad]"
                        >
                          <bdi dir="ltr" className="inline-block">
                            {t.assistant.quoteSummary(
                              msg.quote.rentalDays,
                              msg.quote.rentalSubtotalMad,
                              msg.quote.totalCautionMad,
                              msg.quote.discountPercent
                            )}
                          </bdi>
                        </div>
                      )}

                      {/* Actionable equipment cards returned by tools */}
                      {msg.role === 'assistant' &&
                        msg.items &&
                        msg.items.length > 0 && (
                          <div className="w-full mt-2 space-y-2">
                            {msg.items.map((toolItem) => {
                              const fullItem = equipment.find(
                                (eq) => eq.id === toolItem.id
                              );
                              const label =
                                msgDir === 'rtl' || language === 'darija'
                                  ? toolItem.titleDarija || toolItem.title
                                  : toolItem.title;
                              return (
                                <div
                                  key={toolItem.id}
                                  className="p-2.5 rounded-[12px] border border-[#102c40]/12 dark:border-white/12 bg-white dark:bg-[#0c2030] flex items-center justify-between gap-2.5"
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc] truncate">
                                      {label}
                                    </div>
                                    <div className="text-[11px] text-[#102c40]/70 dark:text-[#f7fafc]/70 font-mono tabular-nums truncate">
                                      {toolItem.city} ·{' '}
                                      <bdi dir="ltr" className="inline-block">
                                        {formatMad(toolItem.dailyPriceMad, language)}
                                      </bdi>
                                      /j ·{' '}
                                      <bdi dir="ltr" className="inline-block">
                                        {formatMad(toolItem.cautionMad, language)}
                                      </bdi>
                                    </div>
                                  </div>
                                  {fullItem && (
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onSelectItem(fullItem);
                                          setIsOpen(false);
                                        }}
                                        className="px-2.5 py-1.5 min-h-[34px] rounded-[9px] border border-[#102c40]/15 dark:border-white/15 text-[11px] font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/5 dark:hover:bg-white/10 cursor-pointer"
                                      >
                                        {t.assistant.viewListingBtn}
                                      </button>
                                    <button
                                      type="button"
                                      disabled={fullItem.availableUnits <= 0}
                                      onClick={() => onQuickAdd(fullItem)}
                                      aria-label={`${t.assistant.addToRequestBtn} ${label}`}
                                      className="px-2.5 py-1.5 min-h-[34px] rounded-[9px] bg-[#102c40] text-[#dbff00] text-[11px] font-bold inline-flex items-center gap-1 hover:bg-[#173c57] disabled:opacity-45 cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" aria-hidden="true" />
                                      <span>{t.assistant.addToRequestBtn}</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}


                      {/* Confirmable actions proposed by the agent */}
                      {msg.role === 'assistant' && msg.actions && msg.actions.length > 0 && (
                        <div className="w-full mt-2 flex flex-wrap gap-2" data-testid="assistant-actions">
                          {msg.actions.map((action, ai) => {
                            const key = `${msg.id}_${ai}`;
                            const done = msg.doneActions?.includes(key);
                            const label =
                              action.kind === 'add_to_cart'
                                ? `${language === 'darija' ? 'زيد للسلة' : language === 'en' ? 'Add to cart' : 'Ajouter au panier'} : ${action.title}${action.quantity > 1 ? ` ×${action.quantity}` : ''}`
                                : action.label;
                            return (
                              <button
                                key={key}
                                type="button"
                                disabled={done}
                                onClick={() => {
                                  if (action.kind === 'add_to_cart') {
                                    const full = equipment.find((eq) => eq.id === action.equipmentId);
                                    if (full) onQuickAdd(full);
                                  } else if (action.kind === 'navigate') {
                                    onNavigate?.(action.view);
                                  } else {
                                    onNavigate?.('contact');
                                  }
                                  setMessages((prev) =>
                                    prev.map((m) =>
                                      m.id === msg.id
                                        ? { ...m, doneActions: [...(m.doneActions ?? []), key] }
                                        : m
                                    )
                                  );
                                }}
                                className="px-3 py-2 min-h-[36px] rounded-[12px] bg-[#dbff00] text-[#102c40] text-xs font-bold border border-[#102c40]/25 disabled:opacity-50 cursor-pointer"
                              >
                                {done ? '✓ ' : ''}
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      )}

                    {/* Feedback buttons */}
                    {msg.role === 'assistant' && msg.text.length > 0 && !streaming && (
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60">
                        {msg.feedback ? (
                          <span>{t.assistant.feedbackThanks}</span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleFeedback(msg.id, 'up')}
                              aria-label={t.assistant.feedbackHelpful}
                              className="p-1.5 rounded-[8px] hover:bg-[#102c40]/8 dark:hover:bg-white/10 hover:text-[#14907f] transition-colors cursor-pointer"
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleFeedback(msg.id, 'down')}
                              aria-label={t.assistant.feedbackNotHelpful}
                              className="p-1.5 rounded-[8px] hover:bg-[#102c40]/8 dark:hover:bg-white/10 hover:text-rose-600 transition-colors cursor-pointer"
                            >
                              <ThumbsDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                    </div>
                  );
                })
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="text-xs px-3 py-2 rounded-[10px] bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 text-rose-800 dark:text-rose-200"
                >
                  {errorMsg}
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendPrompt(draft);
              }}
              className="p-3 border-t border-[#102c40]/12 dark:border-white/12 bg-white/80 dark:bg-[#071520]/80 flex items-center gap-2 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                dir={
                  draft.trim().length > 0
                    ? hasArabicScript(draft)
                      ? 'rtl'
                      : 'ltr'
                    : messages.length > 0 &&
                        hasArabicScript(messages[messages.length - 1].text)
                      ? 'rtl'
                      : language === 'darija'
                        ? 'rtl'
                        : 'ltr'
                }
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={streaming || remainingQuota <= 0}
                placeholder={
                  remainingQuota <= 0
                    ? t.assistant.quotaReached
                    : t.assistant.inputPlaceholder
                }
                maxLength={1200}
                className="flex-1 min-w-0 px-3.5 py-2.5 min-h-[42px] text-xs rounded-[12px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#0b1f2e] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00]"
              />
              {voiceSupported && !streaming && (
                <button
                  type="button"
                  onClick={() => {
                    if (listening) {
                      recognitionRef.current?.stop();
                      return;
                    }
                    const Ctor = getSpeechRecognitionCtor();
                    if (!Ctor) return;
                    const rec = new Ctor();
                    rec.lang = language === 'darija' ? 'ar-MA' : language === 'en' ? 'en-US' : 'fr-FR';
                    rec.interimResults = false;
                    rec.continuous = false;
                    rec.onresult = (e) => {
                      const text = Array.from(e.results)
                        .map((r) => r[0]?.transcript ?? '')
                        .join(' ')
                        .trim();
                      if (text) setDraft((d) => (d ? `${d} ${text}` : text).slice(0, 1200));
                    };
                    rec.onerror = () => setListening(false);
                    rec.onend = () => setListening(false);
                    recognitionRef.current = rec;
                    setListening(true);
                    try {
                      rec.start();
                    } catch {
                      setListening(false);
                    }
                  }}
                  aria-label={language === 'darija' ? 'هضر بالصوت' : language === 'en' ? 'Voice input' : 'Saisie vocale'}
                  aria-pressed={listening}
                  data-testid="assistant-mic"
                  className={`w-10 h-10 min-h-[42px] min-w-[42px] rounded-[12px] border border-[#102c40]/15 dark:border-white/15 inline-flex items-center justify-center cursor-pointer shrink-0 ${listening ? 'bg-rose-600 text-white animate-pulse' : 'bg-[#f7fafc] dark:bg-[#0b1f2e] text-[#102c40] dark:text-[#f7fafc]'}`}
                >
                  <Mic className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              {streaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  aria-label={t.assistant.stopLabel}
                  className="px-3.5 py-2.5 min-h-[42px] rounded-[12px] bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Square className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.assistant.stopLabel}</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!draft.trim() || remainingQuota <= 0}
                  aria-label={t.assistant.sendAria}
                  className="w-10 h-10 min-h-[42px] min-w-[42px] rounded-[12px] bg-[#102c40] text-[#dbff00] hover:bg-[#173c57] disabled:opacity-45 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                </button>
              )}
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
