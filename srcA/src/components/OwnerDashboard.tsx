import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Camera,
  Check,
  Clock,
  Edit3,
  FileText,
  MessageCircle,
  MessageSquare,
  Minus,
  Package,
  Pause,
  Play,
  Plus,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CAUTION_STATUS_LABELS,
  COPY,
  PAYMENT_STATUS_LABELS,
  STATUS_LABELS,
  formatMad,
  getEquipmentTitle,
  getPersonName,
} from '../i18n/translations';
import { computeEndDate } from '../lib/availability';
import {
  canOpenBookingDispute,
  isWhatsAppUnlockedForStatus,
} from '../lib/bookingLifecycle';
import { buildWhatsAppContactUrl } from '../lib/dates';
import { MAX_LISTING_PHOTOS, photoStore } from '../lib/photoStore';
import type {
  Booking,
  BookingStatus,
  CautionStatus,
  DisputeRecord,
  EquipmentItem,
  Language,
  UserProfile,
} from '../types';
import { EquipmentVisual } from './EquipmentVisual';
import { MultiPhotoUploader } from './MultiPhotoUploader';

interface OwnerDashboardProps {
  language: Language;
  userProfile: UserProfile | null;
  myEquipment: EquipmentItem[];
  ownerBookings: Booking[];
  disputes: DisputeRecord[];
  onBackToMarketplace: () => void;
  onOpenAuth: () => void;
  onOpenListGear: () => void;
  onEditListing?: (item: EquipmentItem) => void;
  onTogglePause?: (equipmentId: string, paused: boolean) => Promise<void> | void;
  onOpenContract?: (booking: Booking) => void;
  onUpdateBookingStatus: (bookingId: string, status: BookingStatus) => Promise<void> | void;
  onUpdateCautionStatus: (
    bookingId: string,
    cautionStatus: CautionStatus
  ) => Promise<void> | void;
  onOpenChat: (booking: Booking) => void;
  onOpenDispute: (booking: Booking) => void;
  onUpdateEquipmentPhotos: (
    equipmentId: string,
    imageUrls: string[]
  ) => Promise<void>;
  onAdjustStock: (equipmentId: string, delta: number) => void;
}

const OWNER_CAUTION_OPTIONS: CautionStatus[] = [
  'en_attente',
  'recue',
  'restituee',
  'retenue_partielle',
];

