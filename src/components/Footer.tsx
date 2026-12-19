import { CATEGORIES } from '../data/mockData';
import { CATEGORY_LABELS, COPY } from '../i18n/translations';
import type { AppView, CategoryId, Language } from '../types';
import { ZelligePattern } from './ZelligePattern';
import { KrilWordmark } from './brand/KrilWordmark';
import { PWAInstallButton } from './PWAInstallButton';

interface FooterProps {
  language: Language;
  cities: string[];
  onNavigateView: (view: AppView, anchorId?: string) => void;
  onSelectCategory: (category: CategoryId) => void;
  onToggleLanguage?: (lang: Language) => void;
}

export function Footer({
  language,
  cities,
  onNavigateView,
  onSelectCategory,
  onToggleLanguage,
}: FooterProps) {
  const t = COPY[language];
  const visibleCities = cities.slice(0, 10);
  const extraCitiesCount = Math.max(0, cities.length - visibleCities.length);

  return (
    <footer className="relative kril-glass rounded-none border-x-0 border-b-0 border-t border-[#102c40]/14 dark:border-white/16 overflow-hidden transition-colors duration-300">
      <ZelligePattern
        opacityClassName="opacity-[0.05]"
        className="text-[#102c40] dark:text-[#a3f5e6]"
      />

      <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 space-y-12">
        {/* Top Link Grid + Brand Column */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8">
          {/* Brand Summary */}
          <div className="lg:col-span-3 space-y-4">
            <div className="inline-flex items-center">
              <KrilWordmark tone="on-light" size="md" className="dark:hidden" />
              <KrilWordmark tone="on-dark" size="md" className="hidden dark:inline-flex" />
            </div>

            <p className="text-sm text-[#102c40]/80 dark:text-[#f7fafc]/78 leading-relaxed max-w-sm">
              {t.footer.tagline}
            </p>

            <div className="space-y-1 text-xs font-mono text-[#102c40]/75 dark:text-[#f7fafc]/75">
              <div>{t.footer.supportEmail}</div>
              <div dir="ltr" className="tabular-nums">
                +212 5 39 00 42 10 · {t.footer.supportHours}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onToggleLanguage && (
                <div className="inline-flex items-center p-1 rounded-[14px] bg-[#102c40]/8 dark:bg-white/10 border border-[#102c40]/12 dark:border-white/14">
                  <button
                    type="button"
                    onClick={() => onToggleLanguage('fr')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-[10px] transition-colors cursor-pointer ${
                      language === 'fr'
                        ? 'bg-[#dbff00] text-[#102c40]'
                        : 'text-[#102c40]/80 dark:text-[#f7fafc]/80'
                    }`}
                  >
                    FR
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLanguage('en')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-[10px] transition-colors cursor-pointer ${
                      language === 'en'
                        ? 'bg-[#dbff00] text-[#102c40]'
                        : 'text-[#102c40]/80 dark:text-[#f7fafc]/80'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLanguage('darija')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-[10px] transition-colors cursor-pointer ${
                      language === 'darija'
                        ? 'bg-[#dbff00] text-[#102c40]'
                        : 'text-[#102c40]/80 dark:text-[#f7fafc]/80'
                    }`}
                  >
                    الدارجة / Darija
                  </button>
                </div>
              )}

              <PWAInstallButton language={language} variant="footer" />
            </div>
          </div>

          {/* Column 1: Navigation */}
          <div className="lg:col-span-2 space-y-3 text-xs">
            <div className="kril-mono-label font-bold text-[#14907f] dark:text-[#dbff00]">
              {t.footer.navigationTitle}
            </div>
            <ul className="space-y-2.5 text-sm text-[#102c40]/85 dark:text-[#f7fafc]/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('marketplace', 'about')}
                  className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                >
                  {t.nav.about}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('marketplace', 'how-it-works')}
                  className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                >
                  {t.nav.howItWorks}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('marketplace', 'catalog')}
                  className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                >
                  {t.nav.catalog}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('marketplace', 'faq')}
                  className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                >
                  {t.nav.faq}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('account')}
                  className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                >
                  {t.nav.account}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('admin')}
                  className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                >
                  {t.nav.admin}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('founder')}
                  className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                >
                  {t.nav.founder}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 2: 5 Categories */}
          <div className="lg:col-span-2 space-y-3 text-xs">
            <div className="kril-mono-label font-bold text-[#14907f] dark:text-[#dbff00]">
              {t.footer.categoriesTitle}
            </div>
            <ul className="space-y-2.5 text-sm text-[#102c40]/85 dark:text-[#f7fafc]/85">
              {CATEGORIES.map((category) => (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(category);
                      onNavigateView('marketplace', 'catalog');
                    }}
                    className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                  >
                    {CATEGORY_LABELS[category][language]}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Legal & Support */}
          <div className="lg:col-span-2 space-y-3 text-xs">
            <div className="kril-mono-label font-bold text-[#14907f] dark:text-[#dbff00]">
              {t.footer.legalTitle}
            </div>
            <ul className="space-y-2.5 text-sm text-[#102c40]/85 dark:text-[#f7fafc]/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('cgu')}
                  className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                >
                  {t.footer.cgu}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('privacy')}
                  className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                >
                  {t.footer.privacy}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('legal')}
                  className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                >
                  {t.footer.legal}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('contact')}
                  className="hover:text-[#14907f] dark:hover:text-[#dbff00] transition-colors text-start cursor-pointer"
                >
                  {t.footer.contact}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Active Moroccan Cities */}
          <div className="lg:col-span-3 space-y-3 text-xs">
            <div className="kril-mono-label font-bold text-[#14907f] dark:text-[#dbff00]">
              {t.footer.citiesTitle}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {visibleCities.map((city) => (
                <span
                  key={city}
                  className="kril-mono-label px-2 py-1 rounded-[6px] bg-[#102c40]/8 dark:bg-white/8 text-[#102c40]/85 dark:text-[#f7fafc]/85"
                >
                  {city}
                </span>
              ))}
              {extraCitiesCount > 0 && (
                <span className="kril-mono-label px-2 py-1 rounded-[6px] bg-[#dbff00] text-[#102c40] font-bold">
                  {t.footer.citiesMore(extraCitiesCount)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width Oversized Editorial Wordmark */}
        <div className="pt-4 border-t border-[#102c40]/12 dark:border-white/12 select-none overflow-hidden">
          {language === 'darija' ? (
            <div
              aria-hidden="true"
              className="font-display kril-footer-wordmark-ar font-bold leading-[1.12] text-center text-[#102c40]/12 dark:text-[#f7fafc]/12"
              style={{ fontSize: 'clamp(4.5rem, 17vw, 14rem)' }}
            >
              كري
            </div>
          ) : (
            <div
              dir="ltr"
              aria-hidden="true"
              className="font-display font-bold tracking-[-0.05em] leading-[0.86] text-center kril-wordmark-outline"
              style={{ fontSize: 'clamp(4.5rem, 19vw, 16rem)' }}
            >
              KriL
            </div>
          )}
        </div>

        {/* Bottom Copyright Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#102c40]/75 dark:text-[#f7fafc]/75">
          <span>{t.footer.copyright}</span>
          {language === 'darija' ? (
            <span className="font-display font-bold text-xs px-3 py-1 rounded-[6px] bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#071520]">
              لي عندك ينفع غيرك
            </span>
          ) : (
            <span className="kril-mono-label font-bold px-3 py-1 rounded-[6px] bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#071520]">
              {t.hero.tagline}
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
