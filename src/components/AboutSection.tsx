import { ArrowDownRight, Coins, Wallet } from 'lucide-react';
import { COPY } from '../i18n/translations';
import type { Language } from '../types';
import { ScrollReveal } from './ScrollReveal';

interface AboutSectionProps {
  language: Language;
  citiesCount: number;
}

export function AboutSection({ language, citiesCount }: AboutSectionProps) {
  const t = COPY[language];

  return (
    <section id="about" className="relative py-24 lg:py-36 overflow-x-clip">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <ScrollReveal variant="up">
          <div className="max-w-3xl space-y-4">
            <div className="kril-mono-label text-[#14907f] dark:text-[#dbff00]">
              {t.about.kicker}
            </div>
            <h2 className="font-display kril-section-heading font-bold tracking-[-0.03em] leading-[1.02] text-[#102c40] dark:text-[#f7fafc] text-[clamp(1.85rem,3.8vw,3.25rem)]">
              {t.about.heading}
            </h2>
            <p className="text-base sm:text-lg text-[#102c40]/80 dark:text-[#f7fafc]/80 leading-relaxed">
              {t.about.lead}
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <ScrollReveal
            variant="up"
            delayMs={40}
            depth3d
            className="md:col-span-7 h-full"
          >
            <div className="h-full p-7 sm:p-9 kril-glass flex flex-col justify-between gap-6 transition-transform duration-300 hover:-translate-y-1">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-[14px] bg-[#102c40] text-[#dbff00]">
                <Wallet className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-2.5">
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#102c40] dark:text-[#f7fafc]">
                  {t.about.forRentersTitle}
                </h3>
                <p className="text-sm sm:text-base text-[#102c40]/80 dark:text-[#f7fafc]/80 leading-relaxed">
                  {t.about.forRentersBody}
                </p>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal
            variant="up"
            delayMs={90}
            depth3d
            className="md:col-span-5 h-full"
          >
            <div className="h-full p-7 sm:p-9 kril-glass border-[#14907f]/35 dark:border-[#dbff00]/30 flex flex-col justify-between gap-6 transition-transform duration-300 hover:-translate-y-1">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-[14px] bg-[#dbff00] text-[#102c40]">
                <Coins className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-2.5">
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#102c40] dark:text-[#f7fafc]">
                  {t.about.forOwnersTitle}
                </h3>
                <p className="text-sm sm:text-base text-[#102c40]/80 dark:text-[#f7fafc]/80 leading-relaxed">
                  {t.about.forOwnersBody}
                </p>
              </div>
            </div>
          </ScrollReveal>
        </div>

        <ScrollReveal variant="scale" delayMs={120}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {t.about.highlights.map((item, idx) => {
              const displayValue =
                idx === 0
                  ? language === 'darija'
                    ? `${citiesCount}+ مدينة`
                    : language === 'en' ? `${citiesCount}+ cities` : `${citiesCount}+ villes`
                  : item.value;
              return (
                <div
                  key={item.label}
                  className="p-6 kril-glass flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between gap-2 kril-mono-label kril-stat-label text-[#102c40]/70 dark:text-[#f7fafc]/70">
                    <span>{item.label}</span>
                    <ArrowDownRight
                      className="w-4 h-4 text-[#14907f] dark:text-[#dbff00] rtl:rotate-90"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-[#102c40] dark:text-[#dbff00] tabular-nums">
                    {idx === 0 ? (
                      <>
                        <span dir="ltr" className="font-mono">
                          {citiesCount}+
                        </span>{' '}
                        <span>{language === 'darija' ? 'مدينة' : language === 'en' ? 'cities' : 'villes'}</span>
                      </>
                    ) : idx === 1 ? (
                      <span dir="ltr" className="font-mono">
                        {displayValue}
                      </span>
                    ) : (
                      <>
                        <span dir="ltr" className="font-mono">
                          5
                        </span>{' '}
                        <span>{language === 'darija' ? 'أصناف' : language === 'en' ? 'categories' : 'univers'}</span>
                      </>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
