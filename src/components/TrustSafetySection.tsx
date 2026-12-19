import { motion } from 'motion/react';
import { COPY } from '../i18n/translations';
import type { Language } from '../types';
import { ZelligePattern } from './ZelligePattern';

interface TrustSafetySectionProps {
  language: Language;
}

function CautionShieldIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className="w-10 h-10 text-[#14907f] dark:text-[#dbff00]"
      aria-hidden="true"
    >
      <motion.path
        d="M24 5L9 11.5V22.5C9 32.4 15.4 41.4 24 44C32.6 41.4 39 32.4 39 22.5V11.5L24 5Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.path
        d="M17.5 24.5L22 29L31 19.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.65, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

function VerifiedIdentityIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className="w-9 h-9 text-[#14907f] dark:text-[#dbff00]"
      aria-hidden="true"
    >
      <motion.circle
        cx="19"
        cy="17"
        r="6.5"
        stroke="currentColor"
        strokeWidth="2.2"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.path
        d="M8 38C8 31.8 12.9 27 19 27C25.1 27 30 31.8 30 38"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.75, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.path
        d="M32 21L35.5 24.5L42 17"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

function LocalHandoverIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className="w-9 h-9 text-[#14907f] dark:text-[#dbff00]"
      aria-hidden="true"
    >
      <motion.rect
        x="7"
        y="12"
        width="34"
        height="24"
        rx="6"
        stroke="currentColor"
        strokeWidth="2.2"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.path
        d="M15 24H33M24 17V31"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

export function TrustSafetySection({ language }: TrustSafetySectionProps) {
  const t = COPY[language];
  const [heroPillar, secondPillar, thirdPillar] = t.trust.pillars;

  return (
    <section className="kril-scrim border-t border-[#102c40]/10 dark:border-white/12 py-20 sm:py-24 lg:py-32 transition-colors duration-300">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Editorial Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl space-y-3"
        >
          <span className="kril-mono-label inline-block px-2.5 py-1 rounded-[6px] bg-[#102c40]/10 dark:bg-white/10 text-[#14907f] dark:text-[#dbff00] font-bold">
            {t.trust.kicker}
          </span>
          <h2
            className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.03em] leading-[1.06] text-[#102c40] dark:text-[#f7fafc]"
            style={{ textWrap: 'balance' }}
          >
            {t.trust.heading}
          </h2>
          <p className="text-sm sm:text-base text-[#102c40]/75 dark:text-[#f7fafc]/75 leading-relaxed">
            {t.trust.subheading}
          </p>
        </motion.div>

        {/* 3 Asymmetric Liquid Zellige Trust Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
          {heroPillar && (
            <motion.article
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 lg:row-span-2 relative kril-glass rounded-[24px] p-7 sm:p-9 flex flex-col justify-between gap-8 overflow-hidden kril-shadow-2"
            >
              <ZelligePattern
                opacityClassName="opacity-[0.045]"
                className="text-[#102c40] dark:text-[#a3f5e6]"
              />
              <div className="relative z-10 flex items-center justify-between gap-4">
                <div className="w-16 h-16 rounded-[18px] bg-[#102c40]/8 dark:bg-white/10 border border-[#102c40]/12 dark:border-white/14 flex items-center justify-center">
                  <CautionShieldIcon />
                </div>
                <span className="kril-mono-label px-2.5 py-1 rounded-[6px] bg-[#dbff00] text-[#102c40] font-bold">
                  01 / MAD
                </span>
              </div>

              <div className="relative z-10 space-y-3">
                <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#102c40] dark:text-[#f7fafc]">
                  {heroPillar.title}
                </h3>
                <p className="text-sm sm:text-base text-[#102c40]/78 dark:text-[#f7fafc]/78 leading-relaxed">
                  {heroPillar.desc}
                </p>
              </div>
            </motion.article>
          )}

          {secondPillar && (
            <motion.article
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.52, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 kril-glass rounded-[24px] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6 kril-shadow-1"
            >
              <div className="w-14 h-14 rounded-[16px] bg-[#102c40]/8 dark:bg-white/10 border border-[#102c40]/12 dark:border-white/14 flex items-center justify-center shrink-0">
                <VerifiedIdentityIcon />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="kril-mono-label text-[#14907f] dark:text-[#dbff00] font-bold">
                    02
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#102c40] dark:text-[#f7fafc]">
                    {secondPillar.title}
                  </h3>
                </div>
                <p className="text-sm text-[#102c40]/78 dark:text-[#f7fafc]/78 leading-relaxed">
                  {secondPillar.desc}
                </p>
              </div>
            </motion.article>
          )}

          {thirdPillar && (
            <motion.article
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.52, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 kril-glass rounded-[24px] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6 kril-shadow-1"
            >
              <div className="w-14 h-14 rounded-[16px] bg-[#102c40]/8 dark:bg-white/10 border border-[#102c40]/12 dark:border-white/14 flex items-center justify-center shrink-0">
                <LocalHandoverIcon />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="kril-mono-label text-[#14907f] dark:text-[#dbff00] font-bold">
                    03
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#102c40] dark:text-[#f7fafc]">
                    {thirdPillar.title}
                  </h3>
                </div>
                <p className="text-sm text-[#102c40]/78 dark:text-[#f7fafc]/78 leading-relaxed">
                  {thirdPillar.desc}
                </p>
              </div>
            </motion.article>
          )}
        </div>
      </div>
    </section>
  );
}
