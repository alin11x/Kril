import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Flag,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  COPY,
  formatMad,
  getEquipmentCondition,
  getEquipmentDescription,
  getEquipmentSpecs,
  getEquipmentTitle,
  getPersonName,
} from '../i18n/translations';
import {
  computeEndDate,
  getTodayDateString,
  isDateRangeAvailable,
  MAX_RENTAL_DAYS,
} from '../lib/availability';
import { buildWhatsAppContactUrl } from '../lib/dates';
import { calculateBookingPricing, clampRentalDays } from '../lib/pricing';
import type {
  Booking,
  EquipmentItem,
  Language,
  Review,
  UserProfile,
} from '../types';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { PhotoGalleryLightbox } from './PhotoGalleryLightbox';

interface ItemDetailModalProps {
  item: EquipmentItem | null;
  allEquipment: EquipmentItem[];
  bookings: Booking[];
  reviews: Review[];
  verifiedOwnerIds: Set<string>;
  userProfile: UserProfile | null;
  isFavorite: boolean;
  language: Language;
  quantityInCart: number;
  startDate: string;
  rentalDays: number;
  onStartDateChange: (date: string) => void;
  onRentalDaysChange: (days: number) => void;
  onSelectItem: (item: EquipmentItem) => void;
  onToggleFavorite: (equipmentId: string) => void;
  onShareItem?: (item: EquipmentItem) => void;
  onReportItem?: (item: EquipmentItem) => void;
  onClose: () => void;
  onAddToRequest: (item: EquipmentItem, quantity: number) => void;
  onOpenCart: () => void;
}

