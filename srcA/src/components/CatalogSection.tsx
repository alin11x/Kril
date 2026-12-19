import { useEffect, useState, type MouseEvent } from 'react';
import {
  BadgeCheck,
  Database,
  Heart,
  LocateFixed,
  MapPin,
  PlusCircle,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import {
  haversineDistanceKm,
  resolveCityCoordinates,
  type CityCoordinates,
} from '../data/cityCoordinates';
import { CATEGORIES } from '../data/mockData';
import {
  CATEGORY_LABELS,
  COPY,
  formatMad,
  getEquipmentCondition,
  getEquipmentTitle,
  getPersonName,
} from '../i18n/translations';
import type {
  CartItem,
  CategoryId,
  EquipmentItem,
  Language,
  MoroccanCity,
  Review,
  SortOption,
} from '../types';
import { EquipmentVisual } from './EquipmentVisual';
import { ScrollReveal } from './ScrollReveal';
import { ZelligePattern } from './ZelligePattern';

const PAGE_SIZE = 9;
const MAX_PRICE_OPTIONS = [150, 300, 500, 1000] as const;

interface CatalogSectionProps {
  language: Language;
  items: EquipmentItem[];
  totalCatalogCount: number;
  cities: string[];
  cart: CartItem[];
  favoriteIds: Set<string>;
  reviews: Review[];
  verifiedOwnerIds: Set<string>;
  userGeoCoords: CityCoordinates | null;
  geoLoading: boolean;
  geoError: string | null;
  searchQuery: string;
  selectedCategory: CategoryId | 'ALL';
  selectedCity: MoroccanCity | 'ALL';
  sortOption: SortOption;
  availableOnly?: boolean;
  maxPriceMad?: number | null;
  isFirebaseConfigured: boolean;
  seedingCatalog: boolean;
  onSearchChange: (value: string) => void;
  onCategoryChange: (cat: CategoryId | 'ALL') => void;
  onCityChange: (city: MoroccanCity | 'ALL') => void;
  onSortChange: (sort: SortOption) => void;
  onAvailableOnlyChange?: (value: boolean) => void;
  onMaxPriceChange?: (value: number | null) => void;
  onRequestGeolocation: () => void;
  onResetFilters: () => void;
  onSelectItem: (item: EquipmentItem) => void;
  onQuickAdd: (item: EquipmentItem) => void;
  onToggleFavorite: (equipmentId: string) => void;
  onSeedCatalog: () => void;
  onListGear: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface CatalogCardProps {
  item: EquipmentItem;
  language: Language;
  qtyInCart: number;
  isFavorite: boolean;
  isOwnerVerified: boolean;
  averageRating: number | null;
  reviewCount: number;
  distanceKm: number | null;
  onSelectItem: (item: EquipmentItem) => void;
  onQuickAdd: (item: EquipmentItem) => void;
  onToggleFavorite: (equipmentId: string) => void;
}

function CatalogCard({
  item,
  language,
  qtyInCart,
  isFavorite,
  isOwnerVerified,
  averageRating,
  reviewCount,
  distanceKm,
  onSelectItem,
  onQuickAdd,
  onToggleFavorite,
}: CatalogCardProps) {
  const t = COPY[language];
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const title = getEquipmentTitle(item);
  const condition = getEquipmentCondition(item, language);
  const ownerName = getPersonName(item.ownerName);
  const outOfStock = item.availableUnits <= 0;
  const lowStock = item.availableUnits === 1;
  const maxInCart = qtyInCart >= item.availableUnits && !outOfStock;
  const coverImage = item.coverThumb ?? item.imageUrls?.[0] ?? item.imageUrl;

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 4.5, ry: px * 4.5 });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <article
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className="group h-full kril-glass overflow-hidden flex flex-col kril-shadow-1 hover:kril-shadow-2 hover:border-[#14907f]/45 dark:hover:border-[#dbff00]/45"
    >
      {/* 4:5 Photography Hero Container */}
      <div className="relative overflow-hidden border-b border-[#102c40]/10 dark:border-white/10">
        <button
          type="button"
          onClick={() => onSelectItem(item)}
          className="text-start block w-full focus-visible:outline-none cursor-pointer"
        >
          <EquipmentVisual
            title={title}
            category={item.category}
            categoryLabel={CATEGORY_LABELS[item.category][language]}
            imageUrl={coverImage}
            illustrationKey={item.illustrationKey}
            aspectClassName="aspect-[4/5]"
          />
        </button>

        {/* Top-Start City + Distance & Top-End Stock + Favorite */}
        <div className="pointer-events-none absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#071520]/75 backdrop-blur-md border border-white/15 text-[11px] font-bold text-[#f7fafc]">
              <MapPin className="w-3 h-3 text-[#dbff00]" aria-hidden="true" />
              <span>{item.city}</span>
            </span>
            {distanceKm !== null && (
              <span className="px-2 py-1 rounded-[6px] bg-[#14907f]/85 backdrop-blur-md text-[10px] font-mono font-bold text-white tabular-nums">
                {t.catalog.distanceAway(distanceKm)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#071520]/75 backdrop-blur-md border border-white/15 font-mono text-[11px] font-bold text-[#f7fafc] tabular-nums">
              <span
                aria-hidden="true"
                className={`w-2 h-2 rounded-full ${
                  outOfStock
                    ? 'bg-rose-400'
                    : lowStock
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                }`}
              />
              <span>
                {outOfStock
                  ? t.catalog.outOfStock
                  : t.catalog.unitsAvailable(item.availableUnits)}
              </span>
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(item.id);
              }}
              aria-pressed={isFavorite}
              aria-label={
                isFavorite ? t.catalog.favoriteRemove : t.catalog.favoriteAdd
              }
              className={`pointer-events-auto w-8 h-8 rounded-[8px] backdrop-blur-md border inline-flex items-center justify-center transition-colors cursor-pointer ${
                isFavorite
                  ? 'bg-[#dbff00] border-[#dbff00] text-[#102c40]'
                  : 'bg-[#071520]/75 border-white/15 text-white hover:border-[#dbff00] hover:text-[#dbff00]'
              }`}
            >
              <Heart
                className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Hover Slide-Up Quick Action Overlay */}
        {!outOfStock && (
          <div className="absolute inset-x-3 bottom-3 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]">
            <button
              type="button"
              disabled={maxInCart}
              onClick={() => onQuickAdd(item)}
              className={`w-full py-3 px-4 rounded-[14px] text-xs font-bold shadow-lg cursor-pointer transition-colors ${
                maxInCart
                  ? 'bg-[#071520]/90 text-[#f7fafc]/70 cursor-not-allowed'
                  : 'bg-[#dbff00] hover:bg-[#e6ff47] text-[#102c40]'
              }`}
            >
              {qtyInCart > 0
                ? t.catalog.inCartTag(qtyInCart)
                : t.catalog.quickAdd}
            </button>
          </div>
        )}
      </div>

      {/* Card Metadata Body */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="kril-mono-label text-[#14907f] dark:text-[#a3f5e6] truncate">
              {CATEGORY_LABELS[item.category][language]}
            </span>
            <span className="text-[11px] font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65 truncate">
              {condition}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelectItem(item)}
            className="text-start block w-full cursor-pointer"
          >
            <h3 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc] leading-snug rtl:leading-[1.32] line-clamp-2 min-h-[3.1rem] rtl:min-h-[3.4rem] group-hover:underline decoration-[#dbff00] decoration-2 underline-offset-4">
              {title}
            </h3>
          </button>

          {/* Owner Initials + Verified Badge + Rating Summary */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2 min-w-0">
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-7 h-7 rounded-[6px] bg-[#102c40] text-[#dbff00] dark:bg-white/12 dark:text-[#a3f5e6] font-mono text-[11px] font-bold shrink-0"
              >
                {getInitials(ownerName)}
              </span>
              <span className="text-xs font-medium text-[#102c40]/80 dark:text-[#f7fafc]/80 truncate">
                {ownerName}
              </span>
              {isOwnerVerified && (
                <span
                  title={t.catalog.verifiedBadge}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold shrink-0"
                >
                  <BadgeCheck className="w-3 h-3" aria-hidden="true" />
                  <span>{t.catalog.verifiedBadge}</span>
                </span>
              )}
            </div>

            {averageRating !== null && reviewCount > 0 && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#102c40] dark:text-[#dbff00] shrink-0 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#dbff00] text-[#102c40] dark:text-[#dbff00]" aria-hidden="true" />
                <span>{averageRating.toFixed(1)}</span>
                <span className="text-[#102c40]/55 dark:text-[#f7fafc]/55 font-normal">
                  ({reviewCount})
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Pricing + Caution Chip + Footer Actions */}
        <div className="pt-4 border-t border-[#102c40]/12 dark:border-white/12 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="font-mono text-xl font-bold text-[#102c40] dark:text-[#f7fafc] tabular-nums">
                {formatMad(item.dailyPriceMad)}
              </span>
              <span className="text-xs font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65 ms-1">
                {t.catalog.perDay}
              </span>
            </div>

            <span className="px-2.5 py-1 rounded-[6px] bg-[#102c40]/8 dark:bg-white/10 border border-[#102c40]/10 dark:border-white/12 font-mono text-[11px] font-semibold text-[#102c40]/85 dark:text-[#f7fafc]/85 tabular-nums shrink-0">
              {t.catalog.caution} {formatMad(item.cautionMad)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onSelectItem(item)}
              className="kril-btn px-3 py-2.5 min-h-[42px] text-xs font-bold text-[#102c40] dark:text-[#f7fafc] bg-white/75 dark:bg-white/8 border border-[#102c40]/14 dark:border-white/14 hover:bg-white dark:hover:bg-white/14 whitespace-nowrap cursor-pointer"
            >
              {t.catalog.viewDetails}
            </button>
            <button
              type="button"
              disabled={outOfStock || maxInCart}
              onClick={() => onQuickAdd(item)}
              className={`px-3 py-2.5 min-h-[42px] text-xs font-bold whitespace-nowrap ${
                outOfStock || maxInCart
                  ? 'rounded-[14px] bg-[#102c40]/10 dark:bg-white/8 text-[#102c40]/50 dark:text-[#f7fafc]/40 cursor-not-allowed'
                  : 'kril-btn-primary cursor-pointer'
              }`}
            >
              {outOfStock
                ? t.catalog.outOfStock
                : qtyInCart > 0
                  ? t.catalog.inCartTag(qtyInCart)
                  : t.catalog.quickAdd}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function CatalogSection({
  language,
  items,
  totalCatalogCount,
  cities,
  cart,
  favoriteIds,
  reviews,
  verifiedOwnerIds,
  userGeoCoords,
  geoLoading,
  geoError,
  searchQuery,
  selectedCategory,
  selectedCity,
  sortOption,
  availableOnly = false,
  maxPriceMad = null,
  isFirebaseConfigured,
  seedingCatalog,
  onSearchChange,
  onCategoryChange,
  onCityChange,
  onSortChange,
  onAvailableOnlyChange,
  onMaxPriceChange,
  onRequestGeolocation,
  onResetFilters,
  onSelectItem,
  onQuickAdd,
  onToggleFavorite,
  onSeedCatalog,
  onListGear,
}: CatalogSectionProps) {
  const t = COPY[language];
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (localSearch !== searchQuery) {
        onSearchChange(localSearch);
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [localSearch, searchQuery, onSearchChange]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchQuery, selectedCategory, selectedCity, sortOption, availableOnly, maxPriceMad]);

  const hasActiveFilters =
    localSearch.trim().length > 0 ||
    selectedCategory !== 'ALL' ||
    selectedCity !== 'ALL' ||
    availableOnly ||
    maxPriceMad !== null;

  const isFreshEmptyFirestore =
    isFirebaseConfigured && totalCatalogCount === 0 && !hasActiveFilters;

  const visibleItems = items.slice(0, visibleCount);
  const remainingCount = Math.max(0, items.length - visibleItems.length);

  return (
    <section
      id="catalog"
      className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-36 space-y-8"
    >
      {/* Editorial Section Heading */}
      <ScrollReveal variant="up">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="kril-mono-label text-[#14907f] dark:text-[#dbff00]">
                MAD · {t.catalog.resultsCount(items.length)}
              </span>
              <span className="px-2 py-0.5 rounded-[6px] bg-[#dbff00]/25 text-[#102c40] dark:text-[#dbff00] font-mono text-[11px] font-bold">
                {t.catalog.discountTierBadge}
              </span>
            </div>
            <h2 className="font-display kril-section-heading font-bold tracking-[-0.03em] leading-[1.02] text-[#102c40] dark:text-[#f7fafc] text-[clamp(1.85rem,3.8vw,3.25rem)]">
              {t.catalog.heading}
            </h2>
            <p className="text-base text-[#102c40]/80 dark:text-[#f7fafc]/80 max-w-2xl">
              {t.catalog.subheading}
            </p>
          </div>
        </div>
      </ScrollReveal>

      {/* Sticky Glass Filter Bar */}
      <div className="sticky top-22 z-30 kril-glass p-4 sm:p-5 space-y-3.5 kril-shadow-2">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search
              className="w-4 h-4 text-[#14907f] dark:text-[#dbff00] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              aria-label={t.catalog.searchPlaceholder}
              className="w-full ps-10 pe-9 py-2.5 min-h-[44px] text-sm bg-white/85 dark:bg-[#071520]/85 border border-[#102c40]/14 dark:border-white/14 rounded-[14px] text-[#102c40] dark:text-[#f7fafc] placeholder:text-[#102c40]/55 dark:placeholder:text-[#f7fafc]/50 focus:outline-none focus:ring-2 focus:ring-[#dbff00]"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => {
                  setLocalSearch('');
                  onSearchChange('');
                }}
                aria-label={t.catalog.clearSearch}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1 text-[#102c40]/70 dark:text-[#f7fafc]/70 hover:text-[#102c40] dark:hover:text-[#f7fafc] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedCity}
              onChange={(e) =>
                onCityChange(e.target.value as MoroccanCity | 'ALL')
              }
              aria-label={t.catalog.allCities}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-white/85 dark:bg-[#071520]/85 border border-[#102c40]/14 dark:border-white/14 rounded-[14px] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:ring-2 focus:ring-[#dbff00]"
            >
              <option value="ALL">{t.catalog.allCities}</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortOption}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label={t.catalog.sortLabel}
              className="w-full px-3 py-2.5 min-h-[44px] text-sm bg-white/85 dark:bg-[#071520]/85 border border-[#102c40]/14 dark:border-white/14 rounded-[14px] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:ring-2 focus:ring-[#dbff00]"
            >
              <option value="featured">{t.catalog.sortFeatured}</option>
              <option value="price-asc">{t.catalog.sortPriceAsc}</option>
              <option value="price-desc">{t.catalog.sortPriceDesc}</option>
              <option value="stock-desc">{t.catalog.sortStockDesc}</option>
              <option value="distance-asc">{t.catalog.sortDistanceAsc}</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              disabled={geoLoading}
              onClick={onRequestGeolocation}
              className={`w-full px-3 py-2.5 min-h-[44px] text-xs font-bold rounded-[14px] border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                userGeoCoords && sortOption === 'distance-asc'
                  ? 'bg-[#dbff00] border-[#dbff00] text-[#102c40]'
                  : 'bg-white/85 dark:bg-[#071520]/85 border-[#102c40]/14 dark:border-white/14 text-[#102c40] dark:text-[#f7fafc] hover:border-[#14907f] dark:hover:border-[#dbff00]'
              }`}
            >
              <LocateFixed className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {geoLoading ? t.catalog.nearMeLoading : t.catalog.nearMeBtn}
              </span>
            </button>
          </div>
        </div>

        {geoError && (
          <p className="text-xs text-rose-700 dark:text-rose-300">{geoError}</p>
        )}

        {/* Secondary Filter Strip: Available Now Toggle + Max Budget/day */}
        {(onAvailableOnlyChange || onMaxPriceChange) && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              {onAvailableOnlyChange && (
                <label className="inline-flex items-center gap-2 font-bold text-[#102c40] dark:text-[#f7fafc] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={availableOnly}
                    onChange={(e) => onAvailableOnlyChange(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#14907f] dark:accent-[#dbff00] cursor-pointer"
                  />
                  <span>{t.catalog.availableOnlyLabel}</span>
                </label>
              )}

              {onMaxPriceChange && (
                <div className="inline-flex items-center gap-2">
                  <span className="text-[#102c40]/70 dark:text-[#f7fafc]/70 font-semibold">
                    {t.catalog.maxPriceLabel}:
                  </span>
                  <select
                    value={maxPriceMad === null ? '' : String(maxPriceMad)}
                    onChange={(e) =>
                      onMaxPriceChange(
                        e.target.value ? Number(e.target.value) : null
                      )
                    }
                    aria-label={t.catalog.maxPriceLabel}
                    className="px-2.5 py-1.5 min-h-[34px] text-xs font-mono font-bold bg-white/85 dark:bg-[#071520]/85 border border-[#102c40]/14 dark:border-white/14 rounded-[10px] text-[#102c40] dark:text-[#f7fafc]"
                  >
                    <option value="">{t.catalog.maxPriceAny}</option>
                    {MAX_PRICE_OPTIONS.map((cap) => (
                      <option key={cap} value={cap}>
                        ≤ {formatMad(cap)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {items.length > 0 && (
              <span className="font-mono text-[11px] text-[#102c40]/65 dark:text-[#f7fafc]/65 tabular-nums">
                {t.catalog.showingCount(visibleItems.length, items.length)}
              </span>
            )}
          </div>
        )}

        {/* 6px-Radius Category Filter Chips */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#102c40]/10 dark:border-white/10">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => onCategoryChange('ALL')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-bold rounded-[6px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedCategory === 'ALL'
                  ? 'bg-[#102c40] text-[#f7fafc] dark:bg-[#dbff00] dark:text-[#102c40]'
                  : 'bg-white/75 dark:bg-[#071520]/75 text-[#102c40] dark:text-[#f7fafc]/85 hover:bg-white dark:hover:bg-white/12'
              }`}
            >
              {t.catalog.allCategories}
            </button>
            {CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onCategoryChange(category)}
                  className={`px-3 py-1.5 min-h-[34px] text-xs font-bold rounded-[6px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#dbff00] text-[#102c40]'
                      : 'bg-white/75 dark:bg-[#071520]/75 text-[#102c40] dark:text-[#f7fafc]/85 hover:bg-white dark:hover:bg-white/12'
                  }`}
                >
                  {CATEGORY_LABELS[category][language]}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                onResetFilters();
              }}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#14907f] dark:text-[#dbff00] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.catalog.resetFilters}</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading Skeletons / Fresh Seed / Zellige Empty State / 3-Col Grid */}
      {seedingCatalog ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {[0, 1, 2].map((skeletonIdx) => (
            <div
              key={skeletonIdx}
              className="kril-glass overflow-hidden animate-pulse"
            >
              <div className="aspect-[4/5] bg-[#102c40]/12 dark:bg-white/8" />
              <div className="p-6 space-y-3">
                <div className="h-3 w-24 rounded-[6px] bg-[#102c40]/12 dark:bg-white/10" />
                <div className="h-5 w-4/5 rounded-[6px] bg-[#102c40]/15 dark:bg-white/12" />
                <div className="h-10 w-full rounded-[14px] bg-[#102c40]/12 dark:bg-white/10 mt-4" />
              </div>
            </div>
          ))}
        </div>
      ) : isFreshEmptyFirestore ? (
        <div className="relative kril-glass overflow-hidden p-10 sm:p-14 text-center max-w-2xl mx-auto my-8 space-y-5">
          <ZelligePattern
            opacityClassName="opacity-[0.05]"
            className="text-[#102c40] dark:text-[#a3f5e6]"
          />
          <div className="relative z-10 space-y-4">
            <h3 className="font-display text-xl font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.firebaseBanner.emptyFirestoreTitle}
            </h3>
            <p className="text-sm text-[#102c40]/80 dark:text-[#f7fafc]/80">
              {t.firebaseBanner.emptyFirestoreBody}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                disabled={seedingCatalog}
                onClick={onSeedCatalog}
                className="kril-btn-primary inline-flex items-center gap-2 px-5 py-3 min-h-[44px] text-sm cursor-pointer disabled:opacity-60"
              >
                <Database className="w-4 h-4" aria-hidden="true" />
                <span>{t.firebaseBanner.seedCatalogBtn}</span>
              </button>
              <button
                type="button"
                onClick={onListGear}
                className="kril-btn inline-flex items-center gap-2 px-5 py-3 min-h-[44px] text-sm font-semibold text-[#102c40] dark:text-[#f7fafc] bg-white/80 dark:bg-white/10 border border-[#102c40]/15 dark:border-white/15 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                <span>{t.nav.listGear}</span>
              </button>
            </div>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="relative kril-glass overflow-hidden p-12 text-center max-w-2xl mx-auto my-8">
          <ZelligePattern
            opacityClassName="opacity-[0.05]"
            className="text-[#102c40] dark:text-[#a3f5e6]"
          />
          <div className="relative z-10 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.catalog.emptyTitle}
            </h3>
            <p className="text-sm text-[#102c40]/80 dark:text-[#f7fafc]/80">
              {t.catalog.emptyBody}
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="kril-btn-primary mt-3 inline-flex items-center px-6 py-3 min-h-[44px] text-sm cursor-pointer"
            >
              {t.catalog.resetFilters}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {visibleItems.map((item, idx) => {
              const qtyInCart =
                cart.find((c) => c.equipmentId === item.id)?.quantity ?? 0;
              const itemReviews = reviews.filter(
                (r) => r.equipmentId === item.id
              );
              const avgRating =
                itemReviews.length > 0
                  ? itemReviews.reduce((s, r) => s + r.itemRating, 0) /
                    itemReviews.length
                  : null;
              const isVerified =
                Boolean(item.ownerVerified) ||
                (item.ownerId ? verifiedOwnerIds.has(item.ownerId) : false);
              const cityCoords = userGeoCoords
                ? resolveCityCoordinates(item.city)
                : null;
              const distanceKm =
                userGeoCoords && cityCoords
                  ? haversineDistanceKm(userGeoCoords, cityCoords)
                  : null;

              return (
                <ScrollReveal
                  key={item.id}
                  variant="scale"
                  delayMs={Math.min((idx % 3) * 55, 165)}
                  className="h-full"
                >
                  <CatalogCard
                    item={item}
                    language={language}
                    qtyInCart={qtyInCart}
                    isFavorite={favoriteIds.has(item.id)}
                    isOwnerVerified={isVerified}
                    averageRating={avgRating}
                    reviewCount={itemReviews.length}
                    distanceKm={distanceKm}
                    onSelectItem={onSelectItem}
                    onQuickAdd={onQuickAdd}
                    onToggleFavorite={onToggleFavorite}
                  />
                </ScrollReveal>
              );
            })}
          </div>

          {remainingCount > 0 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="kril-btn-primary px-6 py-3 min-h-[44px] text-sm cursor-pointer"
              >
                {t.catalog.loadMoreBtn(remainingCount)}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
