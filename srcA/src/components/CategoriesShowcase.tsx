import { ArrowRight } from 'lucide-react';
import { CATEGORIES } from '../data/mockData';
import { CATEGORY_LABELS, COPY } from '../i18n/translations';
import type { CategoryId, EquipmentItem, Language } from '../types';
import { ScrollReveal } from './ScrollReveal';

interface CategoriesShowcaseProps {
  language: Language;
  equipment: EquipmentItem[];
  selectedCategory: CategoryId | 'ALL';
  onSelectCategory: (category: CategoryId) => void;
}

const CATEGORY_PHOTO_MAP: Record<CategoryId, string> = {
  'Photography equipment': '/src/assets/images/item_cinema_camera_1797086768234.webp',
  'DIY and construction tools': '/src/assets/images/item_cordless_drill_1797086771045.webp',
  Electronics: '/src/assets/images/item_power_station_1797086768886.webp',
  'Camping equipment': '/src/assets/images/item_camping_tent_1797086770336.webp',
  'Event equipment': '/src/assets/images/item_event_sound_1797086772396.webp',
};

const BENTO_SPAN_CLASS: Record<number, string> = {
  0: 'lg:col-span-5 lg:row-span-2 min-h-[300px] lg:min-h-[440px]',
  1: 'lg:col-span-4 lg:row-span-1 min-h-[210px]',
  2: 'lg:col-span-3 lg:row-span-1 min-h-[210px]',
  3: 'lg:col-span-3 lg:row-span-1 min-h-[210px]',
  4: 'lg:col-span-4 lg:row-span-1 min-h-[210px]',
};

export function CategoriesShowcase({
  language,
  equipment,
  selectedCategory,
  onSelectCategory,
}: CategoriesShowcaseProps) {
  const t = COPY[language];

  return (
    <section className="relative py-24 lg:py-36">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <ScrollReveal variant="up">
          <div className="max-w-2xl space-y-3">
            <div className="kril-mono-label kril-stat-label text-[#14907f] dark:text-[#dbff00]">
              {language === 'darija' ? '05 أصناف' : language === 'en' ? '05 CATEGORIES' : '05 UNIVERS'}
            </div>
            <h2 className="font-display kril-section-heading font-bold tracking-[-0.03em] leading-[1.02] text-[#102c40] dark:text-[#f7fafc] text-[clamp(1.85rem,3.8vw,3.25rem)]">
              {t.categoriesShowcase.heading}
            </h2>
            <p className="text-base text-[#102c40]/80 dark:text-[#f7fafc]/80">
              {t.categoriesShowcase.subheading}
            </p>
          </div>
        </ScrollReveal>

        {/* Asymmetric 12-Col Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 lg:auto-rows-[210px]">
          {CATEGORIES.map((category, idx) => {
            const matching = equipment.filter((item) => item.category === category);
            const units = matching.reduce(
              (sum, item) => sum + item.availableUnits,
              0
            );
            const isSelected = selectedCategory === category;
            const photoUrl = CATEGORY_PHOTO_MAP[category];
            const spanClass = BENTO_SPAN_CLASS[idx] ?? 'lg:col-span-4 min-h-[210px]';

            return (
              <ScrollReveal
                key={category}
                variant="scale"
                delayMs={idx * 45}
                className={spanClass}
              >
                <button
                  type="button"
                  onClick={() => onSelectCategory(category)}
                  className={`group relative w-full h-full rounded-[24px] overflow-hidden text-start border transition-all duration-300 cursor-pointer kril-shadow-1 hover:kril-shadow-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dbff00] ${
                    isSelected
                      ? 'border-[#dbff00] ring-2 ring-[#dbff00]/60'
                      : 'border-white/20 hover:border-[#dbff00]/65'
                  }`}
                >
                  {/* Full-bleed category photography */}
                  <img
                    src={photoUrl}
                    alt={CATEGORY_LABELS[category][language]}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
                  />

                  {/* Navy-Teal Editorial Scrim */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#071520]/95 via-[#071520]/50 to-[#071520]/15 transition-opacity duration-300 group-hover:opacity-90"
                  />

                  {/* Tile Content */}
                  <div className="relative z-10 h-full p-6 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span className="kril-mono-label px-2.5 py-1 rounded-[6px] bg-[#071520]/70 backdrop-blur-md border border-white/15 text-[#a3f5e6]">
                        {t.categoriesShowcase.itemsCount(matching.length)}
                      </span>
                      <span className="kril-mono-label text-[#f7fafc]/75">
                        {t.categoriesShowcase.unitsCount(units)}
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-4">
                      <h3
                        className={`font-display font-bold text-[#f7fafc] leading-tight ${
                          idx === 0 ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
                        }`}
                      >
                        {CATEGORY_LABELS[category][language]}
                      </h3>

                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-[14px] bg-[#dbff00] text-[#102c40] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
                        <ArrowRight
                          className="w-4 h-4 rtl:rotate-180"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>
                </button>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
