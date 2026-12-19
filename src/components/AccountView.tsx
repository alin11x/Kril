import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  FileText,
  Heart,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquare,
  Minus,
  Package,
  Pause,
  Phone,
  Play,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CAUTION_STATUS_LABELS,
  COPY,
  PAYMENT_STATUS_LABELS,
  STATUS_LABELS,
  VERIFICATION_STATUS_LABELS,
  formatMad,
  getEquipmentTitle,
  getPersonName,
} from '../i18n/translations';
import { computeEndDate } from '../lib/availability';
import {
  canEditReviewWithin24h,
  canOpenBookingDispute,
  canRenterCancelBooking,
  isWhatsAppUnlockedForStatus,
} from '../lib/bookingLifecycle';
import { buildWhatsAppContactUrl } from '../lib/dates';
import { isEmailInFounderAllowlist } from '../lib/firebase';
import type {
  Booking,
  DisputeRecord,
  EquipmentItem,
  IdentityDocumentType,
  Language,
  NotificationPrefs,
  Review,
  UserProfile,
  UserRole,
} from '../types';
import { EquipmentVisual } from './EquipmentVisual';
import { isValidMoroccanPhone } from './RentalCartDrawer';

interface AccountViewProps {
  language: Language;
  userProfile: UserProfile | null;
  effectiveRole: UserRole | 'guest';
  myEquipment: EquipmentItem[];
  myBookings: Booking[];
  favoriteItems: EquipmentItem[];
  reviews: Review[];
  disputes: DisputeRecord[];
  knownUsers?: UserProfile[];
  isFirebaseConfigured?: boolean;
  authEmailVerified?: boolean | null;
  onResendVerificationEmail?: () => Promise<void>;
  onRefreshVerificationStatus?: () => Promise<void>;
  onBackToMarketplace: () => void;
  onOpenAuth: () => void;
  onOpenListGear: () => void;
  onEditListing?: (item: EquipmentItem) => void;
  onTogglePause?: (equipmentId: string, paused: boolean) => Promise<void> | void;
  onOpenOwnerDashboard: () => void;
  onSignOut: () => Promise<void> | void;
  onAdjustStock: (equipmentId: string, delta: number) => void;
  onDeleteEquipment: (equipmentId: string) => Promise<void> | void;
  onToggleFavorite: (equipmentId: string) => void;
  onSelectItem: (item: EquipmentItem) => void;
  onUpdatePhone: (phone: string) => Promise<void>;
  onSubmitCinVerification: (
    cinNumber: string,
    file: File,
    documentType: IdentityDocumentType
  ) => Promise<void>;
  onOpenReviewModal: (booking: Booking, existingReview?: Review) => void;
  onOpenContract?: (booking: Booking) => void;
  onCancelBooking: (bookingId: string, cancelReason?: string) => Promise<void>;
  onOpenChat: (booking: Booking) => void;
  onOpenDispute: (booking: Booking) => void;
  onUpdateNotificationPrefs: (prefs: NotificationPrefs) => Promise<void>;
  onUnblockUser: (targetUid: string) => Promise<void>;
}

const DEFAULT_PREFS: NotificationPrefs = {
  inApp: true,
  email: true,
  bookingUpdates: true,
  messages: true,
};

