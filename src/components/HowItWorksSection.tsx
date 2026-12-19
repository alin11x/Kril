import { useRef, useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { ArrowRight, PlusCircle } from 'lucide-react';
import { COPY } from '../i18n/translations';
import type { Language } from '../types';
import { MagneticWrap } from './GlobalEnhancements';

interface HowItWorksSectionProps {
  language: Language;
  onBrowseCatalog: () => void;
  onListGear: () => void;
}

export function HowItWorksSection({
  language,
  onBrowseCatalog,
  onListGear,
}: HowItWorksSectionProps) {
  const [roleTab, setRoleTab] = useState<'renter' | 'owner'>('renter');
  const stepsContainerRef = useRef<HTMLDivElement | null>(null);
  const t = COPY[language];

  const { scrollYProgress } = useScroll({
    target: stepsContainerRef,
    offset: ['start 75%', 'end 65%'],
  });
  const lineScaleY = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  const steps =
    roleTab === 'renter'
      ? t.howItWorks.renterSteps
      : t.howItWorks.ownerSteps;

  return (
    <section
      id="how-it-works"
      className="kril-scrim border-t border-[#102c40]/10 dark:border-white/12 py-20 sm:py-24 lg:py-32 transition-colors duration-300"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Sticky Left Editorial Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
            <div className="kril-glass p-6 sm:p-8 rounded-[24px] space-y-5">
              <span className="kril-mono-label inline-block px-2.5 py-1 rounded-[6px] bg-[#102c40]/10 dark:bg-white/10 text-[#14907f] dark:text-[#dbff00] font-bold">
                {language === 'darija' ? 'كيفاش كتخدم' : language === 'en' ? 'How it works' : 'Mode d’emploi'}
              </span>

              <h2
                className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.03em] leading-[1.06] text-[#102c40] dark:text-[#f7fafc]"
                style={{ textWrap: 'balance' }}
              >
                {t.howItWorks.heading}
              </h2>

              <p className="text-sm sm:text-base text-[#102c40]/75 dark:text-[#f7fafc]/75 leading-relaxed">
                {t.howItWorks.subheading}
              </p>

              {/* Segmented Control */}
              <div
                role="tablist"
                aria-label={t.howItWorks.heading}
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[14px] bg-[#102c40]/8 dark:bg-[#071520]/80 border border-[#102c40]/14 dark:border-white/14"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={roleTab === 'renter'}
                  onClick={() => setRoleTab('renter')}
                  className={`relative px-4 py-2 text-xs font-bold rounded-[10px] transition-colors whitespace-nowrap cursor-pointer ${
                    roleTab === 'renter'
                      ? 'text-[#dbff00] dark:text-[#071520]'
                      : 'text-[#102c40]/80 dark:text-[#f7fafc]/80 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
                  }`}
                >
                  {roleTab === 'renter' && (
                    <motion.span
                      layoutId="kril-howitworks-tab"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-[10px] bg-[#102c40] dark:bg-[#dbff00]"
                    />
                  )}
                  <span className="relative z-10">{t.howItWorks.renterTab}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={roleTab === 'owner'}
                  onClick={() => setRoleTab('owner')}
                  className={`relative px-4 py-2 text-xs font-bold rounded-[10px] transition-colors whitespace-nowrap cursor-pointer ${
                    roleTab === 'owner'
                      ? 'text-[#dbff00] dark:text-[#071520]'
                      : 'text-[#102c40]/80 dark:text-[#f7fafc]/80 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
                  }`}
                >
                  {roleTab === 'owner' && (
                    <motion.span
                      layoutId="kril-howitworks-tab"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-[10px] bg-[#102c40] dark:bg-[#dbff00]"
                    />
                  )}
                  <span className="relative z-10">{t.howItWorks.ownerTab}</span>
                </button>
              </div>

              <div className="pt-2">
                {roleTab === 'renter' ? (
                  <MagneticWrap>
                    <button
                      type="button"
                      onClick={onBrowseCatalog}
                      className="group kril-btn-primary inline-flex items-center gap-2.5 px-6 py-3.5 min-h-[48px] text-sm cursor-pointer"
                    >
                      <span>{t.howItWorks.renterCta}</span>
                      <ArrowRight
                        className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                        aria-hidden="true"
                      />
                    </button>
                  </MagneticWrap>
                ) : (
                  <MagneticWrap>
                    <button
                      type="button"
                      onClick={onListGear}
                      className="kril-btn-primary inline-flex items-center gap-2.5 px-6 py-3.5 min-h-[48px] text-sm cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.howItWorks.ownerCta}</span>
                    </button>
                  </MagneticWrap>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Scroll-Driven Vertical Progress Line & Step Cards */}
          <div ref={stepsContainerRef} className="lg:col-span-7 relative ps-8 sm:ps-12">
            {/* Background Track */}
            <div
              aria-hidden="true"
              className="absolute start-3 sm:start-5 top-8 bottom-8 w-[2px] rounded-full bg-[#102c40]/14 dark:bg-white/14"
            />
            {/* Animated Volt Scroll Progress Line */}
            <motion.div
              aria-hidden="true"
              style={{ scaleY: lineScaleY }}
              className="absolute start-3 sm:start-5 top-8 bottom-8 w-[2px] origin-top rounded-full bg-[#14907f] dark:bg-[#dbff00]"
            />

            <div className="space-y-6">
              {steps.map((step, idx) => (
                <motion.div
                  key={`${roleTab}-${step.index}`}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative kril-glass p-6 sm:p-8 rounded-[24px] kril-shadow-1 space-y-4"
                >
                  {/* Step Node Marker */}
                  <span
                    aria-hidden="true"
                    className="absolute -start-[26px] sm:-start-[34px] top-8 w-3.5 h-3.5 rounded-full bg-[#dbff00] border-2 border-[#102c40] dark:border-[#071520] shadow-xs"
                  />

                  <div className="flex items-center justify-between gap-3">
                    <span className="kril-mono-label font-bold px-2.5 py-1 rounded-[6px] bg-[#dbff00] text-[#102c40]">
                      {step.index}
                    </span>
                    <span className="kril-mono-label text-[#102c40]/50 dark:text-[#f7fafc]/50">
                      {roleTab === 'renter'
                        ? t.howItWorks.renterTab
                        : t.howItWorks.ownerTab}
                    </span>
                  </div>

                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#102c40] dark:text-[#f7fafc]">
                    {step.title}
                  </h3>

                  <p className="text-sm sm:text-base text-[#102c40]/78 dark:text-[#f7fafc]/78 leading-relaxed">
                    {step.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