export function ItemDetailModal({
  item,
  allEquipment,
  bookings,
  reviews,
  verifiedOwnerIds,
  userProfile,
  isFavorite,
  language,
  quantityInCart,
  startDate,
  rentalDays,
  onStartDateChange,
  onRentalDaysChange,
  onSelectItem,
  onToggleFavorite,
  onShareItem,
  onReportItem,
  onClose,
  onAddToRequest,
  onOpenCart,
}: ItemDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [previewDays, setPreviewDays] = useState(rentalDays);
  const [justAdded, setJustAdded] = useState(false);

  const safeStartDate =
    startDate && startDate >= getTodayDateString()
      ? startDate
      : getTodayDateString();

  useEffect(() => {
    setQuantity(1);
    setJustAdded(false);
  }, [item?.id]);

  useEffect(() => {
    setPreviewDays(rentalDays);
  }, [rentalDays, item?.id]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  const relatedItems = useMemo(() => {
    if (!item) return [];
    return allEquipment
      .filter((eq) => eq.category === item.category && eq.id !== item.id)
      .slice(0, 3);
  }, [allEquipment, item]);

  const itemReviews = useMemo(() => {
    if (!item) return [];
    return reviews.filter((r) => r.equipmentId === item.id);
  }, [reviews, item]);

  const ownerAverageRating = useMemo(() => {
    if (!item?.ownerId) return null;
    const ownerRevs = reviews.filter((r) => r.ownerId === item.ownerId);
    if (ownerRevs.length === 0) return null;
    return (
      ownerRevs.reduce((sum, r) => sum + r.ownerRating, 0) / ownerRevs.length
    );
  }, [reviews, item?.ownerId]);

  const itemAverageRating = useMemo(() => {
    if (itemReviews.length === 0) return null;
    return (
      itemReviews.reduce((sum, r) => sum + r.itemRating, 0) /
      itemReviews.length
    );
  }, [itemReviews]);

  const confirmedBookingForUser = useMemo(() => {
    if (!item || !userProfile) return null;
    return (
      bookings.find(
        (b) =>
          (b.customerUid === userProfile.uid || b.userId === userProfile.uid) &&
          (b.status === 'Confirmée' ||
            b.status === 'Remise' ||
            b.status === 'En cours (remise faite)' ||
            b.status === 'Terminée') &&
          Boolean(b.ownerPhone) &&
          b.items.some((l) => l.equipmentId === item.id)
      ) ?? null
    );
  }, [bookings, item, userProfile]);

  const t = COPY[language];

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="item-detail-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071520]/65 dark:bg-[#071520]/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-item-title"
          onClick={onClose}
        >
          <motion.div
            key={item.id}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white/95 dark:bg-[#0b1f2e]/95 backdrop-blur-xl border border-[#102c40]/15 dark:border-white/16 rounded-[24px] w-full max-w-4xl max-h-[92vh] overflow-y-auto kril-shadow-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#102c40]/10 dark:border-white/12 sticky top-0 bg-white/95 dark:bg-[#0b1f2e]/95 backdrop-blur-xl z-10">
              <div className="flex items-center gap-2">
                <span className="kril-mono-label px-2 py-0.5 rounded-[6px] bg-[#102c40]/8 dark:bg-white/10 text-[#14907f] dark:text-[#dbff00] font-bold">
                  {CATEGORY_LABELS[item.category][language]}
                </span>
                <span aria-hidden="true" className="text-[#102c40]/35 dark:text-white/35">
                  ·
                </span>
                <span className="kril-mono-label font-bold text-[#102c40] dark:text-[#f7fafc]">
                  {item.city}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {onShareItem && (
                  <button
                    type="button"
                    onClick={() => onShareItem(item)}
                    aria-label={t.modal.shareBtn}
                    title={t.modal.shareBtn}
                    className="kril-btn inline-flex items-center gap-1.5 px-3 h-9 rounded-[14px] border border-[#102c40]/15 dark:border-white/15 text-xs font-bold text-[#102c40]/80 dark:text-[#f7fafc]/80 hover:border-[#14907f] dark:hover:border-[#dbff00] cursor-pointer transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{t.modal.shareBtn}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleFavorite(item.id)}
                  aria-pressed={isFavorite}
                  aria-label={
                    isFavorite ? t.catalog.favoriteRemove : t.catalog.favoriteAdd
                  }
                  className={`kril-btn inline-flex items-center justify-center w-9 h-9 rounded-[14px] border cursor-pointer transition-colors ${
                    isFavorite
                      ? 'bg-[#dbff00] border-[#dbff00] text-[#102c40]'
                      : 'border-[#102c40]/15 dark:border-white/15 text-[#102c40]/75 dark:text-[#f7fafc]/75 hover:border-[#dbff00]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.modal.close}
                  className="kril-btn inline-flex items-center justify-center w-9 h-9 rounded-[14px] text-[#102c40]/75 dark:text-[#f7fafc]/75 hover:text-[#102c40] dark:hover:text-[#dbff00] hover:bg-[#102c40]/8 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {(() => {
              const title = getEquipmentTitle(item);
              const description = getEquipmentDescription(item, language);
              const condition = getEquipmentCondition(item, language);
              const specs = getEquipmentSpecs(item, language);
              const ownerName = getPersonName(item.ownerName);
              const isOwnerVerified =
                Boolean(item.ownerVerified) ||
                (item.ownerId ? verifiedOwnerIds.has(item.ownerId) : false);

              const remainingAddable = Math.max(
                0,
                item.availableUnits - quantityInCart
              );
              const isOutOfStock = item.availableUnits <= 0;
              const rangeAvailable = isDateRangeAvailable(
                item,
                Math.max(1, Math.min(quantity, remainingAddable || 1)),
                safeStartDate,
                previewDays,
                bookings
              );
              const cannotAddMore = remainingAddable <= 0 || !rangeAvailable;

              const whatsappUrl = confirmedBookingForUser?.ownerPhone
                ? buildWhatsAppContactUrl({
                    phone: confirmedBookingForUser.ownerPhone,
                    language,
                    itemTitle: title,
                    startDate: confirmedBookingForUser.startDate,
                    endDate:
                      confirmedBookingForUser.endDate ||
                      computeEndDate(
                        confirmedBookingForUser.startDate,
                        confirmedBookingForUser.rentalDays
                      ),
                    bookingId: confirmedBookingForUser.id,
                  })
                : null;

              const handleDaysUpdate = (nextDays: number) => {
                const clamped = clampRentalDays(nextDays);
                setPreviewDays(clamped);
                onRentalDaysChange(clamped);
              };

              const previewPricing = calculateBookingPricing(
                [
                  {
                    dailyPriceMad: item.dailyPriceMad,
                    cautionMad: item.cautionMad,
                    quantity: Math.max(1, quantity),
                  },
                ],
                previewDays
              );

              const handleAdd = () => {
                if (cannotAddMore) return;
                const safeQty = Math.min(quantity, remainingAddable);
                onStartDateChange(safeStartDate);
                onRentalDaysChange(previewDays);
                onAddToRequest(item, safeQty);
                setQuantity(1);
                setJustAdded(true);
                setTimeout(() => setJustAdded(false), 1800);
              };

              return (
                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    {/* Left Column: Multi-Photo Swipeable Gallery & Owner Trust + WhatsApp */}
                    <div className="md:col-span-5 space-y-4">
                      <PhotoGalleryLightbox
                        equipmentId={item.id}
                        title={title}
                        category={item.category}
                        categoryLabel={CATEGORY_LABELS[item.category][language]}
                        imageUrl={item.imageUrl}
                        imageUrls={item.imageUrls}
                        illustrationKey={item.illustrationKey}
                        language={language}
                      />

                      <div className="p-4 rounded-[18px] bg-[#f7fafc] dark:bg-[#071520]/85 border border-[#102c40]/12 dark:border-white/12 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#102c40]/65 dark:text-[#f7fafc]/65 flex items-center gap-1.5">
                            <UserCheck
                              className="w-4 h-4 text-[#14907f] dark:text-[#dbff00]"
                              aria-hidden="true"
                            />
                            {t.modal.owner}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#102c40] dark:text-[#f7fafc]">
                            <span>{ownerName}</span>
                            {isOwnerVerified && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[5px] bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-[10px]">
                                <BadgeCheck className="w-3 h-3" aria-hidden="true" />
                                {t.catalog.verifiedBadge}
                              </span>
                            )}
                          </span>
                        </div>

                        {ownerAverageRating !== null && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#102c40]/65 dark:text-[#f7fafc]/65">
                              {t.modal.ownerRatingLabel}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono font-bold text-[#102c40] dark:text-[#dbff00]">
                              <Star className="w-3.5 h-3.5 fill-[#dbff00]" aria-hidden="true" />
                              {ownerAverageRating.toFixed(1)} / 5
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#102c40]/65 dark:text-[#f7fafc]/65 flex items-center gap-1.5">
                            <MapPin
                              className="w-4 h-4 text-[#14907f] dark:text-[#dbff00]"
                              aria-hidden="true"
                            />
                            {t.modal.city}
                          </span>
                          <span className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                            {item.city}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#102c40]/65 dark:text-[#f7fafc]/65 flex items-center gap-1.5">
                            <ShieldCheck
                              className="w-4 h-4 text-[#14907f] dark:text-[#dbff00]"
                              aria-hidden="true"
                            />
                            {t.modal.condition}
                          </span>
                          <span className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                            {condition}
                          </span>
                        </div>

                        {/* WhatsApp Privacy-Preserving Contact Gate */}
                        <div className="pt-2.5 border-t border-[#102c40]/10 dark:border-white/10">
                          {whatsappUrl ? (
                            <div className="space-y-1.5">
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-[12px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors"
                              >
                                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                                <span>{t.modal.whatsappContactBtn}</span>
                              </a>
                              <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                                {t.modal.whatsappUnlockedHint}
                              </p>
                            </div>
                          ) : (
                            <div className="flex items-start gap-2 text-[11px] text-[#102c40]/65 dark:text-[#f7fafc]/65">
                              <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{t.modal.whatsappLockedHint}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {onReportItem && (
                        <button
                          type="button"
                          onClick={() => onReportItem(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102c40]/65 dark:text-[#f7fafc]/65 hover:text-rose-700 dark:hover:text-rose-300 cursor-pointer px-1"
                        >
                          <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.modal.reportBtn}</span>
                        </button>
                      )}
                    </div>

                    {/* Right Column: Pricing, Availability Calendar, Specs & Purchase Module */}
                    <div className="md:col-span-7 flex flex-col justify-between gap-5">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h2
                            id="modal-item-title"
                            className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#102c40] dark:text-[#f7fafc] leading-tight"
                          >
                            {title}
                          </h2>
                          {itemAverageRating !== null && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#dbff00]/25 text-[#102c40] dark:text-[#dbff00] font-mono text-xs font-bold">
                              <Star className="w-3.5 h-3.5 fill-[#dbff00]" aria-hidden="true" />
                              {itemAverageRating.toFixed(1)} ·{' '}
                              {t.catalog.reviewsCount(itemReviews.length)}
                            </span>
                          )}
                        </div>

                        <p className="text-sm text-[#102c40]/80 dark:text-[#f7fafc]/80 leading-relaxed">
                          {description}
                        </p>

                        {/* Pricing & Stock Grid */}
                        <div className="grid grid-cols-3 gap-3 pt-1">
                          <div className="p-3.5 rounded-[14px] bg-[#102c40] dark:bg-[#071520] border border-[#102c40] dark:border-[#dbff00]/35 text-[#f7fafc]">
                            <div className="text-[11px] font-medium text-[#f7fafc]/70">
                              {t.modal.dailyRate}
                            </div>
                            <div className="font-mono text-lg font-bold text-[#dbff00] tabular-nums mt-0.5">
                              {formatMad(item.dailyPriceMad)}
                            </div>
                          </div>
                          <div className="p-3.5 rounded-[14px] bg-[#f7fafc] dark:bg-[#071520]/85 border border-[#102c40]/12 dark:border-white/12">
                            <div className="text-[11px] font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65">
                              {t.modal.caution}
                            </div>
                            <div className="font-mono text-base font-bold text-[#102c40] dark:text-[#f7fafc] tabular-nums mt-1">
                              {formatMad(item.cautionMad)}
                            </div>
                          </div>
                          <div className="p-3.5 rounded-[14px] bg-[#f7fafc] dark:bg-[#071520]/85 border border-[#102c40]/12 dark:border-white/12">
                            <div className="text-[11px] font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65">
                              {t.modal.availability}
                            </div>
                            <div
                              className={`font-mono text-lg font-bold tabular-nums mt-0.5 ${
                                isOutOfStock
                                  ? 'text-rose-700 dark:text-rose-300'
                                  : item.availableUnits === 1
                                    ? 'text-amber-700 dark:text-amber-300'
                                    : 'text-[#14907f] dark:text-[#dbff00]'
                              }`}
                            >
                              {item.availableUnits}
                            </div>
                          </div>
                        </div>

                        {/* Custom Availability Calendar + Live MAD Total */}
                        <AvailabilityCalendar
                          item={item}
                          bookings={bookings}
                          language={language}
                          startDate={safeStartDate}
                          rentalDays={previewDays}
                          requestedQuantity={Math.max(1, quantity)}
                          onSelectRange={(nextStart, nextDays) => {
                            onStartDateChange(nextStart);
                            handleDaysUpdate(nextDays);
                          }}
                        />

                        {/* Quick Duration Slider (1–90 days) + Tiered Discount Pill */}
                        <div className="p-4 rounded-[14px] bg-[#f7fafc] dark:bg-[#071520]/85 border border-[#102c40]/12 dark:border-white/12 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc] whitespace-nowrap">
                              {t.modal.estimatorTitle}: {t.modal.estimatorDays(previewDays)}
                            </span>
                            {previewPricing.discountPercent > 0 && (
                              <span className="px-2 py-0.5 rounded-[6px] bg-[#dbff00] text-[#102c40] font-mono text-[11px] font-bold">
                                {t.modal.durationDiscountBadge(previewPricing.discountPercent)}
                              </span>
                            )}
                          </div>
                          <input
                            type="range"
                            min={1}
                            max={MAX_RENTAL_DAYS}
                            value={previewDays}
                            onChange={(e) =>
                              handleDaysUpdate(Number(e.target.value))
                            }
                            aria-label={t.modal.estimatorTitle}
                            className="w-full accent-[#14907f] dark:accent-[#dbff00] cursor-pointer"
                          />
                          {previewPricing.discountPercent > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#14907f] dark:text-[#dbff00]">
                              <span className="line-through text-[#102c40]/55 dark:text-[#f7fafc]/55">
                                {t.modal.rawSubtotalLabel}: {formatMad(previewPricing.rawSubtotalMad)}
                              </span>
                              <span>
                                {t.modal.discountSavedLabel(previewPricing.discountPercent)}: -
                                {formatMad(previewPricing.discountMad)} →{' '}
                                {formatMad(previewPricing.netSubtotalMad)}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Specs List */}
                        <div className="pt-1">
                          <h3 className="kril-mono-label font-bold text-[#102c40]/75 dark:text-[#f7fafc]/75 mb-2">
                            {t.modal.specsTitle}
                          </h3>
                          <ul className="space-y-1.5">
                            {specs.map((spec) => (
                              <li
                                key={spec}
                                className="text-xs text-[#102c40]/80 dark:text-[#f7fafc]/80 flex items-start gap-2"
                              >
                                <span
                                  aria-hidden="true"
                                  className="text-[#14907f] dark:text-[#dbff00] font-bold"
                                >
                                  —
                                </span>
                                <span>{spec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Action Bar */}
                      <div className="pt-4 border-t border-[#102c40]/10 dark:border-white/10 space-y-3">
                        {isOutOfStock && (
                          <p className="text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 rounded-[14px] px-3.5 py-2.5">
                            {t.modal.outOfStockNotice}
                          </p>
                        )}

                        {quantityInCart > 0 && (
                          <div className="flex items-center justify-between gap-3 bg-[#dbff00]/25 dark:bg-[#dbff00]/15 border border-[#102c40]/15 dark:border-[#dbff00]/35 rounded-[14px] px-3.5 py-2">
                            <span className="text-xs font-bold text-[#102c40] dark:text-[#dbff00]">
                              {t.modal.alreadyInCart(quantityInCart)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenCart();
                              }}
                              className="kril-btn inline-flex items-center gap-1.5 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <ShoppingBag
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>{t.modal.viewCartCta}</span>
                            </button>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3">
                          {!isOutOfStock && remainingAddable > 0 && (
                            <div className="flex items-center border border-[#102c40]/15 dark:border-white/15 rounded-[14px] bg-[#f7fafc] dark:bg-[#071520]">
                              <button
                                type="button"
                                onClick={() =>
                                  setQuantity((q) => Math.max(1, q - 1))
                                }
                                aria-label={t.modal.decreaseQty}
                                className="w-10 h-11 text-sm font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/8 dark:hover:bg-white/10 rounded-s-[14px] cursor-pointer"
                              >
                                −
                              </button>
                              <span className="w-10 text-center font-mono text-sm font-bold tabular-nums text-[#102c40] dark:text-[#f7fafc]">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setQuantity((q) =>
                                    Math.min(remainingAddable, q + 1)
                                  )
                                }
                                aria-label={t.modal.increaseQty}
                                className="w-10 h-11 text-sm font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/8 dark:hover:bg-white/10 rounded-e-[14px] cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          )}

                          <motion.button
                            type="button"
                            whileTap={cannotAddMore ? undefined : { scale: 0.98 }}
                            disabled={cannotAddMore}
                            onClick={handleAdd}
                            className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] text-sm font-bold whitespace-nowrap shrink-0 ${
                              cannotAddMore
                                ? 'rounded-[14px] bg-[#102c40]/8 dark:bg-white/8 text-[#102c40]/45 dark:text-[#f7fafc]/40 cursor-not-allowed'
                                : justAdded
                                  ? 'kril-btn bg-[#102c40] text-[#dbff00] dark:bg-[#f7fafc] dark:text-[#102c40] cursor-pointer'
                                  : 'kril-btn-primary cursor-pointer'
                            }`}
                          >
                            {justAdded ? (
                              <>
                                <Check className="w-4 h-4" aria-hidden="true" />
                                <span>{t.modal.addedFeedback}</span>
                              </>
                            ) : isOutOfStock || cannotAddMore ? (
                              <span>{t.modal.unavailableBtn}</span>
                            ) : (
                              <span>{t.modal.addToRequest}</span>
                            )}
                          </motion.button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Verified Renter Reviews Section */}
                  {itemReviews.length > 0 && (
                    <div className="pt-5 border-t border-[#102c40]/10 dark:border-white/10 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="kril-mono-label font-bold text-[#102c40]/75 dark:text-[#f7fafc]/75">
                          {t.modal.reviewsTitle} ({itemReviews.length})
                        </h3>
                        {itemAverageRating !== null && (
                          <span className="font-mono text-xs font-bold text-[#14907f] dark:text-[#dbff00]">
                            ★ {itemAverageRating.toFixed(1)} / 5
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {itemReviews.map((rev) => (
                          <div
                            key={rev.id}
                            className="p-3.5 rounded-[16px] bg-[#f7fafc] dark:bg-[#071520]/85 border border-[#102c40]/12 dark:border-white/12 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                                {getPersonName(rev.authorName)}
                              </span>
                              <span className="font-mono font-bold text-[#14907f] dark:text-[#dbff00]">
                                {t.modal.itemRatingLabel} {rev.itemRating}★ ·{' '}
                                {t.modal.ownerRatingLabel} {rev.ownerRating}★
                              </span>
                            </div>
                            <p className="text-xs text-[#102c40]/80 dark:text-[#f7fafc]/80">
                              « {rev.comment} »
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Related Equipment in Same Category */}
                  {relatedItems.length > 0 && (
                    <div className="pt-5 border-t border-[#102c40]/10 dark:border-white/10 space-y-3">
                      <h3 className="kril-mono-label font-bold text-[#102c40]/65 dark:text-[#f7fafc]/65">
                        {t.modal.relatedTitle}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {relatedItems.map((rel) => (
                          <button
                            key={rel.id}
                            type="button"
                            onClick={() => onSelectItem(rel)}
                            className="text-start p-3.5 rounded-[16px] bg-[#f7fafc] dark:bg-[#071520]/85 border border-[#102c40]/12 dark:border-white/12 hover:border-[#14907f] dark:hover:border-[#dbff00]/60 transition-colors flex flex-col justify-between gap-2 cursor-pointer"
                          >
                            <div className="space-y-1">
                              <div className="kril-mono-label text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60">
                                {rel.city}
                              </div>
                              <div className="font-display text-xs font-bold text-[#102c40] dark:text-[#f7fafc] line-clamp-2">
                                {getEquipmentTitle(rel)}
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="font-mono text-xs font-bold text-[#14907f] dark:text-[#dbff00] tabular-nums">
                                {formatMad(rel.dailyPriceMad)} {t.catalog.perDay}
                              </span>
                              <ArrowRight
                                className="w-3.5 h-3.5 text-[#102c40]/50 dark:text-[#dbff00] shrink-0 rtl:rotate-180"
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
