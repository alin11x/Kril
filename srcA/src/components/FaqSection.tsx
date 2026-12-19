import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, Mail, Phone, Plus } from 'lucide-react';
import { COPY } from '../i18n/translations';
import type { Language } from '../types';

interface FaqSectionProps {
  language: Language;
}

export function FaqSection({ language }: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const t = COPY[language];

  return (
    <section
      id="faq"
      className="kril-scrim border-t border-[#102c40]/10 dark:border-white/12 py-20 sm:py-24 lg:py-32 transition-colors duration-300"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 space-y-6"
        >
          <div className="space-y-3">
            <span className="kril-mono-label inline-block px-2.5 py-1 rounded-[6px] bg-[#102c40]/10 dark:bg-white/10 text-[#14907f] dark:text-[#dbff00] font-bold">
              {t.faq.kicker}
            </span>
            <h2
              className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.03em] leading-[1.06] text-[#102c40] dark:text-[#f7fafc]"
              style={{ textWrap: 'balance' }}
            >
              {t.faq.heading}
            </h2>
            <p className="text-sm sm:text-base text-[#102c40]/75 dark:text-[#f7fafc]/75 leading-relaxed">
              {t.faq.subheading}
            </p>
          </div>

          <div className="p-6 sm:p-7 rounded-[24px] bg-[#102c40] dark:bg-[#0c2030]/85 border border-[#102c40] dark:border-white/16 text-[#f7fafc] kril-shadow-2 space-y-5">
            <div>
              <h3 className="font-display text-lg font-bold text-[#dbff00]">
                {t.faq.supportTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#f7fafc]/80 mt-1.5 leading-relaxed">
                {t.faq.supportBody}
              </p>
            </div>
            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center gap-2.5 text-[#f7fafc]/95">
                <Mail className="w-4 h-4 text-[#dbff00] shrink-0" aria-hidden="true" />
                <span className="text-[#f7fafc]/70">{t.faq.supportEmailLabel} ·</span>
                <span className="font-mono font-bold">support@kril.ma</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#f7fafc]/95">
                <Phone className="w-4 h-4 text-[#dbff00] shrink-0" aria-hidden="true" />
                <span className="text-[#f7fafc]/70">{t.faq.supportPhoneLabel} ·</span>
                <span className="font-mono font-bold tabular-nums" dir="ltr">
                  +212 5 39 00 42 10
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-[#f7fafc]/80">
                <Clock className="w-4 h-4 text-[#dbff00] shrink-0" aria-hidden="true" />
                <span>{t.faq.supportHours}</span>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="lg:col-span-7 space-y-3.5">
          {t.faq.items.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className="kril-glass rounded-[24px] overflow-hidden kril-shadow-1"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-start font-display text-base sm:text-lg font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/5 dark:hover:bg-white/6 transition-colors cursor-pointer"
                >
                  <span>{item.question}</span>
                  <span
                    className={`w-8 h-8 rounded-[10px] inline-flex items-center justify-center shrink-0 transition-colors ${
                      isOpen
                        ? 'bg-[#dbff00] text-[#102c40]'
                        : 'bg-[#102c40]/8 dark:bg-white/10 text-[#102c40] dark:text-[#f7fafc]'
                    }`}
                  >
                    <Plus
                      className={`w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isOpen ? 'rotate-45' : 'rotate-0'
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="faq-answer"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 pt-2 text-sm text-[#102c40]/82 dark:text-[#f7fafc]/82 leading-relaxed border-t border-[#102c40]/10 dark:border-white/10">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