export function AccountView({
  language,
  userProfile,
  effectiveRole,
  myEquipment,
  myBookings,
  favoriteItems,
  reviews,
  disputes,
  knownUsers = [],
  isFirebaseConfigured = false,
  authEmailVerified = null,
  onResendVerificationEmail,
  onRefreshVerificationStatus,
  onBackToMarketplace,
  onOpenAuth,
  onOpenListGear,
  onEditListing,
  onTogglePause,
  onOpenOwnerDashboard,
  onSignOut,
  onAdjustStock,
  onDeleteEquipment,
  onToggleFavorite,
  onSelectItem,
  onUpdatePhone,
  onSubmitCinVerification,
  onOpenReviewModal,
  onOpenContract,
  onCancelBooking,
  onOpenChat,
  onOpenDispute,
  onUpdateNotificationPrefs,
  onUnblockUser,
}: AccountViewProps) {
  const t = COPY[language];
  const [activeTab, setActiveTab] = useState<'overview' | 'favorites'>('overview');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);
  const [expandedTimelineId, setExpandedTimelineId] = useState<string | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [verificationBusy, setVerificationBusy] = useState(false);

  // Private WhatsApp Phone state
  const [phoneInput, setPhoneInput] = useState(userProfile?.phone ?? '');
  const [savingPhone, setSavingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneSaved, setPhoneSaved] = useState(false);

  // CIN Identity Verification state
  const [docType, setDocType] = useState<IdentityDocumentType>('cin');
  const [cinNumber, setCinNumber] = useState('');
  const [cinFile, setCinFile] = useState<File | null>(null);
  const [submittingCin, setSubmittingCin] = useState(false);
  const [cinError, setCinError] = useState<string | null>(null);
  const [cinSubmitted, setCinSubmitted] = useState(false);

  useEffect(() => {
    setPhoneInput(userProfile?.phone ?? '');
  }, [userProfile?.phone]);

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
              {t.account.backToStorefront}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const verificationStatus =
    userProfile.verificationStatus ??
    (userProfile.isVerified ? 'verified' : 'none');
  const isVerifiedAccount =
    Boolean(userProfile.isVerified) || verificationStatus === 'verified';

  const handleConfirmDelete = async (equipmentId: string) => {
    setDeletingId(equipmentId);
    try {
      await onDeleteEquipment(equipmentId);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = phoneInput.trim();
    if (cleaned && !isValidMoroccanPhone(cleaned)) {
      setPhoneError(t.account.phoneInvalidError);
      return;
    }
    setPhoneError(null);
    setPhoneSaved(false);
    setSavingPhone(true);
    try {
      await onUpdatePhone(cleaned);
      setPhoneSaved(true);
    } finally {
      setSavingPhone(false);
    }
  };

  const handleCinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cinNumber.trim().length < 4 || !cinFile) {
      setCinError(t.account.cinError);
      return;
    }
    setCinError(null);
    setCinSubmitted(false);
    setSubmittingCin(true);
    try {
      await onSubmitCinVerification(cinNumber.trim(), cinFile, docType);
      setCinNumber('');
      setCinFile(null);
      setCinSubmitted(true);
    } catch (err) {
      setCinError(
        err instanceof Error ? err.message : t.account.cinError
      );
    } finally {
      setSubmittingCin(false);
    }
  };

  const activePrefs: NotificationPrefs = {
    ...DEFAULT_PREFS,
    ...(userProfile.notificationPrefs ?? {}),
  };

  const handleTogglePref = async (key: keyof NotificationPrefs) => {
    setSavingPrefs(true);
    setPrefsSaved(false);
    try {
      await onUpdateNotificationPrefs({
        ...activePrefs,
        [key]: !activePrefs[key],
      });
      setPrefsSaved(true);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleConfirmBookingCancel = async (bookingId: string) => {
    setSubmittingCancel(true);
    try {
      await onCancelBooking(bookingId, cancelReason.trim() || undefined);
      setCancellingBookingId(null);
      setCancelReason('');
    } finally {
      setSubmittingCancel(false);
    }
  };

  const blockedUids = userProfile.blockedUids ?? [];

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
            <span>{t.account.backToStorefront}</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#102c40] dark:text-[#f7fafc]">
            {t.account.title}
          </h1>
          <p className="text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75">
            {t.account.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenOwnerDashboard}
            className="kril-btn inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-bold text-[#102c40] dark:text-[#f7fafc] bg-white/80 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 hover:bg-white dark:hover:bg-white/12 rounded-[14px] cursor-pointer"
          >
            <ClipboardList className="w-4 h-4 text-[#14907f] dark:text-[#dbff00]" aria-hidden="true" />
            <span>{t.account.ownerDashboardCta}</span>
          </button>
          <button
            type="button"
            onClick={onOpenListGear}
            className="kril-btn-primary inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs cursor-pointer"
          >
            <Package className="w-4 h-4" aria-hidden="true" />
            <span>{t.account.listNowBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="kril-btn inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-bold text-[#102c40] dark:text-[#f7fafc] bg-white/80 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-[14px] cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{t.account.signOutBtn}</span>
          </button>
        </div>
      </div>

      {/* Profile Summary */}
      <section className="bg-[#102c40] dark:bg-[#0c2030]/90 backdrop-blur-xl text-[#f7fafc] border border-[#102c40] dark:border-[#dbff00]/30 rounded-[24px] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 kril-shadow-2">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-xl font-bold text-[#f7fafc]">
              {getPersonName(userProfile.displayName)}
            </h2>
            <span className="inline-flex items-center gap-1 kril-mono-label font-bold px-2.5 py-0.5 rounded-[6px] bg-[#dbff00] text-[#102c40]">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {effectiveRole === 'founder'
                ? t.account.roleFounder
                : effectiveRole === 'admin'
                  ? t.account.roleAdmin
                  : t.account.roleUser}
            </span>
            {isVerifiedAccount && (
              <span className="inline-flex items-center gap-1 kril-mono-label font-bold px-2.5 py-0.5 rounded-[6px] bg-[#14907f] text-white">
                <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {VERIFICATION_STATUS_LABELS.verified[language]}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#f7fafc]/75">
            <span>
              {t.account.emailLabel}: {userProfile.email}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#dbff00]">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              {userProfile.city}
            </span>
          </div>
        </div>
        <div className="font-mono text-xs text-[#f7fafc]/60 break-all">
          UID: {userProfile.uid}
        </div>
      </section>

      {userProfile.isBanned && (
        <section
          role="alert"
          className="rounded-[20px] p-4 sm:p-5 bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-500/40 text-rose-950 dark:text-rose-100 space-y-1"
        >
          <div className="flex items-center gap-2 text-xs font-bold">
            <Ban className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.account.bannedBannerTitle}</span>
          </div>
          <p className="text-xs opacity-90 leading-relaxed">
            {t.account.bannedBannerBody}
            {userProfile.banReason ? ` (${userProfile.banReason})` : ''}
          </p>
        </section>
      )}

      {isFirebaseConfigured && authEmailVerified === false && (
        <section
          role="status"
          className="rounded-[20px] p-4 sm:p-5 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-500/40 text-amber-950 dark:text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-1">
            <h3 className="text-xs font-bold uppercase tracking-wide">
              {t.account.emailUnverifiedTitle}
            </h3>
            <p className="text-xs opacity-90 leading-relaxed">
              {t.account.emailUnverifiedBody}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onResendVerificationEmail && (
              <button
                type="button"
                disabled={verificationBusy}
                onClick={async () => {
                  setVerificationBusy(true);
                  try {
                    await onResendVerificationEmail();
                  } finally {
                    setVerificationBusy(false);
                  }
                }}
                className="kril-btn px-3.5 py-2 min-h-[38px] text-xs font-bold rounded-[12px] bg-[#102c40] text-[#dbff00] cursor-pointer disabled:opacity-60"
              >
                {t.account.resendVerificationBtn}
              </button>
            )}
            {onRefreshVerificationStatus && (
              <button
                type="button"
                disabled={verificationBusy}
                onClick={async () => {
                  setVerificationBusy(true);
                  try {
                    await onRefreshVerificationStatus();
                  } finally {
                    setVerificationBusy(false);
                  }
                }}
                className="kril-btn px-3.5 py-2 min-h-[38px] text-xs font-bold rounded-[12px] border border-amber-400/70 bg-white/80 dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] cursor-pointer disabled:opacity-60"
              >
                {t.account.refreshVerificationBtn}
              </button>
            )}
          </div>
        </section>
      )}

      {isFirebaseConfigured &&
        authEmailVerified === true &&
        effectiveRole === 'user' &&
        isEmailInFounderAllowlist(userProfile.email) && (
          <section
            role="status"
            className="rounded-[20px] p-4 sm:p-5 bg-sky-50 dark:bg-sky-950/60 border border-sky-300 dark:border-sky-500/40 text-sky-950 dark:text-sky-100 space-y-1"
          >
            <h3 className="text-xs font-bold uppercase tracking-wide">
              {t.account.founderBootstrapHintTitle}
            </h3>
            <p className="text-xs opacity-90 leading-relaxed">
              {t.account.founderBootstrapHintBody}
            </p>
          </section>
        )}

      {/* Account Tabs: Overview vs Favorites */}
      <div className="flex items-center gap-2 border-b border-[#102c40]/12 dark:border-white/12">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'overview'
              ? 'border-[#102c40] dark:border-[#dbff00] text-[#102c40] dark:text-[#102c40] bg-[#dbff00]/35 dark:bg-[#dbff00] rounded-t-lg'
              : 'border-transparent text-[#102c40]/60 dark:text-[#f7fafc]/65 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
          }`}
        >
          {t.account.tabs.overview}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('favorites')}
          className={`inline-flex items-center gap-1.5 px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'favorites'
              ? 'border-[#102c40] dark:border-[#dbff00] text-[#102c40] dark:text-[#102c40] bg-[#dbff00]/35 dark:bg-[#dbff00] rounded-t-lg'
              : 'border-transparent text-[#102c40]/60 dark:text-[#f7fafc]/65 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
          }`}
        >
          <Heart className="w-4 h-4" aria-hidden="true" />
          <span>
            {t.account.tabs.favorites} ({favoriteItems.length})
          </span>
        </button>
      </div>

      {activeTab === 'favorites' ? (
        <section className="kril-glass rounded-[24px] p-6 space-y-5 kril-shadow-1">
          <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
            {t.account.favoritesTitle} ({favoriteItems.length})
          </h2>

          {favoriteItems.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
                {t.account.favoritesEmpty}
              </p>
              <button
                type="button"
                onClick={onBackToMarketplace}
                className="kril-btn-primary inline-flex items-center px-4 py-2 min-h-[40px] text-xs cursor-pointer"
              >
                {t.account.browseNowBtn}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {favoriteItems.map((item) => {
                const title = getEquipmentTitle(item);
                return (
                  <div
                    key={item.id}
                    className="rounded-[20px] border border-[#102c40]/12 dark:border-white/12 bg-white/70 dark:bg-[#071520]/80 overflow-hidden flex flex-col"
                  >
                    <div
                      onClick={() => onSelectItem(item)}
                      className="cursor-pointer"
                    >
                      <EquipmentVisual
                        title={title}
                        category={item.category}
                        categoryLabel={CATEGORY_LABELS[item.category][language]}
                        imageUrl={item.imageUrls?.[0] ?? item.imageUrl}
                        illustrationKey={item.illustrationKey}
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#14907f] dark:text-[#dbff00]">
                          {item.city}
                        </div>
                        <h3 className="font-display font-bold text-sm text-[#102c40] dark:text-[#f7fafc] line-clamp-2">
                          {title}
                        </h3>
                        <div className="font-mono text-xs font-bold text-[#102c40] dark:text-[#f7fafc] tabular-nums">
                          {formatMad(item.dailyPriceMad)} {t.catalog.perDay}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#102c40]/10 dark:border-white/10">
                        <button
                          type="button"
                          onClick={() => onSelectItem(item)}
                          className="kril-btn-primary px-3 py-1.5 text-xs cursor-pointer"
                        >
                          {t.catalog.viewDetails}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(item.id)}
                          aria-label={t.catalog.favoriteRemove}
                          className="p-2 rounded-[10px] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Heart className="w-4 h-4 fill-current" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-6">
          {/* Private WhatsApp Phone + CIN Verification Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Private WhatsApp Contact Card */}
            <section className="kril-glass rounded-[24px] p-6 space-y-4 kril-shadow-1">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-[12px] bg-[#102c40] text-[#dbff00] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
                    {t.account.phoneLabel}
                  </h2>
                  <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
                    {t.account.phonePrivacyHint}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSavePhone} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="tel"
                  dir="ltr"
                  value={phoneInput}
                  onChange={(e) => {
                    setPhoneInput(e.target.value);
                    setPhoneSaved(false);
                    if (phoneError) setPhoneError(null);
                  }}
                  placeholder={t.account.phonePlaceholder}
                  className="flex-1 px-3.5 py-2.5 min-h-[42px] text-sm font-mono rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                />
                <button
                  type="submit"
                  disabled={savingPhone}
                  className="kril-btn-primary px-5 py-2.5 min-h-[42px] text-xs cursor-pointer shrink-0 disabled:opacity-60"
                >
                  {t.account.savePhoneBtn}
                </button>
              </form>

              {phoneError && (
                <p className="text-xs text-rose-700 dark:text-rose-300">
                  {phoneError}
                </p>
              )}
              {phoneSaved && (
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14907f] dark:text-[#dbff00]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t.account.phoneSavedToast}</span>
                </div>
              )}
            </section>

            {/* Optional CIN Verification Card */}
            <section className="kril-glass rounded-[24px] p-6 space-y-4 kril-shadow-1">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-[12px] bg-[#14907f] text-white flex items-center justify-center shrink-0">
                    <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
                      {t.account.verificationTitle}
                    </h2>
                    <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
                      {t.account.verificationSubtitle}
                    </p>
                  </div>
                </div>
                <span className="kril-mono-label font-bold px-2 py-0.5 rounded-[6px] bg-[#102c40]/8 dark:bg-white/10 text-[#102c40] dark:text-[#dbff00] shrink-0">
                  {VERIFICATION_STATUS_LABELS[verificationStatus][language]}
                </span>
              </div>

              {verificationStatus === 'verified' ? (
                <div className="p-3.5 rounded-[14px] bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-500/40 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                  <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.account.cinVerifiedNote}</span>
                </div>
              ) : verificationStatus === 'pending' ? (
                <div className="p-3.5 rounded-[14px] bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-500/40 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  {t.account.cinPendingNote}
                </div>
              ) : (
                <form onSubmit={handleCinSubmit} className="space-y-3">
                  {verificationStatus === 'rejected' && (
                    <div className="p-3 rounded-[12px] bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/40 text-xs text-rose-800 dark:text-rose-200">
                      {t.account.cinRejectedNote}
                    </div>
                  )}

                  <p className="text-[11px] text-[#102c40]/75 dark:text-[#f7fafc]/75">
                    {language === 'darija'
                      ? 'التحقق من الهوية إجباري باش تكري. صوّر الوثيقة بوضوح (الوجه فين كاينة الصورة والرقم).'
                      : language === 'en'
                        ? 'Identity verification is required to rent. Upload a clear photo of the side showing your photo and number.'
                        : 'La vérification d’identité est obligatoire pour louer. Envoyez une photo nette du côté avec photo et numéro.'}
                  </p>
                  <div>
                    <label
                      htmlFor="doc-type-select"
                      className="block text-[11px] font-bold text-[#102c40] dark:text-[#f7fafc] mb-1"
                    >
                      {language === 'darija' ? 'نوع الوثيقة' : language === 'en' ? 'Document type' : 'Type de document'}
                    </label>
                    <select
                      id="doc-type-select"
                      value={docType}
                      onChange={(e) => setDocType(e.target.value as IdentityDocumentType)}
                      className="w-full px-3 py-2 min-h-[40px] text-xs rounded-[12px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                    >
                      <option value="cin">{language === 'darija' ? 'البطاقة الوطنية (CIN)' : language === 'en' ? 'National ID card (CIN)' : 'Carte nationale (CIN)'}</option>
                      <option value="permis">{language === 'darija' ? 'رخصة السياقة' : language === 'en' ? 'Driving licence' : 'Permis de conduire'}</option>
                      <option value="etudiant">{language === 'darija' ? 'بطاقة الطالب' : language === 'en' ? 'Student card' : 'Carte étudiant'}</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="cin-number-input"
                        className="block text-[11px] font-bold text-[#102c40] dark:text-[#f7fafc] mb-1"
                      >
                        {t.account.cinNumberLabel}
                      </label>
                      <input
                        id="cin-number-input"
                        type="text"
                        dir="ltr"
                        value={cinNumber}
                        onChange={(e) => setCinNumber(e.target.value)}
                        placeholder={t.account.cinNumberPlaceholder}
                        className="w-full px-3 py-2 min-h-[40px] text-xs font-mono uppercase rounded-[12px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cin-photo-input"
                        className="block text-[11px] font-bold text-[#102c40] dark:text-[#f7fafc] mb-1"
                      >
                        {t.account.cinPhotoLabel}
                      </label>
                      <label
                        htmlFor="cin-photo-input"
                        className="w-full px-3 py-2 min-h-[40px] text-xs rounded-[12px] border border-dashed border-[#102c40]/25 dark:border-white/25 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] inline-flex items-center gap-2 cursor-pointer truncate"
                      >
                        <Upload className="w-3.5 h-3.5 shrink-0 text-[#14907f] dark:text-[#dbff00]" />
                        <span className="truncate">
                          {cinFile ? cinFile.name : t.account.cinPhotoLabel}
                        </span>
                      </label>
                      <input
                        id="cin-photo-input"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setCinFile(e.target.files?.[0] ?? null)}
                      />
                    </div>
                  </div>

                  {cinError && (
                    <p className="text-xs text-rose-700 dark:text-rose-300">
                      {cinError}
                    </p>
                  )}
                  {cinSubmitted && (
                    <p className="text-xs font-bold text-[#14907f] dark:text-[#dbff00]">
                      {t.account.cinSubmitToast}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submittingCin}
                    className="kril-btn-primary px-4 py-2 min-h-[40px] text-xs cursor-pointer disabled:opacity-60"
                  >
                    {t.account.cinSubmitBtn}
                  </button>
                </form>
              )}
            </section>
          </div>

          {/* Two-Column Activity: My Listings + My Bookings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* My Published Equipment */}
            <section className="kril-glass rounded-[24px] overflow-hidden kril-shadow-1">
              <div className="px-6 py-4 border-b border-[#102c40]/10 dark:border-white/10 flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
                  {t.account.myListingsTitle} ({myEquipment.length})
                </h2>
              </div>

              {myEquipment.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
                    {t.account.myListingsEmpty}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenListGear}
                    className="kril-btn-primary inline-flex items-center px-4 py-2 min-h-[40px] text-xs cursor-pointer"
                  >
                    {t.account.listNowBtn}
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#102c40]/10 dark:divide-white/10">
                  {myEquipment.map((item) => {
                    const title = getEquipmentTitle(item);
                    const confirming = confirmDeleteId === item.id;
                    return (
                      <li key={item.id} className="p-5 space-y-3">
                        <div className="flex items-start gap-3.5">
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
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65 flex flex-wrap items-center gap-1.5">
                              <span>{CATEGORY_LABELS[item.category][language]}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-bold text-[#14907f] dark:text-[#dbff00]">
                                {item.city}
                              </span>
                              {item.isPaused && (
                                <span className="px-2 py-0.5 rounded-[6px] bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 font-mono text-[10px] font-bold">
                                  {t.account.pausedBadge}
                                </span>
                              )}
                            </div>
                            <h3 className="font-bold text-sm text-[#102c40] dark:text-[#f7fafc]">
                              {title}
                            </h3>
                            <div className="text-xs font-mono tabular-nums text-[#102c40]/80 dark:text-[#f7fafc]/80">
                              {formatMad(item.dailyPriceMad)} {t.catalog.perDay} ·{' '}
                              {t.catalog.caution} {formatMad(item.cautionMad)}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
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
                            <span className="min-w-[4.5rem] text-center font-mono text-xs font-bold tabular-nums text-[#102c40] dark:text-[#f7fafc]">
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

                          <div className="flex flex-wrap items-center gap-2">
                            {onEditListing && (
                              <button
                                type="button"
                                onClick={() => onEditListing(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/5 dark:hover:bg-white/10 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.account.editBtn}</span>
                              </button>
                            )}

                            {onTogglePause && (
                              <button
                                type="button"
                                onClick={() => void onTogglePause(item.id, !item.isPaused)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/5 dark:hover:bg-white/10 cursor-pointer"
                              >
                                {item.isPaused ? (
                                  <>
                                    <Play className="w-3.5 h-3.5 text-[#14907f] dark:text-[#dbff00]" aria-hidden="true" />
                                    <span>{t.account.resumeBtn}</span>
                                  </>
                                ) : (
                                  <>
                                    <Pause className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                                    <span>{t.account.pauseBtn}</span>
                                  </>
                                )}
                              </button>
                            )}

                            {confirming ? (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={deletingId === item.id}
                                  onClick={() => void handleConfirmDelete(item.id)}
                                  className="px-3 py-1.5 text-xs font-bold rounded-[10px] bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                                >
                                  {t.account.deleteConfirmBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-3 py-1.5 text-xs font-semibold rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] cursor-pointer"
                                >
                                  {t.account.cancelBtn}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:underline cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.account.deleteBtn}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* My Rental Bookings */}
            <section className="kril-glass rounded-[24px] overflow-hidden kril-shadow-1">
              <div className="px-6 py-4 border-b border-[#102c40]/10 dark:border-white/10">
                <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
                  {t.account.myBookingsTitle} ({myBookings.length})
                </h2>
              </div>

              {myBookings.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
                    {t.account.myBookingsEmpty}
                  </p>
                  <button
                    type="button"
                    onClick={onBackToMarketplace}
                    className="kril-btn-primary inline-flex items-center px-4 py-2 min-h-[40px] text-xs cursor-pointer"
                  >
                    {t.account.browseNowBtn}
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#102c40]/10 dark:divide-white/10">
                  {myBookings.map((booking) => {
                    const endDate =
                      booking.endDate ||
                      computeEndDate(booking.startDate, booking.rentalDays);
                    const isConfirmedForChat = isWhatsAppUnlockedForStatus(
                      booking.status
                    );
                    const waUrl =
                      isConfirmedForChat && booking.ownerPhone
                        ? buildWhatsAppContactUrl({
                            phone: booking.ownerPhone,
                            language,
                            itemTitle: booking.items[0]?.title ?? booking.id,
                            startDate: booking.startDate,
                            endDate,
                            bookingId: booking.referenceCode || booking.id,
                          })
                        : null;
                    const isRenter =
                      booking.customerUid === userProfile.uid ||
                      booking.userId === userProfile.uid;
                    const existingReview = reviews.find(
                      (r) =>
                        r.bookingId === booking.id &&
                        r.authorUid === userProfile.uid
                    );
                    const canEditExistingReview =
                      Boolean(existingReview) &&
                      canEditReviewWithin24h(existingReview!);
                    const bookingDispute = disputes.find(
                      (d) => d.bookingId === booking.id
                    );
                    const canCancel =
                      isRenter && canRenterCancelBooking(booking.status);
                    const canDispute =
                      canOpenBookingDispute(booking.status) && !bookingDispute;
                    const isConfirmingCancel =
                      cancellingBookingId === booking.id;
                    const history = booking.statusHistory ?? [];
                    const isTimelineExpanded =
                      expandedTimelineId === booking.id;

                    return (
                      <li key={booking.id} className="p-5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono text-xs font-bold text-[#14907f] dark:text-[#dbff00]">
                              {booking.referenceCode || booking.id}
                            </span>
                            <div className="text-xs font-mono text-[#102c40]/75 dark:text-[#f7fafc]/75 mt-0.5 tabular-nums">
                              {booking.startDate} → {endDate} ·{' '}
                              {t.admin.bookings.daysShort(booking.rentalDays)} ·{' '}
                              {booking.city}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {bookingDispute && (
                              <span className="kril-mono-label font-bold px-2 py-0.5 rounded-[6px] bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-500/40 whitespace-nowrap">
                                {t.disputes.alreadyOpenBadge} ·{' '}
                                {t.disputes.statusLabels[bookingDispute.status]}
                              </span>
                            )}
                            <span className="kril-mono-label font-bold px-2.5 py-0.5 rounded-[6px] border border-[#102c40]/15 dark:border-[#dbff00]/40 bg-white/80 dark:bg-[#071520] text-[#102c40] dark:text-[#dbff00] whitespace-nowrap">
                              {STATUS_LABELS[booking.status][language]}
                            </span>
                          </div>
                        </div>

                        <ul className="text-xs text-[#102c40]/85 dark:text-[#f7fafc]/85 space-y-0.5">
                          {booking.items.map((line) => (
                            <li key={line.equipmentId}>
                              <span className="font-mono font-bold text-[#14907f] dark:text-[#dbff00]">
                                {line.quantity}×
                              </span>{' '}
                              {line.title}
                            </li>
                          ))}
                        </ul>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums pt-1 border-t border-[#102c40]/8 dark:border-white/8">
                          <div className="flex flex-wrap items-center gap-2 text-[#102c40]/65 dark:text-[#f7fafc]/65">
                            <span>
                              {t.admin.bookings.cautionShort}:{' '}
                              {formatMad(booking.totalCautionMad)}
                            </span>
                            {booking.cautionStatus && (
                              <span className="px-2 py-0.5 rounded-[6px] bg-[#102c40]/8 dark:bg-white/10 text-[#102c40] dark:text-[#f7fafc]">
                                {CAUTION_STATUS_LABELS[booking.cautionStatus][language]}
                              </span>
                            )}
                            {booking.paymentStatus && (
                              <span className="px-2 py-0.5 rounded-[6px] bg-[#14907f]/12 dark:bg-[#dbff00]/12 text-[#14907f] dark:text-[#dbff00]">
                                {PAYMENT_STATUS_LABELS[booking.paymentStatus][language]}
                                {booking.paymentLast4 ? ` •••• ${booking.paymentLast4}` : ''}
                              </span>
                            )}
                          </div>
                          <span className="font-bold text-sm text-[#102c40] dark:text-[#f7fafc]">
                            {formatMad(booking.rentalSubtotalMad)}
                          </span>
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
                                {t.account.timelineTitle} ({history.length})
                              </span>
                            </button>
                            {isTimelineExpanded && (
                              <ul className="mt-2 ps-3 border-s-2 border-[#14907f]/35 dark:border-[#dbff00]/35 space-y-1.5 text-[11px]">
                                {history.map((entry, idx) => (
                                  <li
                                    key={`${booking.id}-hist-${idx}`}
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

                        {isConfirmingCancel && (
                          <div className="p-3 rounded-[14px] bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/40 space-y-2">
                            <div className="text-xs font-bold text-rose-900 dark:text-rose-200">
                              {t.account.cancelConfirmTitle}
                            </div>
                            <input
                              type="text"
                              value={cancelReason}
                              onChange={(e) => setCancelReason(e.target.value)}
                              placeholder={t.account.cancelReasonPlaceholder}
                              className="w-full px-3 py-1.5 text-xs rounded-[10px] border border-rose-200 dark:border-rose-500/40 bg-white dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={submittingCancel}
                                onClick={() => void handleConfirmBookingCancel(booking.id)}
                                className="px-3 py-1.5 rounded-[10px] bg-rose-600 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                              >
                                {t.account.cancelConfirmAction}
                              </button>
                              <button
                                type="button"
                                disabled={submittingCancel}
                                onClick={() => {
                                  setCancellingBookingId(null);
                                  setCancelReason('');
                                }}
                                className="px-3 py-1.5 rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-xs font-bold cursor-pointer"
                              >
                                {t.account.cancelBtn}
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => onOpenChat(booking)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#14907f]/35 dark:border-[#dbff00]/35 bg-[#14907f]/8 dark:bg-[#dbff00]/10 text-[#102c40] dark:text-[#dbff00] text-xs font-bold hover:bg-[#14907f]/15 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.account.openChatBtn}</span>
                          </button>

                          {onOpenContract && (
                            <button
                              type="button"
                              onClick={() => onOpenContract(booking)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] text-xs font-bold hover:bg-[#102c40]/5 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.account.printContractBtn}</span>
                            </button>
                          )}

                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-emerald-600/12 border border-emerald-600/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-600/20"
                            >
                              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.account.whatsappContactBtn}</span>
                            </a>
                          )}

                          {canCancel && !isConfirmingCancel && (
                            <button
                              type="button"
                              onClick={() => {
                                setCancellingBookingId(booking.id);
                                setCancelReason('');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.account.cancelBookingBtn}</span>
                            </button>
                          )}

                          {canDispute && (
                            <button
                              type="button"
                              onClick={() => onOpenDispute(booking)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200 text-xs font-bold hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.account.openDisputeBtn}</span>
                            </button>
                          )}

                          {booking.status === 'Terminée' && isRenter && (
                            existingReview ? (
                              canEditExistingReview ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenReviewModal(booking, existingReview)}
                                  title={t.account.reviewEditWindowHint}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#102c40]/8 dark:bg-white/10 text-xs font-bold text-[#14907f] dark:text-[#dbff00] hover:bg-[#dbff00]/25 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{t.account.editReviewBtn}</span>
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#102c40]/8 dark:bg-white/10 text-xs font-semibold text-[#14907f] dark:text-[#dbff00]">
                                  <Star className="w-3.5 h-3.5 fill-current" />
                                  {t.account.reviewedBadge}
                                </span>
                              )
                            ) : (
                              <button
                                type="button"
                                onClick={() => onOpenReviewModal(booking)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#dbff00] text-[#102c40] text-xs font-bold cursor-pointer"
                              >
                                <Star className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.account.leaveReviewBtn}</span>
                              </button>
                            )
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Notification Preferences & Blocked Users */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <section className="kril-glass rounded-[24px] p-6 space-y-4 kril-shadow-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-[12px] bg-[#102c40] text-[#dbff00] flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
                    {t.account.notificationPrefsTitle}
                  </h2>
                </div>
                {prefsSaved && (
                  <span className="text-[11px] font-bold text-[#14907f] dark:text-[#dbff00]">
                    {t.account.notifPrefs.savedToast}
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                {(
                  ['inApp', 'email', 'bookingUpdates', 'messages'] as (keyof NotificationPrefs)[]
                ).map((prefKey) => {
                  const enabled = activePrefs[prefKey];
                  return (
                    <label
                      key={prefKey}
                      className="flex items-center justify-between gap-3 p-3 rounded-[14px] bg-[#f7fafc]/80 dark:bg-[#071520]/80 border border-[#102c40]/10 dark:border-white/10 cursor-pointer"
                    >
                      <span className="text-xs font-semibold text-[#102c40] dark:text-[#f7fafc]">
                        {t.account.notifPrefs[prefKey]}
                      </span>
                      <input
                        type="checkbox"
                        disabled={savingPrefs}
                        checked={enabled}
                        onChange={() => void handleTogglePref(prefKey)}
                        className="w-4 h-4 accent-[#14907f] dark:accent-[#dbff00] cursor-pointer"
                      />
                    </label>
                  );
                })}
              </div>
            </section>

            <section className="kril-glass rounded-[24px] p-6 space-y-4 kril-shadow-1">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-[12px] bg-[#102c40] text-rose-300 flex items-center justify-center shrink-0">
                  <Ban className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
                  {t.account.blockedUsersTitle} ({blockedUids.length})
                </h2>
              </div>

              {blockedUids.length === 0 ? (
                <p className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65">
                  {t.account.noBlockedUsers}
                </p>
              ) : (
                <ul className="space-y-2">
                  {blockedUids.map((blockedUid) => {
                    const matchedUser = knownUsers.find(
                      (u) => u.uid === blockedUid
                    );
                    return (
                      <li
                        key={blockedUid}
                        className="flex items-center justify-between gap-3 p-3 rounded-[14px] bg-[#f7fafc]/80 dark:bg-[#071520]/80 border border-[#102c40]/10 dark:border-white/10"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc] truncate">
                            {matchedUser
                              ? getPersonName(matchedUser.displayName)
                              : blockedUid}
                          </div>
                          <div className="text-[11px] font-mono text-[#102c40]/55 dark:text-[#f7fafc]/55 truncate">
                            {blockedUid}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void onUnblockUser(blockedUid)}
                          className="px-3 py-1.5 rounded-[10px] bg-[#102c40] text-[#dbff00] text-xs font-bold shrink-0 cursor-pointer"
                        >
                          {t.account.unblockBtn}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </motion.div>
  );
}
