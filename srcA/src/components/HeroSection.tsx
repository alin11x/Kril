import { useEffect, useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  MapPin,
  PlusCircle,
  Search,
} from 'lucide-react';
import { CATEGORIES } from '../data/mockData';
import { CATEGORY_LABELS, COPY } from '../i18n/translations';
import type { CategoryId, Language, MoroccanCity } from '../types';
import { Hero3DShowcase } from './Hero3DShowcase';
import { ZelligePattern } from './ZelligePattern';
import { MagneticWrap } from './GlobalEnhancements';

interface HeroSectionProps {
  language: Language;
  searchQuery: string;
  selectedCity: MoroccanCity | 'ALL';
  selectedCategory: CategoryId | 'ALL';
  startDate?: string;
  cities: string[];
  itemsCount: number;
  onToggleLanguage: (lang: Language) => void;
  onSearchChange: (q: string) => void;
  onCityChange: (city: MoroccanCity | 'ALL') => void;
  onSelectCategory: (category: CategoryId | 'ALL') => void;
  onStartDateChange?: (date: string) => void;
  onBrowseCatalog: () => void;
  onListGear: () => void;
  onOpenAdmin: () => void;
  onOpenFounder: () => void;
}

function AnimatedCounter({
  value,
  suffix = '',
}: {
  value: number;
  suffix?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(shouldReduceMotion ? value : 0);

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const duration = 700;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) {
        raf = window.requestAnimationFrame(tick);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [value, shouldReduceMotion]);

  return (
    <span className="tabular-nums">
      {display.toLocaleString('fr-MA')}
      {suffix}
    </span>
  );
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function HeroSection({
  language,
  searchQuery,
  selectedCity,
  selectedCategory,
  startDate,
  cities,
  itemsCount,
  onSearchChange,
  onCityChange,
  onSelectCategory,
  onStartDateChange,
  onBrowseCatalog,
  onListGear,
}: HeroSectionProps) {
  const t = COPY[language];
  const [localDate, setLocalDate] = useState(startDate ?? getTodayIso());

  useEffect(() => {
    if (startDate) setLocalDate(startDate);
  }, [startDate]);

  const handleCategoryJump = (category: CategoryId | 'ALL') => {
    onSelectCategory(category);
    onBrowseCatalog();
  };

  const handleQuickSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    onBrowseCatalog();
  };

  // Split title cleanly so one focal phrase/word highlights in Volt
  const headlineLines =
    language === 'darija'
      ? {
          line1: 'أحسن ماتريال فالمغرب،',
          accent: 'كريه!',
        }
      : language === 'en'
        ? {
            line1: 'Rent the best.',
            accent: 'Without buying.',
          }
        : {
            line1: 'Louez le meilleur.',
            accent: 'Sans acheter.',
          };

  return (
    <section className="relative pt-6 pb-16 sm:pt-8 sm:pb-24 lg:pb-32 overflow-hidden">
      <div className="relative max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative kril-glass kril-glass-hero p-6 sm:p-10 lg:p-14 overflow-hidden">
          <ZelligePattern
            opacityClassName="opacity-[0.05]"
            className="text-[#102c40] dark:text-[#a3f5e6]"
          />

          <div className="relative z-10 space-y-10 lg:space-y-12">
            {/* Editorial Kicker */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex flex-wrap items-center gap-3">
                <span className="kril-mono-label px-2.5 py-1 rounded-[6px] bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#071520] font-bold">
                  {t.hero.tagline}
                </span>
                <span
                  className="text-sm font-semibold text-[#102c40]/85 dark:text-[#a3f5e6]"
                  dir="rtl"
                >
                  {t.hero.arabicTagline}
                </span>
              </div>

              <span className="kril-mono-label text-[#102c40]/70 dark:text-[#f7fafc]/70">
                {cities.slice(0, 3).join(' · ')} +{Math.max(0, cities.length - 3)}
              </span>
            </div>

            {/* Monumental Fluid Display Headline with Line Mask Reveal */}
            <h1 className="font-display kril-hero-headline font-bold tracking-[-0.04em] leading-[0.94] text-[#102c40] dark:text-[#f7fafc] max-w-6xl text-[clamp(2.75rem,7.2vw,7.25rem)] [text-wrap:balance]">
              <span className="block overflow-hidden pb-2">
                <motion.span
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.64, ease: [0.16, 1, 0.3, 1] }}
                  className="block"
                >
                  {headlineLines.line1}
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-3">
                <motion.span
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    duration: 0.64,
                    delay: 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="inline-block px-2 -mx-2 rounded-[14px] bg-[#102c40] text-[#dbff00] dark:bg-transparent dark:px-0 dark:mx-0 dark:text-[#dbff00]"
                >
                  {headlineLines.accent}
                </motion.span>
              </span>
            </h1>

            {/* 12-Col Split: Command Bar + Metrics (Left) / 3D Showcase (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between gap-7">
                <div className="space-y-6">
                  <p className="text-base sm:text-lg text-[#102c40]/80 dark:text-[#f7fafc]/80 leading-relaxed max-w-2xl">
                    {t.hero.subtitle}
                  </p>

                  {/* Glass Command Bar Search (What / City / Dates) */}
                  <form
                    onSubmit={handleQuickSearchSubmit}
                    className="p-2 rounded-[20px] bg-white/80 dark:bg-[#071520]/75 border border-[#102c40]/14 dark:border-white/16 backdrop-blur-md grid grid-cols-1 sm:grid-cols-12 gap-2 kril-shadow-1"
                  >
                    <div className="sm:col-span-5 relative flex items-center">
                      <Search
                        className="w-4 h-4 text-[#14907f] dark:text-[#dbff00] absolute start-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder={t.hero.quickSearch.keywordPlaceholder}
                        aria-label={t.hero.quickSearch.keywordPlaceholder}
                        className="w-full h-12 ps-10 pe-3 rounded-[14px] bg-[#f7fafc]/95 dark:bg-[#0b1f2e]/90 border border-[#102c40]/12 dark:border-white/12 text-xs sm:text-sm text-[#102c40] dark:text-[#f7fafc] placeholder:text-[#102c40]/55 dark:placeholder:text-[#f7fafc]/50 focus:outline-none focus:ring-2 focus:ring-[#dbff00]"
                      />
                    </div>

                    <div className="sm:col-span-3 relative flex items-center">
                      <MapPin
                        className="w-4 h-4 text-[#14907f] dark:text-[#dbff00] absolute start-3 pointer-events-none"
                        aria-hidden="true"
                      />
                      <select
                        value={selectedCity}
                        onChange={(e) =>
                          onCityChange(e.target.value as MoroccanCity | 'ALL')
                        }
                        aria-label={t.hero.quickSearch.allCities}
                        className="w-full h-12 ps-9 pe-2.5 rounded-[14px] bg-[#f7fafc]/95 dark:bg-[#0b1f2e]/90 border border-[#102c40]/12 dark:border-white/12 text-xs font-medium text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:ring-2 focus:ring-[#dbff00] cursor-pointer"
                      >
                        <option value="ALL">
                          {t.hero.quickSearch.allCities}
                        </option>
                        {cities.map((city) => (
                          <option key={city} value={city}>
                            {city}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2 relative flex items-center">
                      <Calendar
                        className="w-3.5 h-3.5 text-[#14907f] dark:text-[#dbff00] absolute start-2.5 pointer-events-none hidden xl:block"
                        aria-hidden="true"
                      />
                      <input
                        type="date"
                        min={getTodayIso()}
                        value={localDate}
                        onChange={(e) => {
                          setLocalDate(e.target.value);
                          onStartDateChange?.(e.target.value);
                        }}
                        aria-label={t.cart.startDate}
                        className="w-full h-12 px-2.5 xl:ps-8 rounded-[14px] bg-[#f7fafc]/95 dark:bg-[#0b1f2e]/90 border border-[#102c40]/12 dark:border-white/12 font-mono text-[11px] font-medium text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:ring-2 focus:ring-[#dbff00]"
                      />
                    </div>

                    <button
                      type="submit"
                      className="sm:col-span-2 kril-btn-primary h-12 px-3 text-xs sm:text-sm whitespace-nowrap cursor-pointer"
                    >
                      {t.hero.quickSearch.submitBtn}
                    </button>
                  </form>

                  {/* Primary & Secondary CTAs */}
                  <div className="flex flex-wrap items-center gap-3">
                    <MagneticWrap>
                      <button
                        type="button"
                        onClick={onBrowseCatalog}
                        className="group kril-btn-primary inline-flex items-center gap-2.5 px-6 py-3.5 min-h-[48px] text-sm cursor-pointer"
                      >
                        <span>{t.hero.browseCta}</span>
                        <ArrowRight
                          className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                          aria-hidden="true"
                        />
                      </button>
                    </MagneticWrap>

                    <button
                      type="button"
                      onClick={onListGear}
                      className="kril-btn inline-flex items-center gap-2 px-5 py-3.5 min-h-[48px] text-sm font-semibold text-[#102c40] dark:text-[#f7fafc] bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-[#102c40]/16 dark:border-white/16 cursor-pointer"
                    >
                      <PlusCircle
                        className="w-4 h-4 text-[#14907f] dark:text-[#dbff00] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{t.hero.listGearCta}</span>
                    </button>
                  </div>
                </div>

                {/* Live Animated Count-up Counters + Category Chips */}
                <div className="space-y-5 pt-4 border-t border-[#102c40]/12 dark:border-white/12">
                  <div className="grid grid-cols-3 gap-3 sm:gap-5">
                    <div>
                      <div dir="ltr" className="inline-block font-mono text-2xl sm:text-3xl font-bold text-[#102c40] dark:text-[#dbff00]">
                        <AnimatedCounter value={itemsCount > 0 ? itemsCount : 10} />
                      </div>
                      <div className="kril-mono-label kril-stat-label text-[#102c40]/70 dark:text-[#f7fafc]/65 mt-1">
                        {t.hero.metrics.verifiedGearSub}
                      </div>
                    </div>
                    <div>
                      <div dir="ltr" className="inline-block font-mono text-2xl sm:text-3xl font-bold text-[#102c40] dark:text-[#dbff00]">
                        <AnimatedCounter value={cities.length} suffix="+" />
                      </div>
                      <div className="kril-mono-label kril-stat-label text-[#102c40]/70 dark:text-[#f7fafc]/65 mt-1">
                        {language === 'darija' ? 'مدن مغربية' : language === 'en' ? 'Moroccan cities' : 'Villes Maroc'}
                      </div>
                    </div>
                    <div>
                      <div dir="ltr" className="inline-block font-mono text-2xl sm:text-3xl font-bold text-[#102c40] dark:text-[#a3f5e6]">
                        <AnimatedCounter value={14500} suffix=" MAD" />
                      </div>
                      <div className="kril-mono-label kril-stat-label text-[#102c40]/70 dark:text-[#f7fafc]/65 mt-1">
                        {language === 'darija'
                          ? 'توفير متوسط'
                          : language === 'en' ? 'Avg. savings' : 'Économie moy.'}
                      </div>
                    </div>
                  </div>

                  {/* Quick Category Chips (6px radius) */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCategoryJump('ALL')}
                      className={`kril-btn !rounded-[6px] px-3 py-1.5 min-h-[34px] text-xs font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedCategory === 'ALL'
                          ? 'bg-[#dbff00] text-[#102c40] border-[#102c40]/20 dark:border-[#dbff00]'
                          : 'bg-white/70 dark:bg-white/8 text-[#102c40] dark:text-[#f7fafc]/85 border-[#102c40]/14 dark:border-white/14 hover:bg-white dark:hover:bg-white/15'
                      }`}
                    >
                      {t.hero.allCategories}
                    </button>
                    {CATEGORIES.map((category) => {
                      const active = selectedCategory === category;
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => handleCategoryJump(category)}
                          className={`kril-btn !rounded-[6px] px-3 py-1.5 min-h-[34px] text-xs font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#dbff00] text-[#102c40] border-[#102c40]/20 dark:border-[#dbff00]'
                              : 'bg-white/70 dark:bg-white/8 text-[#102c40] dark:text-[#f7fafc]/85 border-[#102c40]/14 dark:border-white/14 hover:bg-white dark:hover:bg-white/15'
                          }`}
                        >
                          {CATEGORY_LABELS[category][language]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: 3D Interactive Stage */}
              <div className="lg:col-span-5">
                <Hero3DShowcase
                  language={language}
                  tagline={t.hero.tagline}
                  arabicTagline={t.hero.arabicTagline}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