export function OwnerDashboard({
  language,
  userProfile,
  myEquipment,
  ownerBookings,
  disputes,
  onBackToMarketplace,
  onOpenAuth,
  onOpenListGear,
  onEditListing,
  onTogglePause,
  onOpenContract,
  onUpdateBookingStatus,
  onUpdateCautionStatus,
  onOpenChat,
  onOpenDispute,
  onUpdateEquipmentPhotos,
  onAdjustStock,
}: OwnerDashboardProps) {
  const t = COPY[language];
  const [editingPhotosId, setEditingPhotosId] = useState<string | null>(null);
  const [draftPhotos, setDraftPhotos] = useState<string[]>([]);
  const [savingPhotos, setSavingPhotos] = useState(false);
  const [expandedTimelineId, setExpandedTimelineId] = useState<string | null>(null);

  const totalEarningsMad = useMemo(
    () =>
      ownerBookings
        .filter(
          (b) =>
            b.status === 'Confirmée' ||
            b.status === 'En cours (remise faite)' ||
            b.status === 'Remise' ||
            b.status === 'À vérifier' ||
            b.status === 'Terminée'
        )
        .reduce((sum, b) => sum + b.rentalSubtotalMad, 0),
    [ownerBookings]
  );

  if (!userProfile) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="kril-glass rounded-[24px] p-8 sm:p-10 text-center space-y-4 kril-shadow-2">
          <h1 className="font-display text-2xl font-bold text-[#102c40] dark:text-[#f7fafc]">
            {t.account.notSignedInTitle}
          </h1>
          <p className="text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75 max-w-md mx-auto">
            {t.account.notSignedInBody}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenAuth}
              className="kril-btn-primary px-5 py-2.5 min-h-[44px] text-sm cursor-pointer"
            >
              {t.account.signInBtn}
            </button>
            <button
              type="button"
              onClick={onBackToMarketplace}
              className="kril-btn px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[#102c40] dark:text-[#f7fafc] bg-white/80 dark:bg-[#071520] border border-[#102c40]/15 dark:border-white/15 rounded-[14px] cursor-pointer"
            >
              {t.ownerDashboard.backToStorefront}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const startPhotoEdit = (item: EquipmentItem) => {
    const existing =
      item.imageUrls && item.imageUrls.length > 0
        ? item.imageUrls
        : item.imageUrl
          ? [item.imageUrl]
          : [];
    setDraftPhotos(existing.slice(0, MAX_LISTING_PHOTOS));
    setEditingPhotosId(item.id);
    void photoStore
      .loadListingPhotos(item.id)
      .then((records) => {
        if (records.length > 0) {
          const urls = records
            .map((r) => r.dataUrl.trim())
            .filter(Boolean)
            .slice(0, MAX_LISTING_PHOTOS);
          if (urls.length > 0) setDraftPhotos(urls);
        }
      })
      .catch(() => {
        // Keep existing URLs
      });
  };

  const handleSavePhotos = async (equipmentId: string) => {
    setSavingPhotos(true);
    try {
      await onUpdateEquipmentPhotos(equipmentId, draftPhotos);
      setEditingPhotosId(null);
    } finally {
      setSavingPhotos(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#102c40]/12 dark:border-white/12">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onBackToMarketplace}
            className="kril-btn inline-flex items-center gap-1.5 text-xs font-bold text-[#14907f] dark:text-[#dbff00] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t.ownerDashboard.backToStorefront}</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#102c40] dark:text-[#f7fafc]">
            {t.ownerDashboard.title}
          </h1>
          <p className="text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75">
            {t.ownerDashboard.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenListGear}
          className="kril-btn-primary inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs cursor-pointer self-start md:self-center"
        >
          <Package className="w-4 h-4" aria-hidden="true" />
          <span>{t.nav.listGear}</span>
        </button>
      </div>

      {/* 3 Owner KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#102c40] dark:bg-[#0c2030]/90 text-[#f7fafc] rounded-[24px] p-5 border border-[#102c40] dark:border-[#dbff00]/35 kril-shadow-2">
          <div className="kril-stat-label text-xs font-medium text-[#f7fafc]/75">
            {t.ownerDashboard.totalEarningsLabel}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#dbff00] tabular-nums mt-2">
            {formatMad(totalEarningsMad)}
          </div>
        </div>

        <div className="kril-glass rounded-[24px] p-5">
          <div className="kril-stat-label text-xs font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65">
            {t.ownerDashboard.activeRequestsLabel}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#102c40] dark:text-[#f7fafc] tabular-nums mt-2">
            {ownerBookings.length}
          </div>
        </div>

        <div className="kril-glass rounded-[24px] p-5">
          <div className="kril-stat-label text-xs font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65">
            {t.ownerDashboard.listingsCountLabel}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#14907f] dark:text-[#dbff00] tabular-nums mt-2">
            {myEquipment.length}
          </div>
        </div>
      </div>

      {/* Incoming Booking Requests */}
      <section className="kril-glass rounded-[24px] overflow-hidden kril-shadow-1">
        <div className="px-6 py-4 border-b border-[#102c40]/10 dark:border-white/10">
          <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
            {t.ownerDashboard.requestsTitle} ({ownerBookings.length})
          </h2>
        </div>

        {ownerBookings.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <h3 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.ownerDashboard.emptyRequestsTitle}
            </h3>
            <p className="text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
              {t.ownerDashboard.emptyRequestsBody}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#102c40]/10 dark:divide-white/10">
            {ownerBookings.map((booking) => {
              const endDate =
                booking.endDate ||
                computeEndDate(booking.startDate, booking.rentalDays);
              const firstTitle = booking.items[0]?.title ?? booking.id;
              const waUrl = buildWhatsAppContactUrl({
                phone: booking.phone,
                language,
                itemTitle: firstTitle,
                startDate: booking.startDate,
                endDate,
                bookingId: booking.referenceCode || booking.id,
              });
              const bookingDispute = disputes.find(
                (d) => d.bookingId === booking.id
              );
              const canDispute =
                canOpenBookingDispute(booking.status) && !bookingDispute;
              const cautionSelectValues =
                booking.cautionStatus &&
                !OWNER_CAUTION_OPTIONS.includes(booking.cautionStatus)
                  ? [booking.cautionStatus, ...OWNER_CAUTION_OPTIONS]
                  : OWNER_CAUTION_OPTIONS;
              const history = booking.statusHistory ?? [];
              const isTimelineExpanded = expandedTimelineId === booking.id;

              return (
                <li key={booking.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#14907f] dark:text-[#dbff00]">
                          {booking.referenceCode || booking.id}
                        </span>
                        <span className="font-bold text-sm text-[#102c40] dark:text-[#f7fafc]">
                          {getPersonName(booking.fullName)}
                        </span>
                        <span className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65">
                          · {booking.city}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-[#102c40]/75 dark:text-[#f7fafc]/75 tabular-nums">
                        {booking.startDate} → {endDate} (
                        {t.admin.bookings.daysShort(booking.rentalDays)})
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {bookingDispute && (
                        <span className="kril-mono-label font-bold px-2 py-0.5 rounded-[6px] bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-500/40">
                          {t.disputes.alreadyOpenBadge} ·{' '}
                          {t.disputes.statusLabels[bookingDispute.status]}
                        </span>
                      )}
                      {booking.paymentStatus && (
                        <span className="kril-mono-label px-2 py-0.5 rounded-[6px] bg-[#14907f]/12 dark:bg-[#dbff00]/12 text-[#14907f] dark:text-[#dbff00]">
                          {PAYMENT_STATUS_LABELS[booking.paymentStatus][language]}
                          {booking.paymentLast4 ? ` •••• ${booking.paymentLast4}` : ''}
                        </span>
                      )}
                      <span className="kril-mono-label font-bold px-2.5 py-0.5 rounded-[6px] border border-[#102c40]/15 dark:border-[#dbff00]/40 bg-white/80 dark:bg-[#071520] text-[#102c40] dark:text-[#dbff00]">
                        {STATUS_LABELS[booking.status][language]}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <ul className="space-y-0.5 text-[#102c40]/85 dark:text-[#f7fafc]/85">
                      {booking.items.map((line) => (
                        <li key={line.equipmentId}>
                          <span className="font-mono font-bold text-[#14907f] dark:text-[#dbff00]">
                            {line.quantity}×
                          </span>{' '}
                          {line.title}
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#102c40]/75 dark:text-[#f7fafc]/75">
                        <span>{t.ownerDashboard.cautionLabel}:</span>
                        <select
                          value={booking.cautionStatus ?? 'en_attente'}
                          onChange={(e) =>
                            void onUpdateCautionStatus(
                              booking.id,
                              e.target.value as CautionStatus
                            )
                          }
                          className="px-2 py-1 rounded-[8px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] text-[11px] font-bold"
                        >
                          {cautionSelectValues.map((cStatus) => (
                            <option key={cStatus} value={cStatus}>
                              {CAUTION_STATUS_LABELS[cStatus][language]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="font-mono font-bold text-sm text-[#102c40] dark:text-[#f7fafc] tabular-nums">
                        {formatMad(booking.rentalSubtotalMad)}
                      </div>
                    </div>
                  </div>

                  {history.length > 0 && (
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTimelineId(
                            isTimelineExpanded ? null : booking.id
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#14907f] dark:text-[#dbff00] hover:underline cursor-pointer"
                      >
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        <span>
                          {t.ownerDashboard.timelineTitle} ({history.length})
                        </span>
                      </button>
                      {isTimelineExpanded && (
                        <ul className="mt-2 ps-3 border-s-2 border-[#14907f]/35 dark:border-[#dbff00]/35 space-y-1.5 text-[11px]">
                          {history.map((entry, idx) => (
                            <li
                              key={`${booking.id}-owner-hist-${idx}`}
                              className="text-[#102c40]/80 dark:text-[#f7fafc]/80"
                            >
                              <span className="font-bold">
                                {STATUS_LABELS[entry.status]?.[language] ?? entry.status}
                              </span>{' '}
                              <span className="font-mono text-[#102c40]/55 dark:text-[#f7fafc]/55">
                                · {new Date(entry.at).toLocaleString(language === 'darija' ? 'ar-MA' : language === 'en' ? 'en-GB' : 'fr-MA')}
                              </span>
                              {entry.note && (
                                <div className="text-[#102c40]/65 dark:text-[#f7fafc]/65 italic">
                                  « {entry.note} »
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#102c40]/8 dark:border-white/8">
                    {booking.status === 'En attente' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateBookingStatus(booking.id, 'Confirmée')
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#dbff00] text-[#102c40] text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.ownerDashboard.acceptBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateBookingStatus(booking.id, 'Refusée')
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.ownerDashboard.declineBtn}</span>
                        </button>
                      </>
                    )}

                    {booking.status === 'Confirmée' && (
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateBookingStatus(
                            booking.id,
                            'En cours (remise faite)'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#071520] text-xs font-bold cursor-pointer"
                      >
                        <span>{t.ownerDashboard.handoffBtn}</span>
                      </button>
                    )}

                    {(booking.status === 'Remise' ||
                      booking.status === 'En cours (remise faite)') && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateBookingStatus(booking.id, 'Terminée')
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.ownerDashboard.completeBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateBookingStatus(booking.id, 'À vérifier')
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-sky-300 dark:border-sky-500/40 text-sky-700 dark:text-sky-300 text-xs font-bold cursor-pointer"
                        >
                          <span>{t.ownerDashboard.inspectBtn}</span>
                        </button>
                      </>
                    )}

                    {booking.status === 'À vérifier' && (
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateBookingStatus(booking.id, 'Terminée')
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.ownerDashboard.completeBtn}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenChat(booking)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#14907f]/35 dark:border-[#dbff00]/35 bg-[#14907f]/8 dark:bg-[#dbff00]/10 text-[#102c40] dark:text-[#dbff00] text-xs font-bold hover:bg-[#14907f]/15 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.ownerDashboard.openChatBtn}</span>
                    </button>

                    {canDispute && (
                      <button
                        type="button"
                        onClick={() => onOpenDispute(booking)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200 text-xs font-bold hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.ownerDashboard.openDisputeBtn}</span>
                      </button>
                    )}

                    {onOpenContract && (
                      <button
                        type="button"
                        onClick={() => onOpenContract(booking)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] text-xs font-bold hover:bg-[#102c40]/5 dark:hover:bg-white/10 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.ownerDashboard.printContractBtn}</span>
                      </button>
                    )}

                    {waUrl && isWhatsAppUnlockedForStatus(booking.status) && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ms-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-emerald-600/12 border border-emerald-600/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-600/20"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.ownerDashboard.contactRenterBtn}</span>
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Owner Listings & Photo Gallery Editor */}
      <section className="kril-glass rounded-[24px] overflow-hidden kril-shadow-1">
        <div className="px-6 py-4 border-b border-[#102c40]/10 dark:border-white/10">
          <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
            {t.ownerDashboard.listingsTitle} ({myEquipment.length})
          </h2>
        </div>

        {myEquipment.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
              {t.ownerDashboard.emptyListingsBody}
            </p>
            <button
              type="button"
              onClick={onOpenListGear}
              className="kril-btn-primary px-4 py-2 min-h-[40px] text-xs cursor-pointer"
            >
              {t.nav.listGear}
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#102c40]/10 dark:divide-white/10">
            {myEquipment.map((item) => {
              const title = getEquipmentTitle(item);
              const isEditingPhotos = editingPhotosId === item.id;
              return (
                <li key={item.id} className="p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-20 shrink-0 rounded-[14px] overflow-hidden border border-[#102c40]/12 dark:border-white/12">
                        <EquipmentVisual
                          title={title}
                          category={item.category}
                          categoryLabel={CATEGORY_LABELS[item.category][language]}
                          imageUrl={item.imageUrls?.[0] ?? item.imageUrl}
                          illustrationKey={item.illustrationKey}
                          aspectClassName="aspect-[4/3]"
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#14907f] dark:text-[#dbff00] font-bold">
                          <span>{item.city}</span>
                          {item.isPaused && (
                            <span className="px-2 py-0.5 rounded-[6px] bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 font-mono text-[10px]">
                              {t.ownerDashboard.pausedBadge}
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-sm text-[#102c40] dark:text-[#f7fafc] truncate">
                          {title}
                        </h3>
                        <div className="text-xs font-mono text-[#102c40]/75 dark:text-[#f7fafc]/75 tabular-nums">
                          {formatMad(item.dailyPriceMad)} {t.catalog.perDay}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={item.availableUnits <= 0}
                          onClick={() => onAdjustStock(item.id, -1)}
                          aria-label={t.admin.inventory.decreaseStock}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] disabled:opacity-35 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="min-w-[4rem] text-center font-mono text-xs font-bold tabular-nums">
                          {item.availableUnits} {t.admin.inventory.unitsLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAdjustStock(item.id, 1)}
                          aria-label={t.admin.inventory.increaseStock}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-[10px] bg-[#dbff00] text-[#102c40] font-bold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {onEditListing && (
                        <button
                          type="button"
                          onClick={() => onEditListing(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.ownerDashboard.editListingBtn}</span>
                        </button>
                      )}

                      {onTogglePause && (
                        <button
                          type="button"
                          onClick={() => void onTogglePause(item.id, !item.isPaused)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          {item.isPaused ? (
                            <>
                              <Play className="w-3.5 h-3.5 text-[#14907f] dark:text-[#dbff00]" aria-hidden="true" />
                              <span>{t.ownerDashboard.resumeBtn}</span>
                            </>
                          ) : (
                            <>
                              <Pause className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                              <span>{t.ownerDashboard.pauseBtn}</span>
                            </>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          isEditingPhotos
                            ? setEditingPhotosId(null)
                            : startPhotoEdit(item)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/5 dark:hover:bg-white/10 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.ownerDashboard.editPhotosBtn}</span>
                      </button>
                    </div>
                  </div>

                  {isEditingPhotos && (
                    <div className="space-y-3 pt-2">
                      <MultiPhotoUploader
                        language={language}
                        photos={draftPhotos}
                        storagePathPrefix={`equipment/${userProfile.uid}/${item.id}`}
                        onChange={setDraftPhotos}
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingPhotosId(null)}
                          className="px-3 py-1.5 rounded-[10px] text-xs font-semibold border border-[#102c40]/15 dark:border-white/15 cursor-pointer"
                        >
                          {t.account.cancelBtn}
                        </button>
                        <button
                          type="button"
                          disabled={savingPhotos}
                          onClick={() => void handleSavePhotos(item.id)}
                          className="kril-btn-primary px-4 py-1.5 rounded-[10px] text-xs cursor-pointer disabled:opacity-60"
                        >
                          {t.ownerDashboard.savePhotosBtn}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </motion.div>
  );
}
