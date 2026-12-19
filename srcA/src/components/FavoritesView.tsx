import { motion } from 'motion/react';
import { ArrowLeft, Heart, MapPin, ShoppingBag } from 'lucide-react';
import {
  CATEGORY_LABELS,
  COPY,
  formatMad,
  getEquipmentTitle,
} from '../i18n/translations';
import type { CartItem, EquipmentItem, Language } from '../types';
import { EquipmentVisual } from './EquipmentVisual';
import { ZelligePattern } from './ZelligePattern';

interface FavoritesViewProps {
  language: Language;
  favoriteItems: EquipmentItem[];
  cart: CartItem[];
  onBackToMarketplace: () => void;
  onSelectItem: (item: EquipmentItem) => void;
  onQuickAdd: (item: EquipmentItem) => void;
  onToggleFavorite: (equipmentId: string) => void;
}

export function FavoritesView({
  language,
  favoriteItems,
  cart,
  onBackToMarketplace,
  onSelectItem,
  onQuickAdd,
  onToggleFavorite,
}: FavoritesViewProps) {
  const t = COPY[language];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#102c40]/12 dark:border-white/12">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onBackToMarketplace}
            className="kril-btn inline-flex items-center gap-1.5 text-xs font-bold text-[#14907f] dark:text-[#dbff00] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t.favoritesView.backBtn}</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#102c40] dark:text-[#f7fafc]">
            {t.favoritesView.title} ({favoriteItems.length})
          </h1>
          <p className="text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75">
            {t.favoritesView.subtitle}
          </p>
        </div>
      </div>

      {favoriteItems.length === 0 ? (
        <div className="relative kril-glass overflow-hidden p-12 text-center max-w-2xl mx-auto my-8 rounded-[24px]">
          <ZelligePattern
            opacityClassName="opacity-[0.05]"
            className="text-[#102c40] dark:text-[#a3f5e6]"
          />
          <div className="relative z-10 space-y-3">
            <h2 className="font-display text-xl font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.favoritesView.emptyTitle}
            </h2>
            <p className="text-sm text-[#102c40]/80 dark:text-[#f7fafc]/80">
              {t.favoritesView.emptyBody}
            </p>
            <button
              type="button"
              onClick={onBackToMarketplace}
              className="kril-btn-primary mt-3 inline-flex items-center px-6 py-3 min-h-[44px] text-sm cursor-pointer"
            >
              {t.favoritesView.browseBtn}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favoriteItems.map((item) => {
            const title = getEquipmentTitle(item);
            const qtyInCart =
              cart.find((c) => c.equipmentId === item.id)?.quantity ?? 0;
            const outOfStock = item.availableUnits <= 0 || Boolean(item.isPaused);
            const maxInCart = qtyInCart >= item.availableUnits && !outOfStock;

            return (
              <article
                key={item.id}
                className="kril-glass rounded-[20px] overflow-hidden flex flex-col kril-shadow-1"
              >
                <div className="relative overflow-hidden border-b border-[#102c40]/10 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="block w-full text-start cursor-pointer"
                  >
                    <EquipmentVisual
                      title={title}
                      category={item.category}
                      categoryLabel={CATEGORY_LABELS[item.category][language]}
                      imageUrl={item.coverThumb ?? item.imageUrls?.[0] ?? item.imageUrl}
                      illustrationKey={item.illustrationKey}
                      aspectClassName="aspect-[4/3]"
                    />
                  </button>

                  <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[#071520]/75 backdrop-blur-md text-[11px] font-bold text-[#f7fafc]">
                      <MapPin className="w-3 h-3 text-[#dbff00]" aria-hidden="true" />
                      <span>{item.city}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(item.id)}
                      aria-label={t.catalog.favoriteRemove}
                      className="pointer-events-auto w-8 h-8 rounded-[8px] bg-[#dbff00] text-[#102c40] inline-flex items-center justify-center cursor-pointer"
                    >
                      <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="kril-mono-label text-[#14907f] dark:text-[#a3f5e6]">
                      {CATEGORY_LABELS[item.category][language]}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="text-start block w-full cursor-pointer"
                    >
                      <h2 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc] line-clamp-2 hover:underline decoration-[#dbff00]">
                        {title}
                      </h2>
                    </button>
                  </div>

                  <div className="pt-3 border-t border-[#102c40]/10 dark:border-white/10 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-lg font-bold text-[#102c40] dark:text-[#f7fafc] tabular-nums">
                          {formatMad(item.dailyPriceMad)}
                        </span>
                        <span className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65 ms-1">
                          {t.catalog.perDay}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-[6px] bg-[#102c40]/8 dark:bg-white/10 text-[#102c40]/80 dark:text-[#f7fafc]/80">
                        {t.catalog.caution} {formatMad(item.cautionMad)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className="kril-btn px-3 py-2 min-h-[40px] text-xs font-bold text-[#102c40] dark:text-[#f7fafc] bg-white/80 dark:bg-white/8 border border-[#102c40]/14 dark:border-white/14 cursor-pointer"
                      >
                        {t.catalog.viewDetails}
                      </button>
                      <button
                        type="button"
                        disabled={outOfStock || maxInCart}
                        onClick={() => onQuickAdd(item)}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold ${
                          outOfStock || maxInCart
                            ? 'rounded-[14px] bg-[#102c40]/10 dark:bg-white/8 text-[#102c40]/45 cursor-not-allowed'
                            : 'kril-btn-primary cursor-pointer'
                        }`}
                      >
                        <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {outOfStock
                            ? t.catalog.outOfStock
                            : qtyInCart > 0
                              ? t.catalog.inCartTag(qtyInCart)
                              : t.catalog.quickAdd}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
