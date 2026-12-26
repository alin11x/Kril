import { DEMO_ACCOUNTS, isFirebaseCredentialNotFoundCode, type DemoAccountKind } from './data/demoAccounts';
import { clientEnv } from './lib/env';
import { LITE_MODE } from './lib/lite';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { MotionConfig } from 'motion/react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import {
  haversineDistanceKm,
  resolveCityCoordinates,
  type CityCoordinates,
} from './data/cityCoordinates';
import {
  CATEGORIES,
  INITIAL_BOOKINGS,
  INITIAL_CITIES,
  INITIAL_EQUIPMENT,
} from './data/mockData';
import {
  COPY,
  getEquipmentTitle,
  getPersonName,
  STATUS_LABELS,
} from './i18n/translations';
import { computeEndDate, getTodayDateString } from './lib/availability';
import {
  calculateBookingPricing,
  clampRentalDays,
  generateBookingReference,
} from './lib/pricing';
import { MAX_LISTING_PHOTOS } from './lib/photoStore';
import { matchesEquipmentSearch } from './lib/search';
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
  resolveEffectiveRole,
  testFirestoreConnection,
} from './lib/firebase';
import { uploadResizedPhoto } from './lib/imageUpload';
import {
  appendStatusHistory,
  computeEquipmentRatingAggregate,
  getBookingOtherParticipantUid,
  isTerminalBookingStatus,
  resolveRefundPaymentStatus,
} from './lib/bookingLifecycle';
import {
  addCityToFirestore,
  createAtomicBooking,
  createAuditLogInFirestore,
  createContactMessageInFirestore,
  createDisputeInFirestore,
  createEquipmentListing,
  createNotificationInFirestore,
  createReportInFirestore,
  createReviewInFirestore,
  deleteContactMessageInFirestore,
  deleteEquipmentListing,
  ensureUserProfile,
  incrementEquipmentViewCountInFirestore,
  lookupUserByEmailOrUid,
  markAllNotificationsReadInFirestore,
  markNotificationReadInFirestore,
  migrateBookingOnRead,
  normalizeCityLabel,
  reviewCinVerificationInFirestore,
  seedInitialCatalogAndCities,
  sendBookingChatMessageInFirestore,
  submitCinVerificationInFirestore,
  subscribeToAllUsers,
  subscribeToAuditLogs,
  subscribeToBookingChat,
  subscribeToBookings,
  subscribeToCities,
  subscribeToContactMessages,
  subscribeToDisputes,
  subscribeToEquipment,
  subscribeToFavorites,
  subscribeToNotifications,
  subscribeToReports,
  subscribeToReviews,
  subscribeToUserProfile,
  subscribeToVerifications,
  subscribeToVerifiedOwners,
  syncEquipmentPhotosInFirestore,
  syncEquipmentRatingInFirestore,
  syncGuestFavoritesToFirestore,
  toggleEquipmentPauseInFirestore,
  toggleFavoriteInFirestore,
  translateConditionToDarija,
  updateBlockedUsersInFirestore,
  updateBookingCautionInFirestore,
  updateBookingStatusInFirestore,
  updateContactMessageStatusInFirestore,
  updateDisputeInFirestore,
  updateEquipmentFields,
  updateReportStatusInFirestore,
  updateReviewInFirestore,
  updateUserBanInFirestore,
  updateUserNotificationPrefsInFirestore,
  updateUserPhoneInFirestore,
  updateUserRoleInFirestore,
  type CreateEquipmentInput,
} from './lib/krilService';
import { dispatchTransactionalEmail } from './lib/notifyClient';
import { getPaymentProvider } from './lib/payment';
import type {
  AdminNavigationIntent,
  AppNotification,
  AppView,
  AuditLogRecord,
  Booking,
  BookingStatus,
  CartItem,
  CategoryId,
  CautionStatus,
  ChatMessage,
  CityRecord,
  ContactMessageRecord,
  DisputeRecord,
  EquipmentItem,
  Language,
  MoroccanCity,
  NotificationPrefs,
  ReportRecord,
  Review,
  SortOption,
  ThemeMode,
  UserProfile,
  UserRole,
  VerificationRequest,
  IdentityDocumentType,
} from './types';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { CategoriesShowcase } from './components/CategoriesShowcase';
import { CatalogSection } from './components/CatalogSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { TrustSafetySection } from './components/TrustSafetySection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { FaqSection } from './components/FaqSection';
import { type BookingSubmitPayload } from './components/RentalCartDrawer';
import { type AuthGateContext } from './components/AuthModal';
import { SeoHeadManager } from './components/SeoHeadManager';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { BrandIntroDock } from './components/BrandIntroDock';
import { LiquidBackground } from './components/LiquidBackground';
import { GlobalEnhancements } from './components/GlobalEnhancements';
import { OfflineStatusBanner } from './components/OfflineStatusBanner';

const ItemDetailModal = lazy(() =>
  import('./components/ItemDetailModal').then((m) => ({
    default: m.ItemDetailModal,
  }))
);
const RentalCartDrawer = lazy(() =>
  import('./components/RentalCartDrawer').then((m) => ({
    default: m.RentalCartDrawer,
  }))
);
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);
const FounderDashboard = lazy(() =>
  import('./components/FounderDashboard').then((m) => ({
    default: m.FounderDashboard,
  }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const ListEquipmentModal = lazy(() =>
  import('./components/ListEquipmentModal').then((m) => ({
    default: m.ListEquipmentModal,
  }))
);
const AccountView = lazy(() =>
  import('./components/AccountView').then((m) => ({ default: m.AccountView }))
);
const OwnerDashboard = lazy(() =>
  import('./components/OwnerDashboard').then((m) => ({
    default: m.OwnerDashboard,
  }))
);
const ReviewModal = lazy(() =>
  import('./components/ReviewModal').then((m) => ({ default: m.ReviewModal }))
);
const LegalPagesView = lazy(() =>
  import('./components/LegalPagesView').then((m) => ({
    default: m.LegalPagesView,
  }))
);
const FavoritesView = lazy(() =>
  import('./components/FavoritesView').then((m) => ({
    default: m.FavoritesView,
  }))
);
const PrintableContractModal = lazy(() =>
  import('./components/PrintableContractModal').then((m) => ({
    default: m.PrintableContractModal,
  }))
);
const ReportListingModal = lazy(() =>
  import('./components/ReportListingModal').then((m) => ({
    default: m.ReportListingModal,
  }))
);
const BookingChatDrawer = lazy(() =>
  import('./components/BookingChatDrawer').then((m) => ({
    default: m.BookingChatDrawer,
  }))
);
const DisputeModal = lazy(() =>
  import('./components/DisputeModal').then((m) => ({
    default: m.DisputeModal,
  }))
);
const BrandSheet = lazy(() =>
  import('./components/brand/BrandSheet').then((m) => ({
    default: m.BrandSheet,
  }))
);
const GuideView = lazy(() =>
  import('./components/GuideView').then((m) => ({ default: m.GuideView }))
);
const HealthCheckView = lazy(() =>
  import('./components/HealthCheckView').then((m) => ({
    default: m.HealthCheckView,
  }))
);
const AssistantDrawer = lazy(() =>
  import('./components/AssistantDrawer').then((m) => ({
    default: m.AssistantDrawer,
  }))
);

const Scene3D = lazy(async () => {
  try {
    return await import('./components/three/Scene3D');
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 450));
    try {
      return await import('./components/three/Scene3D');
    } catch (err) {
      console.warn('3D decorative background skipped:', err);
      return { default: () => <></> };
    }
  }
});
const TypographyComparisonView = lazy(
  () => import('./components/TypographyComparisonView')
);
const LogoPreviewView = lazy(() =>
  import('./components/brand/LogoPreviewView').then((m) => ({
    default: m.LogoPreviewView,
  }))
);

const VALID_SORTS = new Set<SortOption>([
  'featured',
  'price-asc',
  'price-desc',
  'stock-desc',
  'distance-asc',
  'rating-desc',
]);

function readUrlParam(key: string): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get(key) ?? '';
}

function readInitialCategoryParam(): CategoryId | 'ALL' {
  const raw = readUrlParam('cat');
  if (!raw || raw === 'ALL') return 'ALL';
  return CATEGORIES.includes(raw as CategoryId) ? (raw as CategoryId) : 'ALL';
}

function readInitialSortParam(): SortOption {
  const raw = readUrlParam('sort') as SortOption;
  return VALID_SORTS.has(raw) ? raw : 'featured';
}

const BOOKMARKABLE_VIEWS = new Set<AppView>([
  'marketplace',
  'favorites',
  'account',
  'owner-dashboard',
  'admin',
  'founder',
  'cgu',
  'privacy',
  'legal',
  'contact',
]);

function readInitialViewParam(): AppView {
  const raw = readUrlParam('view') as AppView;
  return BOOKMARKABLE_VIEWS.has(raw) ? raw : 'marketplace';
}

const THEME_STORAGE_KEY = 'kril-theme-mode';
const FAVORITES_STORAGE_KEY = 'kril-favorites';

function getInitialTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

function getStoredGuestFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveGuestFavorites(ids: string[]) {
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage access errors
  }
}

function shouldPlayBrandIntro(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

type PendingAuthAction =
  | null
  | { type: 'open-list-modal' }
  | { type: 'submit-booking'; payload: BookingSubmitPayload };

const INITIAL_PREVIEW_USERS: UserProfile[] = [
  {
    uid: 'preview-founder-local',
    displayName: 'Karim El Fassi',
    email: 'founder@kril.ma',
    city: 'Casablanca',
    role: 'founder',
    isVerified: true,
    verificationStatus: 'verified',
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
  {
    uid: 'preview-admin-local',
    displayName: 'Nadia Tazi',
    email: 'admin@kril.ma',
    city: 'Rabat',
    role: 'admin',
    isVerified: true,
    verificationStatus: 'verified',
    createdAt: '2026-01-15T10:30:00.000Z',
    updatedAt: '2026-01-15T10:30:00.000Z',
  },
  {
    uid: 'preview-owner-salma',
    displayName: 'Salma El Idrissi',
    email: 'salma@example.ma',
    city: 'Casablanca',
    role: 'user',
    phone: '+212661234567',
    isVerified: true,
    verificationStatus: 'verified',
    createdAt: '2026-02-01T14:00:00.000Z',
    updatedAt: '2026-02-01T14:00:00.000Z',
  },
  {
    uid: 'preview-owner-amine',
    displayName: 'Amine Berrada',
    email: 'amine@example.ma',
    city: 'Tanger',
    role: 'user',
    phone: '+212662345678',
    isVerified: false,
    verificationStatus: 'none',
    createdAt: '2026-02-12T16:15:00.000Z',
    updatedAt: '2026-02-12T16:15:00.000Z',
  },
  {
    uid: 'preview-owner-yassine',
    displayName: 'Yassine Bennani',
    email: 'yassine@example.ma',
    city: 'Tétouan',
    role: 'user',
    phone: '+212663456789',
    isVerified: true,
    verificationStatus: 'verified',
    createdAt: '2026-03-01T11:20:00.000Z',
    updatedAt: '2026-03-01T11:20:00.000Z',
  },
];

function buildStatusNotificationContent(
  bookingId: string,
  nextStatus: BookingStatus
): {
  type: AppNotification['type'];
  titleFr: string;
  titleDarija: string;
  bodyFr: string;
  bodyDarija: string;
} {
  switch (nextStatus) {
    case 'Confirmée':
      return {
        type: 'booking_confirmed',
        titleFr: `Réservation ${bookingId} confirmée`,
        titleDarija: `الطلب ${bookingId} تأكد`,
        bodyFr:
          'Le propriétaire a confirmé votre réservation. Le contact WhatsApp est désormais disponible dans votre compte.',
        bodyDarija:
          'المالك أكد الطلب ديالك. تقدر دابا تتواصل معاه فـ WhatsApp من الحساب ديالك.',
      };
    case 'Refusée':
      return {
        type: 'booking_declined',
        titleFr: `Réservation ${bookingId} refusée`,
        titleDarija: `الطلب ${bookingId} ترفض`,
        bodyFr:
          'Le propriétaire n’est pas disponible sur ces dates. Explorez d’autres équipements similaires sur KriL.',
        bodyDarija:
          'المالك ما متوفرش فهاد التواريخ. تقدر تختار ماتريال آخر مشابه فـ KriL.',
      };
    case 'Annulée':
      return {
        type: 'booking_cancelled',
        titleFr: `Réservation ${bookingId} annulée`,
        titleDarija: `الطلب ${bookingId} تلغى`,
        bodyFr:
          'Cette réservation a été annulée. Tout paiement anticipé enregistré a été basculé en remboursement.',
        bodyDarija:
          'هاد الطلب تلغى. إلى كان شي أداء مسبق راه تحول لحالة الإرجاع.',
      };
    case 'En cours (remise faite)':
    case 'Remise':
      return {
        type: 'booking_handed_over',
        titleFr: `Matériel remis (${bookingId})`,
        titleDarija: `تم تسليم الماتريال (${bookingId})`,
        bodyFr:
          'La remise du matériel a été enregistrée. Profitez bien de votre location.',
        bodyDarija: 'تسجل تسليم الماتريال. بالصحة والراحة وكراء موفق.',
      };
    case 'Terminée':
      return {
        type: 'booking_completed',
        titleFr: `Location terminée (${bookingId})`,
        titleDarija: `سالات عملية الكراء (${bookingId})`,
        bodyFr:
          'Votre location est clôturée ! Vous pouvez maintenant laisser un avis vérifié depuis votre compte.',
        bodyDarija:
          'الكراء تسد! تقدر دابا تخلي التقييم ديالك من صفحة الحساب ديالي.',
      };
    default:
      return {
        type: 'booking_verify',
        titleFr: `Mise à jour réservation ${bookingId}`,
        titleDarija: `تحديث الطلب ${bookingId}`,
        bodyFr: `Le statut de votre réservation est passé à « ${nextStatus} ».`,
        bodyDarija: `حالة الطلب ديالك ولات « ${nextStatus} ».`,
      };
  }
}

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const stored = window.localStorage.getItem('kril-language');
      if (stored === 'fr' || stored === 'en' || stored === 'darija') return stored;
    } catch {
      // storage unavailable
    }
    return 'fr';
  });
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeView, setActiveView] = useState<AppView>(readInitialViewParam);
  const [adminIntent, setAdminIntent] = useState<AdminNavigationIntent | null>(null);
  const [showBrandSheet, setShowBrandSheet] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('brand') === '1';
  });
  const [showHealthCheck, setShowHealthCheck] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('health') === '1';
  });
  const [showGuide, setShowGuide] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('guide') === '1';
  });
  const [showTypographyLab, setShowTypographyLab] = useState<boolean>(() => {
    if (!import.meta.env.DEV || typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('typography') === '1';
  });
  const [showLogoPreview, setShowLogoPreview] = useState<boolean>(() => {
    if (!import.meta.env.DEV || typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('logo') === '1';
  });
  const [introActive, setIntroActive] = useState<boolean>(
    () =>
      !showBrandSheet &&
      !showHealthCheck &&
      !showGuide &&
      !showTypographyLab &&
      !showLogoPreview &&
      shouldPlayBrandIntro()
  );
  const [brandDocked, setBrandDocked] = useState<boolean>(
    () =>
      showBrandSheet ||
      showHealthCheck ||
      showGuide ||
      showTypographyLab ||
      showLogoPreview ||
      !shouldPlayBrandIntro()
  );

  const handleExitBrandSheet = useCallback(() => {
    setShowBrandSheet(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('brand');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const handleExitGuide = useCallback(() => {
    setShowGuide(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('guide');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const handleExitHealthCheck = useCallback(() => {
    setShowHealthCheck(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('health');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const handleExitTypographyLab = useCallback(() => {
    setShowTypographyLab(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('typography');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const handleExitLogoPreview = useCallback(() => {
    setShowLogoPreview(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('logo');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const handleIntroDockStart = useCallback(() => {
    setBrandDocked(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setBrandDocked(true);
    setIntroActive(false);
  }, []);

  // Firebase / Preview State
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authEmailVerified, setAuthEmailVerified] = useState<boolean | null>(
    null
  );
  const [localPreviewRole, setLocalPreviewRole] = useState<UserRole | null>(null);
  const [firestoreUsers, setFirestoreUsers] = useState<UserProfile[]>([]);
  const [previewUsers, setPreviewUsers] = useState<UserProfile[]>(
    INITIAL_PREVIEW_USERS
  );
  const [previewBannerDismissed, setPreviewBannerDismissed] = useState(false);
  const [firebaseNotice, setFirebaseNotice] = useState<string | null>(null);
  const [firestoreReady, setFirestoreReady] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const effectiveRole: UserRole | 'guest' = useMemo(() => {
    if (isFirebaseConfigured) {
      return resolveEffectiveRole(userProfile, {
        emailVerified: authEmailVerified,
      });
    }
    if (localPreviewRole) {
      return localPreviewRole;
    }
    return resolveEffectiveRole(userProfile);
  }, [userProfile, authEmailVerified, localPreviewRole]);

  // Core Marketplace & Operations State
  const [equipment, setEquipment] = useState<EquipmentItem[]>(
    isFirebaseConfigured ? [] : INITIAL_EQUIPMENT
  );
  const [bookings, setBookings] = useState<Booking[]>(() =>
    isFirebaseConfigured ? [] : INITIAL_BOOKINGS.map(migrateBookingOnRead)
  );
  const [cityRecords, setCityRecords] = useState<CityRecord[]>([]);
  const [localCities, setLocalCities] = useState<string[]>(INITIAL_CITIES);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [rentalDays, setRentalDays] = useState<number>(2);
  const [preferredStartDate, setPreferredStartDate] = useState<string>('');

  // Extended Production Features State
  const [reviews, setReviews] = useState<Review[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [guestFavoriteIds, setGuestFavoriteIds] = useState<string[]>(
    getStoredGuestFavorites
  );
  const [firestoreFavoriteIds, setFirestoreFavoriteIds] = useState<string[]>([]);
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [verifiedOwnerIds, setVerifiedOwnerIds] = useState<Set<string>>(
    () =>
      new Set(
        isFirebaseConfigured
          ? []
          : INITIAL_PREVIEW_USERS.filter((u) => u.isVerified).map((u) => u.uid)
      )
  );
  const [userGeoCoords, setUserGeoCoords] = useState<CityCoordinates | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [reviewModalBooking, setReviewModalBooking] = useState<Booking | null>(
    null
  );
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [disputeBooking, setDisputeBooking] = useState<Booking | null>(null);
  const [disputeSubmitting, setDisputeSubmitting] = useState(false);
  const [chatBooking, setChatBooking] = useState<Booking | null>(null);
  const [liveChatMessages, setLiveChatMessages] = useState<ChatMessage[]>([]);
  const [previewChatMessages, setPreviewChatMessages] = useState<
    Record<string, ChatMessage[]>
  >({});

  // Async action states
  const [seedingCatalog, setSeedingCatalog] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Filters & UI Overlays (URL-synced on mount)
  const [searchQuery, setSearchQuery] = useState<string>(() => readUrlParam('q'));
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'ALL'>(
    readInitialCategoryParam
  );
  const [selectedCity, setSelectedCity] = useState<MoroccanCity | 'ALL'>(
    () => readUrlParam('city') || 'ALL'
  );
  const [sortOption, setSortOption] = useState<SortOption>(readInitialSortParam);
  const [availableOnly, setAvailableOnly] = useState<boolean>(false);
  const [maxPriceMad, setMaxPriceMad] = useState<number | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(
    () => readUrlParam('item') || null
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authGateContext, setAuthGateContext] =
    useState<AuthGateContext>('default');
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] =
    useState<EquipmentItem | null>(null);
  const [contractBooking, setContractBooking] = useState<Booking | null>(null);
  const [reportingItem, setReportingItem] = useState<EquipmentItem | null>(null);
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [pendingOwnerCartSwap, setPendingOwnerCartSwap] = useState<{
    item: EquipmentItem;
    quantity: number;
  } | null>(null);
  const [lastConfirmedBooking, setLastConfirmedBooking] = useState<Booking | null>(
    null
  );
  const [pendingAuthAction, setPendingAuthAction] =
    useState<PendingAuthAction>(null);

  const pendingSignupOverridesRef = useRef<
    { displayName?: string; city?: string } | undefined
  >(undefined);
  const viewedEquipmentIdsRef = useRef<Set<string>>(new Set());

  const t = COPY[language];

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.dir = language === 'darija' ? 'rtl' : 'ltr';
    root.lang = language === 'darija' ? 'ar' : language;
    try {
      window.localStorage.setItem('kril-language', language);
    } catch {
      // storage unavailable
    }
  }, [language]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Sync URL query params for shareable search/filters/item links without clobbering ?brand=1 or ?health=1
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);

    if (searchQuery.trim()) url.searchParams.set('q', searchQuery.trim());
    else url.searchParams.delete('q');

    if (selectedCategory !== 'ALL') url.searchParams.set('cat', selectedCategory);
    else url.searchParams.delete('cat');

    if (selectedCity !== 'ALL') url.searchParams.set('city', selectedCity);
    else url.searchParams.delete('city');

    if (sortOption !== 'featured') url.searchParams.set('sort', sortOption);
    else url.searchParams.delete('sort');

    if (selectedItemId) url.searchParams.set('item', selectedItemId);
    else url.searchParams.delete('item');

    if (activeView !== 'marketplace') url.searchParams.set('view', activeView);
    else url.searchParams.delete('view');

    window.history.replaceState({}, '', url.toString());
  }, [activeView, searchQuery, selectedCategory, selectedCity, sortOption, selectedItemId]);

  // Verify Firestore availability before opening onSnapshot watch streams
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setFirestoreReady(false);
      return;
    }

    let cancelled = false;
    void testFirestoreConnection().then((res) => {
      if (cancelled) return;
      if (res.ok) {
        setFirestoreReady(true);
        return;
      }
      setFirestoreReady(false);
      if (res.offlineError) {
        setFirebaseNotice(
          res.reason === 'service_disabled' ||
            res.reason === 'database_not_found'
            ? 'SERVICE_DISABLED_FIRESTORE'
            : 'OFFLINE_FIRESTORE'
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Firebase Auth listener + public Firestore subscriptions (gated on firestoreReady)
  useEffect(() => {
    if (!isFirebaseConfigured || !firestoreReady || !auth) return;

    const unsubEquipment = subscribeToEquipment(
      (items) => setEquipment(items),
      (err) => setFirebaseNotice(`${err.message} [Equipment]`)
    );

    const unsubCities = subscribeToCities(
      (records) => setCityRecords(records),
      (err) => setFirebaseNotice(`${err.message} [Cities]`)
    );

    const unsubReviews = subscribeToReviews(
      (list) => setReviews(list),
      (err) => setFirebaseNotice(`${err.message} [Reviews]`)
    );

    const unsubVerifiedOwners = subscribeToVerifiedOwners(
      (set) => setVerifiedOwnerIds(set),
      (err) => setFirebaseNotice(`${err.message} [VerifiedOwners]`)
    );

    let unsubProfile: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!firebaseUser) {
        setUserProfile(null);
        setAuthEmailVerified(null);
        setBookings([]);
        setNotifications([]);
        setDisputes([]);
        setLiveChatMessages([]);
        setChatBooking(null);
        setFirestoreFavoriteIds([]);
        return;
      }

      setAuthEmailVerified(firebaseUser.emailVerified);

      try {
        const overrides = pendingSignupOverridesRef.current;
        pendingSignupOverridesRef.current = undefined;
        const ensured = await ensureUserProfile(firebaseUser, overrides);
        setUserProfile(ensured);

        const storedGuest = getStoredGuestFavorites();
        if (storedGuest.length > 0) {
          await syncGuestFavoritesToFirestore(firebaseUser.uid, storedGuest);
        }

        unsubProfile = subscribeToUserProfile(
          firebaseUser.uid,
          (liveProfile) => {
            if (liveProfile) {
              setUserProfile(liveProfile);
            }
          },
          (err) => {
            setFirebaseNotice(err.message);
          }
        );
      } catch (err) {
        setFirebaseNotice(err instanceof Error ? err.message : String(err));
      }
    });

    return () => {
      unsubEquipment();
      unsubCities();
      unsubReviews();
      unsubVerifiedOwners();
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, [firestoreReady]);

  // Firestore Bookings, Notifications, Favorites & Disputes scoped to signed-in user
  useEffect(() => {
    if (!isFirebaseConfigured || !firestoreReady || !userProfile) return;
    const canViewAll =
      effectiveRole === 'admin' || effectiveRole === 'founder';

    const unsubBookings = subscribeToBookings(
      userProfile.uid,
      canViewAll,
      (list) => setBookings(list),
      (err) => setFirebaseNotice(`${err.message} [Bookings]`)
    );

    const unsubNotifs = subscribeToNotifications(
      userProfile.uid,
      (list) => setNotifications(list),
      (err) => setFirebaseNotice(`${err.message} [Notifications]`)
    );

    const unsubFavs = subscribeToFavorites(
      userProfile.uid,
      (ids) => setFirestoreFavoriteIds(ids),
      (err) => setFirebaseNotice(`${err.message} [Favorites]`)
    );

    const unsubDisputes = subscribeToDisputes(
      userProfile.uid,
      canViewAll,
      (list) => setDisputes(list),
      (err) => setFirebaseNotice(`${err.message} [Disputes]`)
    );

    return () => {
      unsubBookings();
      unsubNotifs();
      unsubFavs();
      unsubDisputes();
    };
  }, [userProfile, effectiveRole, firestoreReady]);

  // Real-time Booking Chat subscription for the open drawer
  useEffect(() => {
    if (!isFirebaseConfigured || !firestoreReady || !chatBooking?.id) {
      setLiveChatMessages([]);
      return;
    }
    const unsubChat = subscribeToBookingChat(
      chatBooking.id,
      (list) => setLiveChatMessages(list),
      (err) => setFirebaseNotice(`${err.message} [BookingChat]`)
    );
    return () => unsubChat();
  }, [chatBooking?.id, firestoreReady]);

  // Increment equipment view count once per opened item per session
  useEffect(() => {
    if (!selectedItemId) return;
    if (viewedEquipmentIdsRef.current.has(selectedItemId)) return;
    viewedEquipmentIdsRef.current.add(selectedItemId);

    if (isFirebaseConfigured) {
      if (firestoreReady) {
        void incrementEquipmentViewCountInFirestore(selectedItemId);
      }
    } else {
      setEquipment((prev) =>
        prev.map((eq) =>
          eq.id === selectedItemId
            ? { ...eq, viewCount: (eq.viewCount ?? 0) + 1 }
            : eq
        )
      );
    }
  }, [selectedItemId, firestoreReady]);

  // A signed-in regular user must not stay parked on a staff-only page (e.g. a stale
  // ?view=admin in the URL): send them back to the marketplace.
  useEffect(() => {
    if (!userProfile) return;
    const isStaff = effectiveRole === 'admin' || effectiveRole === 'founder';
    if (
      (activeView === 'admin' && !isStaff) ||
      (activeView === 'founder' && effectiveRole !== 'founder')
    ) {
      setActiveView('marketplace');
    }
  }, [activeView, effectiveRole, userProfile]);

  // Admin/Founder subscriptions: CIN verifications, users, reports, contact messages, audit logs
  useEffect(() => {
    if (
      !isFirebaseConfigured ||
      !firestoreReady ||
      (effectiveRole !== 'admin' && effectiveRole !== 'founder')
    ) {
      if (isFirebaseConfigured) {
        setVerifications([]);
        setFirestoreUsers([]);
        setReports([]);
        setContactMessages([]);
        setAuditLogs([]);
      }
      return;
    }
    const unsubVerif = subscribeToVerifications(
      (list) => setVerifications(list),
      (err) => setFirebaseNotice(`${err.message} [Verifications]`)
    );
    const unsubUsers = subscribeToAllUsers(
      (list) => setFirestoreUsers(list),
      (err) => setFirebaseNotice(`${err.message} [AllUsers]`)
    );
    const unsubReports = subscribeToReports(
      (list) => setReports(list),
      (err) => setFirebaseNotice(`${err.message} [Reports]`)
    );
    const unsubMessages = subscribeToContactMessages(
      (list) => setContactMessages(list),
      (err) => setFirebaseNotice(`${err.message} [ContactMessages]`)
    );
    const unsubAudit = subscribeToAuditLogs(
      (list) => setAuditLogs(list),
      (err) => setFirebaseNotice(`${err.message} [AuditLogs]`)
    );
    return () => {
      unsubVerif();
      unsubUsers();
      unsubReports();
      unsubMessages();
      unsubAudit();
    };
  }, [effectiveRole, firestoreReady]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const favoriteIds = useMemo(() => {
    if (isFirebaseConfigured && userProfile) {
      return new Set(firestoreFavoriteIds);
    }
    return new Set(guestFavoriteIds);
  }, [userProfile, firestoreFavoriteIds, guestFavoriteIds]);

  const favoriteItems = useMemo(
    () => equipment.filter((item) => favoriteIds.has(item.id)),
    [equipment, favoriteIds]
  );

  // Dynamic cities merged from Firestore cities, equipment, bookings, profile, and defaults
  const allCities = useMemo(() => {
    const map = new Map<string, string>();
    const add = (raw?: string) => {
      if (!raw) return;
      const cleaned = normalizeCityLabel(raw);
      if (!cleaned) return;
      const key = cleaned.toLowerCase();
      if (!map.has(key)) {
        map.set(key, cleaned);
      }
    };

    for (const c of INITIAL_CITIES) add(c);
    for (const c of localCities) add(c);
    for (const record of cityRecords) add(record.name);
    for (const item of equipment) add(item.city);
    for (const booking of bookings) add(booking.city);
    if (userProfile?.city) add(userProfile.city);

    return Array.from(map.values());
  }, [cityRecords, localCities, equipment, bookings, userProfile]);

  const selectedItem = useMemo(
    () => equipment.find((item) => item.id === selectedItemId) ?? null,
    [equipment, selectedItemId]
  );

  const publicEquipment = useMemo(
    () => equipment.filter((item) => !item.isPaused),
    [equipment]
  );

  const filteredEquipment = useMemo(() => {
    const filtered = publicEquipment.filter((item) => {
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
        return false;
      }
      if (
        selectedCity !== 'ALL' &&
        item.city.toLowerCase() !== selectedCity.toLowerCase()
      ) {
        return false;
      }
      if (availableOnly && item.availableUnits <= 0) {
        return false;
      }
      if (maxPriceMad !== null && item.dailyPriceMad > maxPriceMad) {
        return false;
      }
      return matchesEquipmentSearch(item, searchQuery);
    });

    if (sortOption === 'price-asc') {
      return [...filtered].sort((a, b) => a.dailyPriceMad - b.dailyPriceMad);
    }
    if (sortOption === 'price-desc') {
      return [...filtered].sort((a, b) => b.dailyPriceMad - a.dailyPriceMad);
    }
    if (sortOption === 'stock-desc') {
      return [...filtered].sort((a, b) => b.availableUnits - a.availableUnits);
    }
    if (sortOption === 'rating-desc') {
      const ratingStats = new Map<string, { total: number; count: number }>();
      for (const rev of reviews) {
        const entry = ratingStats.get(rev.equipmentId) ?? { total: 0, count: 0 };
        entry.total += rev.itemRating;
        entry.count += 1;
        ratingStats.set(rev.equipmentId, entry);
      }
      return [...filtered].sort((a, b) => {
        const statA = ratingStats.get(a.id);
        const statB = ratingStats.get(b.id);
        const avgA = statA ? statA.total / statA.count : (a.averageRating ?? 0);
        const avgB = statB ? statB.total / statB.count : (b.averageRating ?? 0);
        return avgB - avgA;
      });
    }
    if (sortOption === 'distance-asc' && userGeoCoords) {
      return [...filtered].sort((a, b) => {
        const coordsA = resolveCityCoordinates(a.city);
        const coordsB = resolveCityCoordinates(b.city);
        const distA = coordsA
          ? haversineDistanceKm(userGeoCoords, coordsA)
          : Number.POSITIVE_INFINITY;
        const distB = coordsB
          ? haversineDistanceKm(userGeoCoords, coordsB)
          : Number.POSITIVE_INFINITY;
        return distA - distB;
      });
    }
    return filtered;
  }, [
    publicEquipment,
    reviews,
    searchQuery,
    selectedCategory,
    selectedCity,
    availableOnly,
    maxPriceMad,
    sortOption,
    userGeoCoords,
  ]);

  const totalCartUnits = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const handleNavigateView = (view: AppView, anchorId?: string) => {
    setActiveView(view);
    if (view === 'marketplace' && anchorId) {
      setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenAdminWithIntent = (intent?: AdminNavigationIntent) => {
    if (intent) {
      setAdminIntent(intent);
    }
    handleNavigateView('admin');
  };

  const handleClearAdminIntent = useCallback(() => {
    setAdminIntent(null);
  }, []);

  const handleRequestGeolocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError(t.catalog.nearMeUnsupported);
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserGeoCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setSortOption('distance-asc');
        setGeoLoading(false);
      },
      () => {
        setGeoError(t.catalog.nearMeDenied);
        setGeoLoading(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 }
    );
  }, [t.catalog.nearMeDenied, t.catalog.nearMeUnsupported]);

  const handleToggleFavorite = useCallback(
    (equipmentId: string) => {
      const nextFav = !favoriteIds.has(equipmentId);
      if (isFirebaseConfigured && userProfile) {
        setFirestoreFavoriteIds((prev) =>
          nextFav
            ? Array.from(new Set([...prev, equipmentId]))
            : prev.filter((id) => id !== equipmentId)
        );
        void toggleFavoriteInFirestore(userProfile.uid, equipmentId, nextFav);
        return;
      }

      setGuestFavoriteIds((prev) => {
        const next = nextFav
          ? Array.from(new Set([...prev, equipmentId]))
          : prev.filter((id) => id !== equipmentId);
        saveGuestFavorites(next);
        return next;
      });
    },
    [favoriteIds, userProfile]
  );

  const handleAddToCart = (item: EquipmentItem, quantity: number): boolean => {
    if (item.isPaused) {
      setToastMessage(t.cart.errors.listingPausedError);
      return false;
    }
    if (item.availableUnits <= 0) return false;

    const nextOwner = item.ownerId ?? 'kril-seed';
    const existingWithOwner = cart
      .map((entry) => equipment.find((eq) => eq.id === entry.equipmentId))
      .find((eq): eq is EquipmentItem => Boolean(eq));
    if (existingWithOwner && (existingWithOwner.ownerId ?? 'kril-seed') !== nextOwner) {
      setPendingOwnerCartSwap({ item, quantity });
      return false;
    }

    setLastConfirmedBooking(null);
    setBookingError(null);
    setCart((prev) => {
      const existing = prev.find((entry) => entry.equipmentId === item.id);
      if (existing) {
        const nextQty = Math.min(
          item.availableUnits,
          existing.quantity + quantity
        );
        return prev.map((entry) =>
          entry.equipmentId === item.id ? { ...entry, quantity: nextQty } : entry
        );
      }
      return [
        ...prev,
        {
          equipmentId: item.id,
          quantity: Math.min(item.availableUnits, quantity),
        },
      ];
    });
    return true;
  };

  const handleConfirmOwnerCartSwap = () => {
    if (!pendingOwnerCartSwap) return;
    const { item, quantity } = pendingOwnerCartSwap;
    setLastConfirmedBooking(null);
    setBookingError(null);
    setCart([
      {
        equipmentId: item.id,
        quantity: Math.min(item.availableUnits, quantity),
      },
    ]);
    setPendingOwnerCartSwap(null);
    setIsCartOpen(true);
  };

  const handleQuickAdd = (item: EquipmentItem) => {
    if (handleAddToCart(item, 1)) {
      setIsCartOpen(true);
    }
  };

  const handleUpdateCartQuantity = (equipmentId: string, quantity: number) => {
    const item = equipment.find((eq) => eq.id === equipmentId);
    if (!item) return;
    if (quantity <= 0) {
      setCart((prev) => prev.filter((entry) => entry.equipmentId !== equipmentId));
      return;
    }
    const capped = Math.min(item.availableUnits, quantity);
    setCart((prev) =>
      prev.map((entry) =>
        entry.equipmentId === equipmentId ? { ...entry, quantity: capped } : entry
      )
    );
  };

  const handleRemoveFromCart = (equipmentId: string) => {
    setCart((prev) => prev.filter((entry) => entry.equipmentId !== equipmentId));
  };

  const recordAuditLog = useCallback(
    async (
      action: string,
      targetCollection: string,
      targetId: string,
      summary: string
    ) => {
      if (!userProfile) return;
      if (effectiveRole !== 'admin' && effectiveRole !== 'founder') return;
      try {
        const created = await createAuditLogInFirestore({
          actorUid: userProfile.uid,
          actorEmail: userProfile.email,
          action,
          targetCollection,
          targetId,
          summary,
        });
        if (!isFirebaseConfigured) {
          setAuditLogs((prev) => [created, ...prev]);
        }
      } catch {
        // Non-blocking audit logging
      }
    },
    [effectiveRole, userProfile]
  );

  const dispatchNotification = useCallback(
    async (input: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
      if (!input.recipientUid) return;
      if (isFirebaseConfigured) {
        await createNotificationInFirestore(input);
        return;
      }
      const localNotif: AppNotification = {
        ...input,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        read: false,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => [localNotif, ...prev]);
    },
    []
  );

  const executeBooking = useCallback(
    async (
      payload: BookingSubmitPayload,
      activeUser: UserProfile
    ): Promise<boolean> => {
      if (activeUser.isBanned) {
        setBookingError(t.account.bannedActionBlockedToast);
        return false;
      }
      const validLines = cart
        .map((entry) => {
          const eq = equipment.find((item) => item.id === entry.equipmentId);
          if (!eq) return null;
          const qty = Math.min(entry.quantity, eq.availableUnits);
          if (qty <= 0) return null;
          return {
            equipmentId: eq.id,
            title: eq.title,
            quantity: qty,
            dailyPriceMad: eq.dailyPriceMad,
            cautionMad: eq.cautionMad,
          };
        })
        .filter((line): line is NonNullable<typeof line> => line !== null);

      if (validLines.length === 0) {
        setBookingError(t.cart.errors.emptyCart);
        return false;
      }

      setBookingSubmitting(true);
      setBookingError(null);
      try {
        const safeDays = clampRentalDays(payload.rentalDays);
        const pricing = calculateBookingPricing(validLines, safeDays);
        const provider = getPaymentProvider(payload.paymentMethod);
        const paymentAuth = await provider.authorize({
          amountMad: pricing.rentalSubtotalMad,
          cautionMad: pricing.totalCautionMad,
          bookingRef: `TMP-${Date.now()}`,
          cardLast4: payload.paymentLast4,
        });
        const resolvedLast4 = paymentAuth.paymentLast4 ?? payload.paymentLast4;

        let createdBooking: Booking;

        if (isFirebaseConfigured) {
          createdBooking = await createAtomicBooking(
            {
              ...payload,
              rentalDays: safeDays,
              paymentMethod: paymentAuth.method,
              paymentStatus: paymentAuth.status,
              paymentProvider: paymentAuth.paymentProvider,
              ...(resolvedLast4 ? { paymentLast4: resolvedLast4 } : {}),
            },
            validLines.map((l) => ({
              equipmentId: l.equipmentId,
              quantity: l.quantity,
            })),
            { uid: activeUser.uid, email: activeUser.email },
            bookings
          );
          setCart([]);
          setLastConfirmedBooking(createdBooking);
        } else {
          const ownerIdSet = new Set<string>();
          for (const line of validLines) {
            const matchedEq = equipment.find((e) => e.id === line.equipmentId);
            if (matchedEq?.ownerId) ownerIdSet.add(matchedEq.ownerId);
          }

          const refCode = generateBookingReference();
          const nowIso = new Date().toISOString();
          createdBooking = {
            id: refCode,
            referenceCode: refCode,
            customerUid: activeUser.uid,
            userId: activeUser.uid,
            userEmail: activeUser.email,
            ownerIds: Array.from(ownerIdSet),
            createdAt: nowIso,
            fullName: payload.fullName,
            phone: payload.phone,
            city: payload.city,
            startDate: payload.startDate,
            endDate: computeEndDate(payload.startDate, safeDays),
            rentalDays: safeDays,
            items: pricing.lines,
            rawSubtotalMad: pricing.rawSubtotalMad,
            discountPercent: pricing.discountPercent,
            discountMad: pricing.discountMad,
            rentalSubtotalMad: pricing.rentalSubtotalMad,
            totalCautionMad: pricing.totalCautionMad,
            serviceFeeMad: pricing.serviceFeeMad,
            status: 'En attente',
            statusHistory: [
              {
                status: 'En attente',
                at: nowIso,
                byUid: activeUser.uid,
              },
            ],
            cautionStatus: 'en_attente',
            paymentMethod: paymentAuth.method,
            paymentStatus: paymentAuth.status,
            paymentProvider: paymentAuth.paymentProvider,
            ...(resolvedLast4 ? { paymentLast4: resolvedLast4 } : {}),
          };

          setEquipment((prev) =>
            prev.map((eq) => {
              const rentedLine = validLines.find((l) => l.equipmentId === eq.id);
              if (!rentedLine) return eq;
              return {
                ...eq,
                availableUnits: Math.max(
                  0,
                  eq.availableUnits - rentedLine.quantity
                ),
              };
            })
          );
          setBookings((prev) => [createdBooking, ...prev]);
          setCart([]);
          setLastConfirmedBooking(createdBooking);
        }

        // Notify owners of incoming booking
        for (const ownerUid of createdBooking.ownerIds ?? []) {
          if (ownerUid === activeUser.uid) continue;
          await dispatchNotification({
            recipientUid: ownerUid,
            type: 'booking_created',
            titleFr: `Nouvelle demande (${createdBooking.referenceCode || createdBooking.id})`,
            titleDarija: `طلب كراء جديد (${createdBooking.referenceCode || createdBooking.id})`,
            bodyFr: `${payload.fullName} souhaite louer ${validLines[0]?.title ?? 'votre matériel'} (${safeDays} j).`,
            bodyDarija: `${payload.fullName} بغا يكري ${validLines[0]?.title ?? 'الماتريال ديالك'} (${safeDays} ي).`,
            bookingId: createdBooking.id,
            targetView: 'owner-dashboard',
          });
        }

        if (activeUser.email && activeUser.notificationPrefs?.email !== false) {
          void dispatchTransactionalEmail({
            kind: 'booking_created',
            language,
            toEmail: activeUser.email,
            recipientName: payload.fullName,
            bookingId: createdBooking.id,
            referenceCode: createdBooking.referenceCode || createdBooking.id,
            itemTitle: validLines.map((l) => l.title).join(', '),
            startDate: payload.startDate,
            rentalDays: safeDays,
            totalMad: pricing.rentalSubtotalMad,
            cautionMad: pricing.totalCautionMad,
          });
        }

        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.startsWith('INSUFFICIENT_STOCK:')) {
          const itemName = msg.split(':')[1] ?? '';
          setBookingError(
            language === 'darija'
              ? `الستوك ما بقاش كافي لـ ${itemName}. نقص الكمية وحاول مرة أخرى.`
              : language === 'en' ? `Not enough stock for ${itemName}. Reduce the quantity and try again.` : `Stock insuffisant pour ${itemName}. Ajustez la quantité et réessayez.`
          );
        } else if (msg.startsWith('DATE_OVERLAP:')) {
          const itemName = msg.split(':')[1] ?? '';
          setBookingError(t.cart.errors.dateOverlap(itemName));
        } else if (msg.startsWith('LISTING_PAUSED:')) {
          setBookingError(t.cart.errors.listingPausedError);
        } else if (msg === 'MIXED_OWNERS') {
          setBookingError(t.cart.errors.mixedOwners);
        } else {
          setBookingError(msg);
        }
        return false;
      } finally {
        setBookingSubmitting(false);
      }
    },
    [
      bookings,
      cart,
      dispatchNotification,
      equipment,
      language,
      t.account.bannedActionBlockedToast,
      t.cart.errors,
    ]
  );

  // Resume gated action cleanly once authenticated
  useEffect(() => {
    if (!userProfile || !pendingAuthAction) return;
    const action = pendingAuthAction;
    setPendingAuthAction(null);
    setIsAuthOpen(false);

    if (action.type === 'open-list-modal') {
      setEditingEquipment(null);
      setIsListModalOpen(true);
    } else if (action.type === 'submit-booking') {
      void executeBooking(action.payload, userProfile);
    }
  }, [userProfile, pendingAuthAction, executeBooking]);

  const handleOpenListGear = () => {
    if (!userProfile) {
      setPendingAuthAction({ type: 'open-list-modal' });
      setAuthGateContext('listing');
      setIsAuthOpen(true);
      return;
    }
    if (userProfile.isBanned) {
      setToastMessage(t.account.bannedActionBlockedToast);
      return;
    }
    setEditingEquipment(null);
    setIsListModalOpen(true);
  };

  const handleSubmitBooking = async (
    payload: BookingSubmitPayload
  ): Promise<boolean> => {
    if (!userProfile) {
      setPendingAuthAction({ type: 'submit-booking', payload });
      setAuthGateContext('booking');
      setIsAuthOpen(true);
      return false;
    }
    if (userProfile.isBanned) {
      setBookingError(t.account.bannedActionBlockedToast);
      return false;
    }
    return executeBooking(payload, userProfile);
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    if (isFirebaseConfigured && auth) {
      await signInWithEmailAndPassword(auth, email, password);
      setIsAuthOpen(false);
      return;
    }

    const now = new Date().toISOString();
    const lowered = email.trim().toLowerCase();
    const existingPreview = previewUsers.find(
      (u) => u.email.toLowerCase() === lowered
    );
    const nameGuess =
      existingPreview?.displayName ||
      email.split('@')[0]?.replace(/[._-]+/g, ' ') ||
      'Membre KriL';
    const nextProfile: UserProfile = existingPreview ?? {
      uid: `preview-${lowered}`,
      displayName: nameGuess,
      email: lowered,
      city: allCities[0] ?? 'Casablanca',
      role: localPreviewRole ?? 'user',
      isVerified: false,
      verificationStatus: 'none',
      createdAt: now,
      updatedAt: now,
    };
    const resolved = resolveEffectiveRole(nextProfile);
    const syncedProfile: UserProfile = {
      ...nextProfile,
      role: localPreviewRole ?? (resolved === 'guest' ? 'user' : resolved),
    };
    setPreviewUsers((prev) =>
      prev.some((u) => u.uid === syncedProfile.uid)
        ? prev.map((u) => (u.uid === syncedProfile.uid ? syncedProfile : u))
        : [syncedProfile, ...prev]
    );
    setUserProfile(syncedProfile);
    setIsAuthOpen(false);
  };

  const handleDemoLogin = async (kind: DemoAccountKind) => {
    const account = DEMO_ACCOUNTS[kind];
    try {
      await handleEmailSignIn(account.email, account.password);
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      if (!isFirebaseCredentialNotFoundCode(code)) throw err;
      // First use: create the demo account, then it signs in automatically.
      await handleEmailSignUp({
        displayName: account.displayName,
        email: account.email,
        password: account.password,
        city: account.city,
      });
    }
  };

  const handleEmailSignUp = async (payload: {
    displayName: string;
    email: string;
    password: string;
    city: string;
  }) => {
    const cleanCity = normalizeCityLabel(payload.city);
    if (isFirebaseConfigured && auth) {
      pendingSignupOverridesRef.current = {
        displayName: payload.displayName,
        city: cleanCity,
      };
      const cred = await createUserWithEmailAndPassword(
        auth,
        payload.email,
        payload.password
      );
      await updateProfile(cred.user, { displayName: payload.displayName });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-fatal: user can request another verification email from AccountView
      }
      setAuthEmailVerified(cred.user.emailVerified);
      const ensured = await ensureUserProfile(cred.user, {
        displayName: payload.displayName,
        city: cleanCity,
      });
      await addCityToFirestore(cleanCity, cred.user.uid);
      setUserProfile(ensured);
      setIsAuthOpen(false);
      setToastMessage(t.auth.verificationEmailSentToast);
      return;
    }

    setLocalCities((prev) =>
      prev.some((c) => c.toLowerCase() === cleanCity.toLowerCase())
        ? prev
        : [...prev, cleanCity]
    );
    const now = new Date().toISOString();
    const newProfile: UserProfile = {
      uid: `preview-${Date.now()}`,
      displayName: payload.displayName,
      email: payload.email.trim().toLowerCase(),
      city: cleanCity,
      role: localPreviewRole ?? 'user',
      isVerified: false,
      verificationStatus: 'none',
      createdAt: now,
      updatedAt: now,
    };
    setPreviewUsers((prev) => [newProfile, ...prev]);
    setUserProfile(newProfile);
    setIsAuthOpen(false);
  };

  const handleGoogleSignIn = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) return;
    await signInWithPopup(auth, googleProvider);
    setIsAuthOpen(false);
  };

  const handleResendVerificationEmail = async () => {
    if (!isFirebaseConfigured || !auth?.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    setToastMessage(t.auth.verificationResentToast);
  };

  const handleRefreshVerificationStatus = async () => {
    if (!isFirebaseConfigured || !auth?.currentUser) return;
    await reload(auth.currentUser);
    const verified = auth.currentUser.emailVerified;
    setAuthEmailVerified(verified);
    if (verified) {
      const updatedProfile = await ensureUserProfile(auth.currentUser);
      setUserProfile(updatedProfile);
      setToastMessage(t.auth.verificationConfirmedToast);
    }
  };

  const handleSignOut = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    setUserProfile(null);
    setAuthEmailVerified(null);
    setLocalPreviewRole(null);
    setFirestoreUsers([]);
    setChatBooking(null);
    setDisputeBooking(null);
    setLiveChatMessages([]);
    if (activeView === 'account' || activeView === 'owner-dashboard') {
      setActiveView('marketplace');
    }
  };

  const handleEnableLocalPreviewRole = (role: 'admin' | 'founder') => {
    if (isFirebaseConfigured) return;
    setLocalPreviewRole(role);
    if (!userProfile) {
      const preset =
        previewUsers.find((u) => u.role === role) ??
        INITIAL_PREVIEW_USERS.find((u) => u.role === role);
      if (preset) {
        setUserProfile(preset);
      }
    } else {
      const updated = { ...userProfile, role };
      setUserProfile(updated);
      setPreviewUsers((prev) =>
        prev.map((u) => (u.uid === updated.uid ? updated : u))
      );
    }
  };

  const handleUpdateUserRole = async (
    targetUid: string,
    nextRole: 'user' | 'admin'
  ) => {
    if (effectiveRole !== 'founder') {
      throw new Error('FORBIDDEN');
    }
    if (userProfile?.uid === targetUid) {
      throw new Error('SELF_ROLE_PROTECTED');
    }
    if (isFirebaseConfigured) {
      await updateUserRoleInFirestore(targetUid, nextRole);
      void recordAuditLog(
        'USER_ROLE_UPDATED',
        'users',
        targetUid,
        `Role updated to ${nextRole}`
      );
      return;
    }
    const target = previewUsers.find((u) => u.uid === targetUid);
    if (!target) throw new Error('USER_NOT_FOUND');
    if (target.role === 'founder') throw new Error('FOUNDER_ROLE_PROTECTED');
    const now = new Date().toISOString();
    setPreviewUsers((prev) =>
      prev.map((u) =>
        u.uid === targetUid ? { ...u, role: nextRole, updatedAt: now } : u
      )
    );
    void recordAuditLog(
      'USER_ROLE_UPDATED',
      'users',
      targetUid,
      `Role updated to ${nextRole}`
    );
  };

  const handleLookupUser = async (
    queryInput: string
  ): Promise<UserProfile | null> => {
    if (effectiveRole !== 'founder') {
      throw new Error('FORBIDDEN');
    }
    if (isFirebaseConfigured) {
      return lookupUserByEmailOrUid(queryInput);
    }
    const q = queryInput.trim().toLowerCase();
    if (!q) return null;
    return (
      previewUsers.find(
        (u) => u.email.toLowerCase() === q || u.uid.toLowerCase() === q
      ) ?? null
    );
  };

  const handleCreateListing = async (input: CreateEquipmentInput) => {
    if (!userProfile) return;
    if (userProfile.isBanned) {
      setToastMessage(t.account.bannedActionBlockedToast);
      return;
    }
    const cleanCity = normalizeCityLabel(input.city);
    const isVerified =
      Boolean(userProfile.isVerified) || verifiedOwnerIds.has(userProfile.uid);

    if (isFirebaseConfigured) {
      await createEquipmentListing(
        { ...input, city: cleanCity },
        {
          uid: userProfile.uid,
          displayName: userProfile.displayName,
          isVerified,
        }
      );
      setToastMessage(t.listing.successToast);
      return;
    }

    setLocalCities((prev) =>
      prev.some((c) => c.toLowerCase() === cleanCity.toLowerCase())
        ? prev
        : [...prev, cleanCity]
    );
    const gallery = input.imageUrls?.filter(Boolean).slice(0, MAX_LISTING_PHOTOS);
    const cover = input.imageUrl || gallery?.[0];
    const newItem: EquipmentItem = {
      id: `eq-local-${Date.now()}`,
      title: input.title,
      titleDarija: input.title,
      category: input.category,
      city: cleanCity,
      dailyPriceMad: input.dailyPriceMad,
      cautionMad: input.cautionMad,
      availableUnits: input.availableUnits,
      condition: input.condition,
      conditionDarija: translateConditionToDarija(input.condition),
      ownerId: userProfile.uid,
      ownerName: userProfile.displayName,
      ownerVerified: isVerified,
      description: input.description,
      descriptionDarija: input.description,
      specs: input.specs,
      specsDarija: input.specs,
      imageUrl: cover,
      imageUrls: gallery ?? (cover ? [cover] : undefined),
      coverThumb: input.coverThumb ?? cover,
      photoCount: gallery?.length ?? (cover ? 1 : 0),
      isPaused: false,
      createdAt: new Date().toISOString(),
    };
    setEquipment((prev) => [newItem, ...prev]);
    setToastMessage(t.listing.successToast);
  };

  const handleSaveListingEdit = async (
    equipmentId: string,
    input: CreateEquipmentInput
  ) => {
    if (!userProfile) return;
    const cleanCity = normalizeCityLabel(input.city);
    const gallery = (input.imageUrls ?? [])
      .filter(Boolean)
      .slice(0, MAX_LISTING_PHOTOS);
    const cover = input.coverThumb || input.imageUrl || gallery[0];

    if (isFirebaseConfigured) {
      await updateEquipmentFields(equipmentId, {
        title: input.title,
        category: input.category,
        city: cleanCity,
        dailyPriceMad: input.dailyPriceMad,
        cautionMad: input.cautionMad,
        availableUnits: input.availableUnits,
        condition: input.condition,
        description: input.description,
        specs: input.specs,
        imageUrl: cover,
        imageUrls: gallery,
        coverThumb: input.coverThumb,
      });
      if (gallery.length > 0) {
        await syncEquipmentPhotosInFirestore(
          equipmentId,
          userProfile.uid,
          gallery,
          input.coverThumb
        );
      }
    } else {
      setLocalCities((prev) =>
        prev.some((c) => c.toLowerCase() === cleanCity.toLowerCase())
          ? prev
          : [...prev, cleanCity]
      );
      setEquipment((prev) =>
        prev.map((eq) =>
          eq.id === equipmentId
            ? {
                ...eq,
                title: input.title,
                titleDarija: input.title,
                category: input.category,
                city: cleanCity,
                dailyPriceMad: input.dailyPriceMad,
                cautionMad: input.cautionMad,
                availableUnits: input.availableUnits,
                condition: input.condition,
                conditionDarija: translateConditionToDarija(input.condition),
                description: input.description,
                descriptionDarija: input.description,
                specs: input.specs,
                specsDarija: input.specs,
                imageUrl: cover ?? eq.imageUrl,
                imageUrls: gallery.length > 0 ? gallery : eq.imageUrls,
                coverThumb: input.coverThumb ?? cover ?? eq.coverThumb,
                photoCount: gallery.length,
                updatedAt: new Date().toISOString(),
              }
            : eq
        )
      );
    }

    setEditingEquipment(null);
    setToastMessage(t.listing.editSuccessToast);
  };

  const handleTogglePause = async (equipmentId: string, paused: boolean) => {
    if (isFirebaseConfigured) {
      await toggleEquipmentPauseInFirestore(equipmentId, paused);
    } else {
      setEquipment((prev) =>
        prev.map((eq) =>
          eq.id === equipmentId ? { ...eq, isPaused: paused } : eq
        )
      );
    }
    if (paused) {
      setCart((prev) => prev.filter((c) => c.equipmentId !== equipmentId));
    }
    setToastMessage(
      paused ? t.listing.pauseSuccessToast : t.listing.resumeSuccessToast
    );
  };

  const handleSeedCatalog = async () => {
    if (!isFirebaseConfigured) return;
    setSeedingCatalog(true);
    try {
      await seedInitialCatalogAndCities(userProfile?.uid);
      setToastMessage(t.firebaseBanner.seedSuccessToast);
    } catch (err) {
      setFirebaseNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setSeedingCatalog(false);
    }
  };

  const handleUpdateBookingStatus = async (
    bookingId: string,
    status: BookingStatus
  ) => {
    const target = bookings.find((b) => b.id === bookingId);
    const wasTerminal = target ? isTerminalBookingStatus(target.status) : false;
    const willBeTerminal = isTerminalBookingStatus(status);
    const nowIso = new Date().toISOString();

    // Resolve owner's private WhatsApp phone when confirming
    let resolvedOwnerPhone = target?.ownerPhone;
    if (status === 'Confirmée' && !resolvedOwnerPhone) {
      if (userProfile?.phone && target?.ownerIds?.includes(userProfile.uid)) {
        resolvedOwnerPhone = userProfile.phone;
      } else if (userProfile?.phone && !isFirebaseConfigured) {
        resolvedOwnerPhone = userProfile.phone;
      } else if (!isFirebaseConfigured && target?.ownerIds?.[0]) {
        const matchedOwner = previewUsers.find(
          (u) => u.uid === target.ownerIds?.[0]
        );
        if (matchedOwner?.phone) {
          resolvedOwnerPhone = matchedOwner.phone;
        }
      }
    }

    const nextHistory = appendStatusHistory(target?.statusHistory, status, {
      byUid: userProfile?.uid,
      at: nowIso,
    });
    const ownerConfirmedAt =
      status === 'Confirmée' && !target?.ownerConfirmedAt ? nowIso : undefined;

    let nextPaymentStatus =
      status === 'Refusée' || status === 'Annulée'
        ? resolveRefundPaymentStatus(target?.paymentStatus)
        : undefined;
    if (
      status === 'Terminée' &&
      target?.paymentMethod !== 'cash_on_handoff' &&
      target?.paymentMethod !== 'cash' &&
      target?.paymentStatus !== 'paid_demo'
    ) {
      nextPaymentStatus = 'paid';
    }

    if (isFirebaseConfigured) {
      await updateBookingStatusInFirestore(bookingId, status, {
        ...(resolvedOwnerPhone ? { ownerPhone: resolvedOwnerPhone } : {}),
        ...(nextPaymentStatus ? { paymentStatus: nextPaymentStatus } : {}),
        statusHistory: nextHistory,
        ...(ownerConfirmedAt ? { ownerConfirmedAt } : {}),
      });
    } else {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status,
                statusHistory: nextHistory,
                updatedAt: nowIso,
                ...(ownerConfirmedAt ? { ownerConfirmedAt } : {}),
                ...(resolvedOwnerPhone ? { ownerPhone: resolvedOwnerPhone } : {}),
                ...(nextPaymentStatus ? { paymentStatus: nextPaymentStatus } : {}),
              }
            : b
        )
      );
    }

    // Restore available units when transitioning into Terminée, Refusée, or Annulée
    if (target && !wasTerminal && willBeTerminal) {
      for (const line of target.items) {
        const eq = equipment.find((item) => item.id === line.equipmentId);
        if (!eq) continue;
        const nextUnits = eq.availableUnits + line.quantity;
        if (isFirebaseConfigured) {
          await updateEquipmentFields(eq.id, { availableUnits: nextUnits });
        } else {
          setEquipment((prev) =>
            prev.map((item) =>
              item.id === eq.id ? { ...item, availableUnits: nextUnits } : item
            )
          );
        }
      }
    }

    // Notify renter about booking lifecycle progress
    const renterUid = target?.customerUid || target?.userId;
    if (renterUid && renterUid !== userProfile?.uid) {
      const content = buildStatusNotificationContent(bookingId, status);
      await dispatchNotification({
        recipientUid: renterUid,
        ...content,
        bookingId,
        targetView: 'account',
      });
    }

    const renterEmail =
      target?.userEmail ||
      (renterUid ? founderUsers.find((u) => u.uid === renterUid)?.email : undefined);
    if (renterEmail) {
      void dispatchTransactionalEmail({
        kind: 'booking_status',
        language,
        toEmail: renterEmail,
        recipientName: target?.fullName,
        bookingId,
        referenceCode: target?.referenceCode || bookingId,
        statusLabel: STATUS_LABELS[status]?.[language] ?? status,
        itemTitle: target?.items.map((l) => l.title).join(', '),
      });
    }

    void recordAuditLog(
      'BOOKING_STATUS_UPDATED',
      'bookings',
      bookingId,
      `${target?.referenceCode || bookingId} -> ${status}`
    );
  };

  const handleCancelBooking = async (
    bookingId: string,
    cancelReason?: string
  ) => {
    const target = bookings.find((b) => b.id === bookingId);
    if (!target || !userProfile) return;
    const wasTerminal = isTerminalBookingStatus(target.status);
    const nowIso = new Date().toISOString();
    const cleanReason = cancelReason?.trim();
    const nextHistory = appendStatusHistory(target.statusHistory, 'Annulée', {
      byUid: userProfile.uid,
      note: cleanReason,
      at: nowIso,
    });
    const refundStatus = resolveRefundPaymentStatus(target.paymentStatus);

    if (isFirebaseConfigured) {
      await updateBookingStatusInFirestore(bookingId, 'Annulée', {
        statusHistory: nextHistory,
        cancelledBy: userProfile.uid,
        ...(cleanReason ? { cancelReason: cleanReason } : {}),
        ...(refundStatus ? { paymentStatus: refundStatus } : {}),
      });
    } else {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: 'Annulée',
                statusHistory: nextHistory,
                cancelledBy: userProfile.uid,
                ...(cleanReason ? { cancelReason: cleanReason } : {}),
                ...(refundStatus ? { paymentStatus: refundStatus } : {}),
                updatedAt: nowIso,
              }
            : b
        )
      );
    }

    if (!wasTerminal) {
      for (const line of target.items) {
        const eq = equipment.find((item) => item.id === line.equipmentId);
        if (!eq) continue;
        const nextUnits = eq.availableUnits + line.quantity;
        if (isFirebaseConfigured) {
          await updateEquipmentFields(eq.id, { availableUnits: nextUnits });
        } else {
          setEquipment((prev) =>
            prev.map((item) =>
              item.id === eq.id ? { ...item, availableUnits: nextUnits } : item
            )
          );
        }
      }
    }

    const content = buildStatusNotificationContent(bookingId, 'Annulée');
    for (const ownerUid of target.ownerIds ?? []) {
      if (ownerUid && ownerUid !== userProfile.uid) {
        await dispatchNotification({
          recipientUid: ownerUid,
          ...content,
          bookingId,
          targetView: 'owner-dashboard',
        });
      }
    }
    setToastMessage(t.account.cancelSuccessToast);
  };

  const handleUpdateCautionStatus = async (
    bookingId: string,
    cautionStatus: CautionStatus
  ) => {
    if (isFirebaseConfigured) {
      await updateBookingCautionInFirestore(bookingId, cautionStatus);
    } else {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, cautionStatus } : b))
      );
    }
    void recordAuditLog(
      'BOOKING_CAUTION_UPDATED',
      'bookings',
      bookingId,
      `Caution -> ${cautionStatus}`
    );
    setToastMessage(t.ownerDashboard.cautionUpdatedToast);
  };

  const handleAdjustStock = async (equipmentId: string, delta: number) => {
    const target = equipment.find((eq) => eq.id === equipmentId);
    if (!target) return;
    const nextUnits = Math.max(0, target.availableUnits + delta);

    if (isFirebaseConfigured) {
      await updateEquipmentFields(equipmentId, { availableUnits: nextUnits });
    } else {
      setEquipment((prev) =>
        prev.map((eq) =>
          eq.id === equipmentId ? { ...eq, availableUnits: nextUnits } : eq
        )
      );
    }

    setCart((currCart) =>
      currCart
        .map((entry) =>
          entry.equipmentId === equipmentId
            ? { ...entry, quantity: Math.min(entry.quantity, nextUnits) }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  };

  const handleUpdateEquipment = async (
    equipmentId: string,
    patch: Partial<
      Pick<
        EquipmentItem,
        'title' | 'dailyPriceMad' | 'cautionMad' | 'city' | 'condition'
      >
    >
  ) => {
    if (isFirebaseConfigured) {
      await updateEquipmentFields(equipmentId, patch);
      return;
    }
    if (patch.city) {
      const clean = normalizeCityLabel(patch.city);
      setLocalCities((prev) =>
        prev.some((c) => c.toLowerCase() === clean.toLowerCase())
          ? prev
          : [...prev, clean]
      );
    }
    setEquipment((prev) =>
      prev.map((eq) =>
        eq.id === equipmentId
          ? {
              ...eq,
              ...patch,
              titleDarija: patch.title ?? eq.titleDarija,
              conditionDarija: patch.condition
                ? translateConditionToDarija(patch.condition)
                : eq.conditionDarija,
            }
          : eq
      )
    );
  };

  const handleUpdateEquipmentPhotos = async (
    equipmentId: string,
    imageUrls: string[]
  ) => {
    const clean = imageUrls.filter(Boolean).slice(0, MAX_LISTING_PHOTOS);
    if (isFirebaseConfigured && userProfile) {
      await syncEquipmentPhotosInFirestore(equipmentId, userProfile.uid, clean);
    } else {
      setEquipment((prev) =>
        prev.map((eq) =>
          eq.id === equipmentId
            ? {
                ...eq,
                imageUrls: clean,
                imageUrl: clean[0],
                coverThumb: clean[0],
                photoCount: clean.length,
              }
            : eq
        )
      );
    }
    setToastMessage(t.ownerDashboard.savePhotosBtn);
  };

  const handleDeleteEquipment = async (equipmentId: string) => {
    if (isFirebaseConfigured) {
      await deleteEquipmentListing(equipmentId);
    } else {
      setEquipment((prev) => prev.filter((eq) => eq.id !== equipmentId));
    }
    setCart((prev) => prev.filter((c) => c.equipmentId !== equipmentId));
    if (selectedItemId === equipmentId) {
      setSelectedItemId(null);
    }
    void recordAuditLog(
      'EQUIPMENT_DELETED',
      'equipment',
      equipmentId,
      `Listing ${equipmentId} deleted`
    );
  };

  const handleAddCity = async (cityName: string) => {
    const clean = normalizeCityLabel(cityName);
    if (!clean) return;
    if (isFirebaseConfigured) {
      await addCityToFirestore(clean, userProfile?.uid);
      void recordAuditLog('CITY_ADDED', 'cities', clean, `City ${clean} added`);
      return;
    }
    setLocalCities((prev) =>
      prev.some((c) => c.toLowerCase() === clean.toLowerCase())
        ? prev
        : [...prev, clean]
    );
    void recordAuditLog('CITY_ADDED', 'cities', clean, `City ${clean} added`);
  };

  const handleUpdatePhone = async (phone: string) => {
    if (!userProfile) return;
    if (isFirebaseConfigured) {
      await updateUserPhoneInFirestore(userProfile.uid, phone);
    } else {
      const updated = { ...userProfile, phone: phone || undefined };
      setUserProfile(updated);
      setPreviewUsers((prev) =>
        prev.map((u) => (u.uid === updated.uid ? updated : u))
      );
    }
    setToastMessage(t.account.phoneSavedToast);
  };

  const handleSubmitCinVerification = async (
    cinNumber: string,
    file: File,
    documentType: IdentityDocumentType = 'cin'
  ) => {
    if (!userProfile) return;
    const cinPhotoUrl = await uploadResizedPhoto({
      file,
      storagePath: `verifications/${userProfile.uid}/cin_${Date.now()}.jpg`,
    });

    if (isFirebaseConfigured) {
      await submitCinVerificationInFirestore({
        uid: userProfile.uid,
        displayName: userProfile.displayName,
        email: userProfile.email,
        city: userProfile.city,
        cinNumber,
        cinPhotoUrl,
        documentType,
      });
    } else {
      const req: VerificationRequest = {
        uid: userProfile.uid,
        displayName: userProfile.displayName,
        email: userProfile.email,
        city: userProfile.city,
        cinNumber: cinNumber.trim().toUpperCase(),
        cinPhotoUrl,
        documentType,
        status: 'pending',
        submittedAt: new Date().toISOString(),
      };
      setVerifications((prev) => [
        req,
        ...prev.filter((v) => v.uid !== userProfile.uid),
      ]);
      const updated: UserProfile = {
        ...userProfile,
        verificationStatus: 'pending',
      };
      setUserProfile(updated);
      setPreviewUsers((prev) =>
        prev.map((u) => (u.uid === updated.uid ? updated : u))
      );
    }
    setToastMessage(t.account.cinSubmitToast);
  };

  const handleReviewVerification = async (
    targetUid: string,
    decision: 'verified' | 'rejected'
  ) => {
    if (!userProfile) return;
    const isApproved = decision === 'verified';

    if (isFirebaseConfigured) {
      await reviewCinVerificationInFirestore({
        targetUid,
        decision,
        reviewerUid: userProfile.uid,
      });
    } else {
      setVerifications((prev) =>
        prev.map((v) =>
          v.uid === targetUid
            ? {
                ...v,
                status: decision,
                reviewedAt: new Date().toISOString(),
                reviewedBy: userProfile.uid,
              }
            : v
        )
      );
      setVerifiedOwnerIds((prev) => {
        const next = new Set(prev);
        if (isApproved) next.add(targetUid);
        else next.delete(targetUid);
        return next;
      });
      setPreviewUsers((prev) =>
        prev.map((u) =>
          u.uid === targetUid
            ? { ...u, isVerified: isApproved, verificationStatus: decision }
            : u
        )
      );
      if (userProfile.uid === targetUid) {
        setUserProfile((prev) =>
          prev
            ? {
                ...prev,
                isVerified: isApproved,
                verificationStatus: decision,
              }
            : prev
        );
      }
      setEquipment((prev) =>
        prev.map((eq) =>
          eq.ownerId === targetUid ? { ...eq, ownerVerified: isApproved } : eq
        )
      );
    }

    await dispatchNotification({
      recipientUid: targetUid,
      type: isApproved ? 'verification_approved' : 'verification_rejected',
      titleFr: isApproved
        ? 'Badge Vérifié activé'
        : 'Vérification CIN refusée',
      titleDarija: isApproved
        ? 'شارة الحساب الموثق مفعلة'
        : 'مراجعة CIN مرفوضة',
      bodyFr: isApproved
        ? 'Votre identité CIN a été validée. Le badge « Vérifié » s’affiche maintenant sur vos annonces.'
        : 'Votre justificatif CIN n’a pas pu être validé. Vous pouvez soumettre une photo plus nette depuis votre compte.',
      bodyDarija: isApproved
        ? 'تم تأكيد البطاقة الوطنية ديالك. شارة موثق كتبان دابا فالإعلانات ديالك.'
        : 'ما قدرناش نأكدو صورة CIN. تقدر تصيفط صورة أوضح من الحساب ديالك.',
      targetView: 'account',
    });

    const targetMember = founderUsers.find((u) => u.uid === targetUid);
    if (targetMember?.email) {
      void dispatchTransactionalEmail({
        kind: 'verification_decision',
        language,
        toEmail: targetMember.email,
        recipientName: targetMember.displayName,
        decision,
      });
    }

    void recordAuditLog(
      'CIN_VERIFICATION_REVIEWED',
      'verifications',
      targetUid,
      `Verification ${decision}`
    );

    setToastMessage(
      isApproved
        ? t.admin.verifications.approvedToast
        : t.admin.verifications.rejectedToast
    );
  };

  const syncEquipmentRatingAggregate = useCallback(
    async (equipmentId: string, nextReviews: Review[]) => {
      const agg = computeEquipmentRatingAggregate(equipmentId, nextReviews);
      if (isFirebaseConfigured) {
        await syncEquipmentRatingInFirestore(
          equipmentId,
          agg.averageRating,
          agg.reviewCount
        );
      } else {
        setEquipment((prev) =>
          prev.map((eq) =>
            eq.id === equipmentId
              ? {
                  ...eq,
                  averageRating: agg.averageRating,
                  reviewCount: agg.reviewCount,
                }
              : eq
          )
        );
      }
    },
    []
  );

  const handleSubmitReview = async (params: {
    booking: Booking;
    equipmentId: string;
    equipmentTitle: string;
    ownerId: string;
    ownerName: string;
    itemRating: number;
    ownerRating: number;
    comment: string;
  }) => {
    if (!userProfile) return;
    if (userProfile.isBanned) {
      setToastMessage(t.account.bannedActionBlockedToast);
      return;
    }
    const payload = {
      bookingId: params.booking.id,
      equipmentId: params.equipmentId,
      equipmentTitle: params.equipmentTitle,
      ownerId: params.ownerId,
      ownerName: params.ownerName,
      authorUid: userProfile.uid,
      authorName: userProfile.displayName,
      authorCity: userProfile.city,
      itemRating: params.itemRating,
      ownerRating: params.ownerRating,
      comment: params.comment,
    };

    const createdId = `${params.booking.id}_${userProfile.uid}`;
    const optimisticReview: Review = {
      ...payload,
      id: createdId,
      createdAt: new Date().toISOString(),
    };
    const nextReviews = [
      optimisticReview,
      ...reviews.filter((r) => r.id !== createdId),
    ];

    if (isFirebaseConfigured) {
      await createReviewInFirestore(payload);
    } else {
      setReviews(nextReviews);
    }
    await syncEquipmentRatingAggregate(params.equipmentId, nextReviews);
    setToastMessage(t.reviews.successToast);
  };

  const handleUpdateReview = async (
    reviewId: string,
    patch: {
      equipmentId: string;
      itemRating: number;
      ownerRating: number;
      comment: string;
    }
  ) => {
    if (!userProfile) return;
    const nowIso = new Date().toISOString();
    const nextReviews = reviews.map((rev) =>
      rev.id === reviewId
        ? {
            ...rev,
            itemRating: patch.itemRating,
            ownerRating: patch.ownerRating,
            comment: patch.comment.trim(),
            updatedAt: nowIso,
          }
        : rev
    );

    if (isFirebaseConfigured) {
      await updateReviewInFirestore(reviewId, {
        itemRating: patch.itemRating,
        ownerRating: patch.ownerRating,
        comment: patch.comment,
      });
    } else {
      setReviews(nextReviews);
    }
    await syncEquipmentRatingAggregate(patch.equipmentId, nextReviews);
    setEditingReview(null);
    setToastMessage(t.reviews.updateSuccessToast);
  };

  const handleUpdateNotificationPrefs = async (prefs: NotificationPrefs) => {
    if (!userProfile) return;
    const nowIso = new Date().toISOString();
    const updatedProfile: UserProfile = {
      ...userProfile,
      notificationPrefs: prefs,
      updatedAt: nowIso,
    };
    setUserProfile(updatedProfile);
    if (!isFirebaseConfigured) {
      setPreviewUsers((prev) =>
        prev.map((u) => (u.uid === updatedProfile.uid ? updatedProfile : u))
      );
    } else {
      await updateUserNotificationPrefsInFirestore(userProfile.uid, prefs);
    }
    setToastMessage(t.account.notifPrefs.savedToast);
  };

  const handleToggleBlockUser = async (targetUid: string) => {
    if (!userProfile || !targetUid || targetUid === userProfile.uid) return;
    const existing = userProfile.blockedUids ?? [];
    const currentlyBlocked = existing.includes(targetUid);
    const nextBlocked = currentlyBlocked
      ? existing.filter((id) => id !== targetUid)
      : Array.from(new Set([...existing, targetUid]));
    const nowIso = new Date().toISOString();

    const updatedProfile: UserProfile = {
      ...userProfile,
      blockedUids: nextBlocked,
      updatedAt: nowIso,
    };
    setUserProfile(updatedProfile);
    if (!isFirebaseConfigured) {
      setPreviewUsers((prev) =>
        prev.map((u) => (u.uid === updatedProfile.uid ? updatedProfile : u))
      );
    } else {
      await updateBlockedUsersInFirestore(userProfile.uid, nextBlocked);
    }
    setToastMessage(
      currentlyBlocked ? t.chat.userUnblockedToast : t.chat.userBlockedToast
    );
  };

  const handleUnblockUser = async (targetUid: string) => {
    if (!userProfile || !targetUid) return;
    if (!userProfile.blockedUids?.includes(targetUid)) return;
    await handleToggleBlockUser(targetUid);
  };

  const handleSendChatMessage = async (text: string) => {
    if (!userProfile || !chatBooking) return;
    const otherUid =
      getBookingOtherParticipantUid(chatBooking, userProfile.uid) ??
      equipment.find((eq) => eq.id === chatBooking.items[0]?.equipmentId)
        ?.ownerId ??
      null;
    const isBlockedByMe = Boolean(
      otherUid && userProfile.blockedUids?.includes(otherUid)
    );
    const otherProfile = otherUid
      ? (isFirebaseConfigured ? firestoreUsers : previewUsers).find(
          (u) => u.uid === otherUid
        )
      : undefined;
    const isBlockedByOther = Boolean(
      otherProfile?.blockedUids?.includes(userProfile.uid)
    );
    if (isBlockedByMe || isBlockedByOther) {
      return;
    }

    const msg = await sendBookingChatMessageInFirestore({
      bookingId: chatBooking.id,
      senderUid: userProfile.uid,
      senderName: userProfile.displayName,
      text,
    });

    if (!isFirebaseConfigured) {
      setPreviewChatMessages((prev) => ({
        ...prev,
        [chatBooking.id]: [...(prev[chatBooking.id] ?? []), msg],
      }));
    }

    if (otherUid && otherUid !== userProfile.uid) {
      const targetView: AppView =
        otherUid === (chatBooking.customerUid || chatBooking.userId)
          ? 'account'
          : 'owner-dashboard';
      await dispatchNotification({
        recipientUid: otherUid,
        type: 'message_received',
        titleFr: `Nouveau message (${chatBooking.referenceCode || chatBooking.id})`,
        titleDarija: `رسالة جديدة (${chatBooking.referenceCode || chatBooking.id})`,
        bodyFr: `${userProfile.displayName}: ${text.trim().slice(0, 120)}`,
        bodyDarija: `${userProfile.displayName}: ${text.trim().slice(0, 120)}`,
        bookingId: chatBooking.id,
        targetView,
      });
    }
  };

  const handleSubmitDispute = async (
    booking: Booking,
    reason: string,
    details: string
  ) => {
    if (!userProfile) return;
    setDisputeSubmitting(true);
    try {
      const participantUids = Array.from(
        new Set(
          [
            booking.customerUid || booking.userId || '',
            ...(booking.ownerIds ?? []),
            userProfile.uid,
          ].filter(Boolean)
        )
      );
      const created = await createDisputeInFirestore({
        bookingId: booking.id,
        openedByUid: userProfile.uid,
        participantUids,
        reason,
        details,
      });
      if (!isFirebaseConfigured) {
        setDisputes((prev) => [created, ...prev]);
      }

      // Move active bookings into verification review when a dispute is opened
      if (
        booking.status === 'Confirmée' ||
        booking.status === 'Remise' ||
        booking.status === 'En cours (remise faite)'
      ) {
        const nowIso = new Date().toISOString();
        const nextHistory = appendStatusHistory(
          booking.statusHistory,
          'À vérifier',
          { byUid: userProfile.uid, note: reason, at: nowIso }
        );
        if (isFirebaseConfigured) {
          await updateBookingStatusInFirestore(booking.id, 'À vérifier', {
            statusHistory: nextHistory,
          });
        } else {
          setBookings((prev) =>
            prev.map((b) =>
              b.id === booking.id
                ? {
                    ...b,
                    status: 'À vérifier',
                    statusHistory: nextHistory,
                    updatedAt: nowIso,
                  }
                : b
            )
          );
        }
      }

      const otherUid = getBookingOtherParticipantUid(booking, userProfile.uid);
      if (otherUid && otherUid !== userProfile.uid) {
        const targetView: AppView =
          otherUid === (booking.customerUid || booking.userId)
            ? 'account'
            : 'owner-dashboard';
        await dispatchNotification({
          recipientUid: otherUid,
          type: 'dispute_opened',
          titleFr: `Litige ouvert (${booking.referenceCode || booking.id})`,
          titleDarija: `تحل نزاع (${booking.referenceCode || booking.id})`,
          bodyFr: `${userProfile.displayName} a signalé un litige : ${reason}.`,
          bodyDarija: `${userProfile.displayName} فتح نزاع: ${reason}.`,
          bookingId: booking.id,
          targetView,
        });
      }

      setDisputeBooking(null);
      setToastMessage(t.disputes.successToast);
    } finally {
      setDisputeSubmitting(false);
    }
  };

  const handleMarkNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    if (isFirebaseConfigured) {
      void markNotificationReadInFirestore(id);
    }
  }, []);

  const handleMarkAllNotificationsRead = useCallback(() => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (isFirebaseConfigured && unreadIds.length > 0) {
      void markAllNotificationsReadInFirestore(unreadIds);
    }
  }, [notifications]);

  const handleSelectNotification = useCallback((notif: AppNotification) => {
    if (notif.targetView) {
      handleNavigateView(notif.targetView);
    }
  }, []);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setSelectedCity('ALL');
    setSortOption('featured');
    setAvailableOnly(false);
    setMaxPriceMad(null);
  };

  const handleShareListing = useCallback(
    async (item: EquipmentItem) => {
      if (typeof window === 'undefined') return;
      const url = new URL(window.location.href);
      url.searchParams.set('item', item.id);
      const shareUrl = url.toString();

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: getEquipmentTitle(item),
            url: shareUrl,
          });
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            return;
          }
        }
      }

      try {
        await navigator.clipboard.writeText(shareUrl);
        setToastMessage(t.modal.shareCopiedToast);
      } catch {
        setToastMessage(t.modal.shareCopiedToast);
      }
    },
    [t.modal.shareCopiedToast]
  );

  const handleOpenReport = useCallback(
    (item: EquipmentItem) => {
      if (!userProfile) {
        setToastMessage(t.modal.reportAuthRequired);
        setAuthGateContext('default');
        setIsAuthOpen(true);
        return;
      }
      if (userProfile.isBanned) {
        setToastMessage(t.account.bannedActionBlockedToast);
        return;
      }
      setReportingItem(item);
    },
    [t.account.bannedActionBlockedToast, t.modal.reportAuthRequired, userProfile]
  );

  const handleSubmitReport = useCallback(
    async (item: EquipmentItem, reason: string, details: string) => {
      if (!userProfile) return;
      if (userProfile.isBanned) {
        setToastMessage(t.account.bannedActionBlockedToast);
        return;
      }
      setReportSubmitting(true);
      try {
        const created = await createReportInFirestore({
          reporterUid: userProfile.uid,
          targetType: 'listing',
          targetId: item.id,
          reason,
          details,
        });
        if (!isFirebaseConfigured) {
          setReports((prev) => [created, ...prev]);
        }
        setToastMessage(t.modal.reportSuccessToast);
      } finally {
        setReportSubmitting(false);
      }
    },
    [t.account.bannedActionBlockedToast, t.modal.reportSuccessToast, userProfile]
  );

  const handleUpdateReportStatus = async (
    reportId: string,
    status: ReportRecord['status'],
    resolutionNote?: string
  ) => {
    if (!userProfile) return;
    if (isFirebaseConfigured) {
      await updateReportStatusInFirestore(reportId, {
        status,
        reviewedBy: userProfile.uid,
        resolutionNote,
      });
    } else {
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status,
                reviewedBy: userProfile.uid,
                resolutionNote: resolutionNote?.trim() || r.resolutionNote,
                updatedAt: new Date().toISOString(),
              }
            : r
        )
      );
    }
    void recordAuditLog(
      'REPORT_UPDATED',
      'reports',
      reportId,
      `Report ${reportId} -> ${status}`
    );
    setToastMessage(t.admin.moderation.reportUpdatedToast);
  };

  const handleUpdateDisputeStatus = async (
    disputeId: string,
    status: DisputeRecord['status'],
    resolutionNote?: string
  ) => {
    if (!userProfile) return;
    const targetDispute = disputes.find((d) => d.id === disputeId);
    if (isFirebaseConfigured) {
      await updateDisputeInFirestore(disputeId, {
        status,
        reviewedBy: userProfile.uid,
        resolutionNote,
      });
    } else {
      setDisputes((prev) =>
        prev.map((d) =>
          d.id === disputeId
            ? {
                ...d,
                status,
                reviewedBy: userProfile.uid,
                resolutionNote: resolutionNote?.trim() || d.resolutionNote,
                updatedAt: new Date().toISOString(),
              }
            : d
        )
      );
    }

    if (targetDispute) {
      const booking = bookings.find((b) => b.id === targetDispute.bookingId);
      const refLabel = booking?.referenceCode || targetDispute.bookingId;
      const statusLabel = t.disputes.statusLabels[status];
      for (const participantUid of targetDispute.participantUids) {
        if (!participantUid || participantUid === userProfile.uid) continue;
        await dispatchNotification({
          recipientUid: participantUid,
          type: 'dispute_opened',
          titleFr: `Litige mis à jour (${refLabel})`,
          titleDarija: `تحديث النزاع (${refLabel})`,
          bodyFr: `Statut du litige : ${statusLabel}${resolutionNote ? ` · ${resolutionNote}` : ''}`,
          bodyDarija: `حالة النزاع: ${statusLabel}${resolutionNote ? ` · ${resolutionNote}` : ''}`,
          bookingId: targetDispute.bookingId,
          targetView: 'account',
        });
        const member = founderUsers.find((u) => u.uid === participantUid);
        if (member?.email) {
          void dispatchTransactionalEmail({
            kind: 'dispute_resolved',
            language,
            toEmail: member.email,
            recipientName: member.displayName,
            bookingId: targetDispute.bookingId,
            referenceCode: refLabel,
            statusLabel,
            note: resolutionNote,
          });
        }
      }
    }

    void recordAuditLog(
      'DISPUTE_UPDATED',
      'disputes',
      disputeId,
      `Dispute ${disputeId} -> ${status}`
    );
    setToastMessage(t.admin.moderation.disputeUpdatedToast);
  };

  const handleToggleUserBan = async (
    targetUid: string,
    isBanned: boolean,
    banReason?: string
  ) => {
    if (effectiveRole !== 'admin' && effectiveRole !== 'founder') return;
    if (targetUid === userProfile?.uid) return;
    if (isFirebaseConfigured) {
      await updateUserBanInFirestore(targetUid, { isBanned, banReason });
    } else {
      const now = new Date().toISOString();
      setPreviewUsers((prev) =>
        prev.map((u) =>
          u.uid === targetUid
            ? {
                ...u,
                isBanned,
                banReason: isBanned ? banReason?.trim() || '' : '',
                updatedAt: now,
              }
            : u
        )
      );
    }
    void recordAuditLog(
      isBanned ? 'USER_BANNED' : 'USER_UNBANNED',
      'users',
      targetUid,
      isBanned
        ? `Banned (${banReason?.trim() || 'policy'})`
        : 'Account reactivated'
    );
    setToastMessage(
      isBanned ? t.admin.users.banSuccessToast : t.admin.users.unbanSuccessToast
    );
  };

  const handleSubmitContactMessage = async (input: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => {
    const created = await createContactMessageInFirestore(input);
    if (!isFirebaseConfigured) {
      setContactMessages((prev) => [created, ...prev]);
    }
    void dispatchTransactionalEmail({
      kind: 'contact_message',
      language,
      actorName: input.name,
      senderEmail: input.email,
      subject: input.subject,
      message: input.message,
    });
  };

  const handleUpdateContactMessageStatus = async (
    messageId: string,
    status: ContactMessageRecord['status']
  ) => {
    if (isFirebaseConfigured) {
      await updateContactMessageStatusInFirestore(messageId, status);
    } else {
      setContactMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status } : m))
      );
    }
    void recordAuditLog(
      'CONTACT_MESSAGE_UPDATED',
      'contactMessages',
      messageId,
      `Message -> ${status}`
    );
    setToastMessage(t.admin.messages.updatedToast);
  };

  const handleDeleteContactMessage = async (messageId: string) => {
    if (isFirebaseConfigured) {
      await deleteContactMessageInFirestore(messageId);
    } else {
      setContactMessages((prev) => prev.filter((m) => m.id !== messageId));
    }
    void recordAuditLog(
      'CONTACT_MESSAGE_DELETED',
      'contactMessages',
      messageId,
      `Deleted message ${messageId}`
    );
    setToastMessage(t.admin.messages.deletedToast);
  };

  const selectedItemQtyInCart = selectedItem
    ? cart.find((c) => c.equipmentId === selectedItem.id)?.quantity ?? 0
    : 0;

  const myEquipment = useMemo(
    () =>
      userProfile
        ? equipment.filter((item) => item.ownerId === userProfile.uid)
        : [],
    [equipment, userProfile]
  );

  const myBookings = useMemo(
    () =>
      userProfile
        ? bookings.filter(
            (b) =>
              b.customerUid === userProfile.uid ||
              b.userId === userProfile.uid ||
              (b.ownerIds?.includes(userProfile.uid) ?? false)
          )
        : [],
    [bookings, userProfile]
  );

  const ownerBookings = useMemo(() => {
    if (!userProfile) return [];
    const ownedIds = new Set(myEquipment.map((eq) => eq.id));
    return bookings.filter(
      (b) =>
        (b.ownerIds?.includes(userProfile.uid) ?? false) ||
        b.items.some((line) => ownedIds.has(line.equipmentId))
    );
  }, [bookings, myEquipment, userProfile]);

  const founderUsers = isFirebaseConfigured ? firestoreUsers : previewUsers;

  if (showGuide) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={null}>
          <GuideView
            onBackToApp={handleExitGuide}
            userProfile={userProfile}
            onOpenAuth={() => {
              handleExitGuide();
              setIsAuthOpen(true);
            }}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  if (showHealthCheck) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={null}>
          <HealthCheckView onBackToApp={handleExitHealthCheck} />
        </Suspense>
      </MotionConfig>
    );
  }

  if (import.meta.env.DEV && showTypographyLab) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={null}>
          <TypographyComparisonView onExit={handleExitTypographyLab} />
        </Suspense>
      </MotionConfig>
    );
  }

  if (import.meta.env.DEV && showLogoPreview) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={null}>
          <LogoPreviewView onExit={handleExitLogoPreview} />
        </Suspense>
      </MotionConfig>
    );
  }

  if (showBrandSheet) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={null}>
          <BrandSheet onExit={handleExitBrandSheet} />
        </Suspense>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen flex flex-col overflow-x-clip text-[#102c40] dark:text-[#f7fafc] transition-colors duration-300">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-[12px] focus:bg-[#dbff00] focus:text-[#102c40] focus:font-bold focus:text-xs kril-shadow-2"
        >
          {t.accessibility.skipToContent}
        </a>
        <SeoHeadManager
          activeView={activeView}
          language={language}
          selectedItem={selectedItem}
          catalogItems={publicEquipment}
        />
        <GlobalEnhancements />
        <OfflineStatusBanner language={language} />
        <LiquidBackground />
        {!LITE_MODE && (
          <ErrorBoundary language={language} fallback={null}>
            <Suspense fallback={null}>
              <Scene3D dimmed={activeView !== 'marketplace'} />
            </Suspense>
          </ErrorBoundary>
        )}
        {introActive && (
          <BrandIntroDock
            language={language}
            targetId="kril-header-brand-target"
            onDockStart={handleIntroDockStart}
            onComplete={handleIntroComplete}
          />
        )}
        <Header
          language={language}
          theme={theme}
          activeView={activeView}
          cartCount={totalCartUnits}
          favoriteCount={favoriteIds.size}
          userProfile={userProfile}
          brandDocked={brandDocked}
          notifications={notifications}
          onNavigateView={handleNavigateView}
          onOpenCart={() => {
            setLastConfirmedBooking(null);
            setBookingError(null);
            setIsCartOpen(true);
          }}
          onOpenListGear={handleOpenListGear}
          onOpenAuth={() => {
            setAuthGateContext('default');
            setIsAuthOpen(true);
          }}
          onToggleLanguage={setLanguage}
          onToggleTheme={handleToggleTheme}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onSelectNotification={handleSelectNotification}
          onSignOut={() => void handleSignOut()}
        />

        {/* Local Preview Notice Banner when Firebase env vars are missing */}
        {!isFirebaseConfigured && !previewBannerDismissed && (
          <div className="bg-amber-50/95 dark:bg-amber-950/65 backdrop-blur-md border-b border-amber-300/70 dark:border-amber-500/35 text-amber-950 dark:text-amber-100">
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-start sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-start sm:items-center gap-2.5">
                <Info className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
                <div>
                  <span className="font-bold">
                    {t.firebaseBanner.previewModeTitle}
                  </span>{' '}
                  <span className="opacity-85">
                    — {t.firebaseBanner.previewModeBody}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBannerDismissed(true)}
                aria-label={t.firebaseBanner.dismissLabel}
                className="p-1 rounded-[10px] hover:bg-amber-200/60 dark:hover:bg-white/10 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Live Firestore Diagnostic Banner */}
        {firebaseNotice && (
          <div
            role="alert"
            className="bg-rose-50/95 dark:bg-rose-950/65 backdrop-blur-md border-b border-rose-300 dark:border-rose-500/40 text-rose-900 dark:text-rose-100"
          >
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {firebaseNotice === 'OFFLINE_FIRESTORE'
                    ? t.firebaseBanner.offlineNotice
                    : firebaseNotice === 'SERVICE_DISABLED_FIRESTORE'
                      ? t.firebaseBanner.serviceDisabledNotice
                      : firebaseNotice}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFirebaseNotice(null)}
                className="p-1 rounded-[10px] hover:bg-rose-200/50 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Confirmation Toast */}
        {toastMessage && (
          <div className="fixed bottom-5 end-5 z-50 bg-[#102c40] text-[#dbff00] border border-[#dbff00]/40 px-4 py-3 rounded-[14px] kril-shadow-2 flex items-center gap-2.5 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{toastMessage}</span>
          </div>
        )}

        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          <ErrorBoundary
            language={language}
            onReset={() => handleNavigateView('marketplace')}
          >
            {activeView === 'marketplace' && (
              <>
                <HeroSection
                  language={language}
                  searchQuery={searchQuery}
                  selectedCity={selectedCity}
                  selectedCategory={selectedCategory}
                  startDate={preferredStartDate}
                  cities={allCities}
                  itemsCount={publicEquipment.length}
                  onToggleLanguage={setLanguage}
                  onSearchChange={setSearchQuery}
                  onCityChange={setSelectedCity}
                  onSelectCategory={setSelectedCategory}
                  onStartDateChange={setPreferredStartDate}
                  onBrowseCatalog={() => handleNavigateView('marketplace', 'catalog')}
                  onListGear={handleOpenListGear}
                  onOpenAdmin={() => handleNavigateView('admin')}
                  onOpenFounder={() => handleNavigateView('founder')}
                />
                <AboutSection language={language} citiesCount={allCities.length} />
                <CategoriesShowcase
                  language={language}
                  equipment={publicEquipment}
                  selectedCategory={selectedCategory}
                  onSelectCategory={(cat) => {
                    setSelectedCategory(cat);
                    handleNavigateView('marketplace', 'catalog');
                  }}
                />
                <CatalogSection
                  language={language}
                  items={filteredEquipment}
                  totalCatalogCount={publicEquipment.length}
                  cities={allCities}
                  cart={cart}
                  favoriteIds={favoriteIds}
                  reviews={reviews}
                  verifiedOwnerIds={verifiedOwnerIds}
                  userGeoCoords={userGeoCoords}
                  geoLoading={geoLoading}
                  geoError={geoError}
                  searchQuery={searchQuery}
                  selectedCategory={selectedCategory}
                  selectedCity={selectedCity}
                  sortOption={sortOption}
                  availableOnly={availableOnly}
                  maxPriceMad={maxPriceMad}
                  isFirebaseConfigured={isFirebaseConfigured}
                  seedingCatalog={seedingCatalog}
                  onSearchChange={setSearchQuery}
                  onCategoryChange={setSelectedCategory}
                  onCityChange={setSelectedCity}
                  onSortChange={setSortOption}
                  onAvailableOnlyChange={setAvailableOnly}
                  onMaxPriceChange={setMaxPriceMad}
                  onRequestGeolocation={handleRequestGeolocation}
                  onResetFilters={handleResetFilters}
                  onSelectItem={(item) => setSelectedItemId(item.id)}
                  onQuickAdd={handleQuickAdd}
                  onToggleFavorite={handleToggleFavorite}
                  onSeedCatalog={() => void handleSeedCatalog()}
                  onListGear={handleOpenListGear}
                />
                <HowItWorksSection
                  language={language}
                  onBrowseCatalog={() => handleNavigateView('marketplace', 'catalog')}
                  onListGear={handleOpenListGear}
                />
                <TrustSafetySection language={language} />
                <TestimonialsSection language={language} reviews={reviews} />
                <FaqSection language={language} />
              </>
            )}

            {activeView === 'favorites' && (
              <Suspense
                fallback={
                  <div className="max-w-[1320px] mx-auto px-4 py-16">
                    <div className="h-64 rounded-[24px] bg-[#102c40]/8 dark:bg-white/6 animate-pulse" />
                  </div>
                }
              >
                <FavoritesView
                language={language}
                favoriteItems={favoriteItems}
                cart={cart}
                onBackToMarketplace={() => handleNavigateView('marketplace')}
                onSelectItem={(item) => {
                  setSelectedItemId(item.id);
                  handleNavigateView('marketplace');
                }}
                onQuickAdd={handleQuickAdd}
                  onToggleFavorite={handleToggleFavorite}
                />
              </Suspense>
            )}

            {activeView === 'account' && (
              <Suspense
                fallback={
                  <div className="max-w-[1320px] mx-auto px-4 py-16">
                    <div className="h-64 rounded-[24px] bg-[#102c40]/8 dark:bg-white/6 animate-pulse" />
                  </div>
                }
              >
                <AccountView
                language={language}
                userProfile={userProfile}
                effectiveRole={effectiveRole}
                myEquipment={myEquipment}
                myBookings={myBookings}
                favoriteItems={favoriteItems}
                reviews={reviews}
                disputes={disputes}
                knownUsers={founderUsers}
                isFirebaseConfigured={isFirebaseConfigured}
                authEmailVerified={authEmailVerified}
                onResendVerificationEmail={handleResendVerificationEmail}
                onRefreshVerificationStatus={handleRefreshVerificationStatus}
                onBackToMarketplace={() => handleNavigateView('marketplace')}
                onOpenAuth={() => {
                  setAuthGateContext('default');
                  setIsAuthOpen(true);
                }}
                onOpenListGear={handleOpenListGear}
                onEditListing={(eq) => {
                  setEditingEquipment(eq);
                  setIsListModalOpen(true);
                }}
                onTogglePause={handleTogglePause}
                onOpenOwnerDashboard={() => handleNavigateView('owner-dashboard')}
                onSignOut={handleSignOut}
                onAdjustStock={(id, delta) => void handleAdjustStock(id, delta)}
                onDeleteEquipment={handleDeleteEquipment}
                onToggleFavorite={handleToggleFavorite}
                onSelectItem={(item) => {
                  setSelectedItemId(item.id);
                  handleNavigateView('marketplace');
                }}
                onUpdatePhone={handleUpdatePhone}
                onSubmitCinVerification={handleSubmitCinVerification}
                onOpenReviewModal={(booking, existingRev) => {
                  setReviewModalBooking(booking);
                  setEditingReview(existingRev ?? null);
                }}
                onOpenContract={(booking) => setContractBooking(booking)}
                onCancelBooking={handleCancelBooking}
                onOpenChat={(booking) => setChatBooking(booking)}
                onOpenDispute={(booking) => setDisputeBooking(booking)}
                onUpdateNotificationPrefs={handleUpdateNotificationPrefs}
                  onUnblockUser={handleUnblockUser}
                />
              </Suspense>
            )}

            {activeView === 'owner-dashboard' && (
              <Suspense
                fallback={
                  <div className="max-w-[1320px] mx-auto px-4 py-16">
                    <div className="h-64 rounded-[24px] bg-[#102c40]/8 dark:bg-white/6 animate-pulse" />
                  </div>
                }
              >
                <OwnerDashboard
                language={language}
                userProfile={userProfile}
                myEquipment={myEquipment}
                ownerBookings={ownerBookings}
                disputes={disputes}
                onBackToMarketplace={() => handleNavigateView('marketplace')}
                onOpenAuth={() => {
                  setAuthGateContext('default');
                  setIsAuthOpen(true);
                }}
                onOpenListGear={handleOpenListGear}
                onEditListing={(eq) => {
                  setEditingEquipment(eq);
                  setIsListModalOpen(true);
                }}
                onTogglePause={handleTogglePause}
                onOpenContract={(booking) => setContractBooking(booking)}
                onUpdateBookingStatus={handleUpdateBookingStatus}
                onUpdateCautionStatus={(id, cs) =>
                  void handleUpdateCautionStatus(id, cs)
                }
                onOpenChat={(booking) => setChatBooking(booking)}
                onOpenDispute={(booking) => setDisputeBooking(booking)}
                onUpdateEquipmentPhotos={handleUpdateEquipmentPhotos}
                  onAdjustStock={(id, delta) => void handleAdjustStock(id, delta)}
                />
              </Suspense>
            )}

            {activeView === 'admin' && (
              <Suspense
                fallback={
                  <div className="max-w-[1320px] mx-auto px-4 py-16">
                    <div className="h-64 rounded-[24px] bg-[#102c40]/8 dark:bg-white/6 animate-pulse" />
                  </div>
                }
              >
                <AdminPanel
                language={language}
                equipment={equipment}
                bookings={bookings}
                cities={allCities}
                verifications={verifications}
                reports={reports}
                disputes={disputes}
                users={founderUsers}
                contactMessages={contactMessages}
                auditLogs={auditLogs}
                isFirebaseConfigured={isFirebaseConfigured}
                userProfile={userProfile}
                effectiveRole={effectiveRole}
                seedingCatalog={seedingCatalog}
                navigationIntent={adminIntent}
                onClearNavigationIntent={handleClearAdminIntent}
                onToggleLanguage={setLanguage}
                onBackToMarketplace={() => handleNavigateView('marketplace')}
                onOpenFounder={() => handleNavigateView('founder')}
                onOpenAuth={() => {
                  setAuthGateContext('default');
                  setIsAuthOpen(true);
                }}
                onEnableLocalPreviewRole={handleEnableLocalPreviewRole}
                onSeedCatalog={handleSeedCatalog}
                onUpdateBookingStatus={(id, st) =>
                  void handleUpdateBookingStatus(id, st)
                }
                onUpdateCautionStatus={(id, cs) =>
                  void handleUpdateCautionStatus(id, cs)
                }
                onReviewVerification={handleReviewVerification}
                onAdjustStock={(id, delta) => void handleAdjustStock(id, delta)}
                onUpdateEquipment={handleUpdateEquipment}
                onDeleteEquipment={handleDeleteEquipment}
                onAddCity={handleAddCity}
                onTogglePauseEquipment={handleTogglePause}
                onUpdateReportStatus={handleUpdateReportStatus}
                onUpdateDisputeStatus={handleUpdateDisputeStatus}
                onToggleUserBan={handleToggleUserBan}
                onUpdateContactMessageStatus={handleUpdateContactMessageStatus}
                  onDeleteContactMessage={handleDeleteContactMessage}
                />
              </Suspense>
            )}

            {activeView === 'founder' && (
              <Suspense
                fallback={
                  <div className="max-w-[1320px] mx-auto px-4 py-16">
                    <div className="h-64 rounded-[24px] bg-[#102c40]/8 dark:bg-white/6 animate-pulse" />
                  </div>
                }
              >
                <FounderDashboard
                language={language}
                equipment={equipment}
                bookings={bookings}
                cities={allCities}
                users={founderUsers}
                userProfile={userProfile}
                effectiveRole={effectiveRole}
                isFirebaseConfigured={isFirebaseConfigured}
                authEmailVerified={authEmailVerified}
                onToggleLanguage={setLanguage}
                onBackToMarketplace={() => handleNavigateView('marketplace')}
                onOpenAdmin={handleOpenAdminWithIntent}
                onOpenAuth={() => {
                  setAuthGateContext('default');
                  setIsAuthOpen(true);
                }}
                onEnableLocalFounderPreview={() =>
                  handleEnableLocalPreviewRole('founder')
                }
                onUpdateUserRole={handleUpdateUserRole}
                  onLookupUser={handleLookupUser}
                />
              </Suspense>
            )}

            {(activeView === 'cgu' ||
              activeView === 'privacy' ||
              activeView === 'legal' ||
              activeView === 'contact') && (
              <Suspense
                fallback={
                  <div className="max-w-[1320px] mx-auto px-4 py-16">
                    <div className="h-64 rounded-[24px] bg-[#102c40]/8 dark:bg-white/6 animate-pulse" />
                  </div>
                }
              >
                <LegalPagesView
                  view={activeView}
                  language={language}
                  onBackToMarketplace={() => handleNavigateView('marketplace')}
                  onSubmitContactMessage={handleSubmitContactMessage}
                />
              </Suspense>
            )}
          </ErrorBoundary>
        </main>

        <Footer
          language={language}
          cities={allCities}
          onNavigateView={handleNavigateView}
          onSelectCategory={setSelectedCategory}
          onToggleLanguage={setLanguage}
        />

        <Suspense fallback={null}>
          <ItemDetailModal
          item={selectedItem}
          allEquipment={publicEquipment}
          bookings={bookings}
          reviews={reviews}
          verifiedOwnerIds={verifiedOwnerIds}
          userProfile={userProfile}
          isFavorite={selectedItem ? favoriteIds.has(selectedItem.id) : false}
          language={language}
          quantityInCart={selectedItemQtyInCart}
          startDate={preferredStartDate || getTodayDateString()}
          rentalDays={rentalDays}
          onStartDateChange={setPreferredStartDate}
          onRentalDaysChange={setRentalDays}
          onSelectItem={(eq) => setSelectedItemId(eq.id)}
          onToggleFavorite={handleToggleFavorite}
          onShareItem={handleShareListing}
          onReportItem={handleOpenReport}
          onClose={() => setSelectedItemId(null)}
          onAddToRequest={handleAddToCart}
          onOpenCart={() => {
            setLastConfirmedBooking(null);
            setBookingError(null);
            setIsCartOpen(true);
          }}
        />

        <RentalCartDrawer
          isOpen={isCartOpen}
          language={language}
          cities={allCities}
          cart={cart}
          equipment={equipment}
          bookings={bookings}
          rentalDays={rentalDays}
          preferredStartDate={preferredStartDate}
          userProfile={userProfile}
          bookingSubmitting={bookingSubmitting}
          bookingError={bookingError}
          lastConfirmedBooking={lastConfirmedBooking}
          canOpenAdmin={effectiveRole === 'admin' || effectiveRole === 'founder'}
          onClose={() => setIsCartOpen(false)}
          onUpdateCartQuantity={handleUpdateCartQuantity}
          onRemoveFromCart={handleRemoveFromCart}
          onRentalDaysChange={setRentalDays}
          onSubmitBooking={handleSubmitBooking}
          onClearConfirmation={() => setLastConfirmedBooking(null)}
          onOpenContract={(booking) => setContractBooking(booking)}
          onOpenAdmin={() => handleNavigateView('admin')}
          onOpenAccount={() => handleNavigateView('account')}
        />

        <AuthModal
          isOpen={isAuthOpen}
          language={language}
          cities={allCities}
          gateContext={authGateContext}
          isFirebaseConfigured={isFirebaseConfigured}
          onClose={() => {
            setIsAuthOpen(false);
            setPendingAuthAction(null);
          }}
          onEmailSignIn={handleEmailSignIn}
          onEmailSignUp={handleEmailSignUp}
          onGoogleSignIn={handleGoogleSignIn}
          onDemoLogin={clientEnv.demoMode ? handleDemoLogin : undefined}
        />

        <ListEquipmentModal
          isOpen={isListModalOpen}
          language={language}
          cities={allCities}
          defaultCity={userProfile?.city}
          ownerUid={userProfile?.uid}
          editingItem={editingEquipment}
          onClose={() => {
            setIsListModalOpen(false);
            setEditingEquipment(null);
          }}
          onCreateListing={handleCreateListing}
          onSaveEdit={handleSaveListingEdit}
        />

        <ReviewModal
          booking={reviewModalBooking}
          existingReview={editingReview}
          equipment={equipment}
          language={language}
          onClose={() => {
            setReviewModalBooking(null);
            setEditingReview(null);
          }}
          onSubmitReview={handleSubmitReview}
          onUpdateReview={handleUpdateReview}
        />

        <PrintableContractModal
          booking={contractBooking}
          language={language}
          ownerName={
            contractBooking
              ? equipment.find(
                  (eq) => eq.id === contractBooking.items[0]?.equipmentId
                )?.ownerName ??
                founderUsers.find(
                  (u) => u.uid === contractBooking.ownerIds?.[0]
                )?.displayName
              : undefined
          }
          onClose={() => setContractBooking(null)}
        />

        <ReportListingModal
          item={reportingItem}
          language={language}
          submitting={reportSubmitting}
          onClose={() => setReportingItem(null)}
          onSubmit={handleSubmitReport}
        />

        {(() => {
          const otherUid =
            chatBooking && userProfile
              ? getBookingOtherParticipantUid(chatBooking, userProfile.uid) ??
                equipment.find(
                  (eq) => eq.id === chatBooking.items[0]?.equipmentId
                )?.ownerId ??
                null
              : null;
          const isRenterOther = Boolean(
            chatBooking &&
              otherUid &&
              (chatBooking.customerUid === otherUid ||
                chatBooking.userId === otherUid)
          );
          const otherProfile = otherUid
            ? founderUsers.find((u) => u.uid === otherUid)
            : undefined;
          const otherName = chatBooking
            ? isRenterOther
              ? chatBooking.fullName
              : otherProfile?.displayName ??
                equipment.find(
                  (eq) => eq.id === chatBooking.items[0]?.equipmentId
                )?.ownerName ??
                'Membre KriL'
            : '';
          const isBlockedByMe = Boolean(
            otherUid && userProfile?.blockedUids?.includes(otherUid)
          );
          const isBlockedByOther = Boolean(
            userProfile && otherProfile?.blockedUids?.includes(userProfile.uid)
          );
          const chatMessages = chatBooking
            ? isFirebaseConfigured
              ? liveChatMessages
              : (previewChatMessages[chatBooking.id] ?? [])
            : [];

          return (
            <BookingChatDrawer
              isOpen={Boolean(chatBooking)}
              booking={chatBooking}
              messages={chatMessages}
              currentUser={userProfile}
              otherParticipantName={otherName}
              otherParticipantUid={otherUid}
              isBlockedByMe={isBlockedByMe}
              isBlockedByOther={isBlockedByOther}
              language={language}
              onClose={() => setChatBooking(null)}
              onSendMessage={handleSendChatMessage}
              onToggleBlockUser={handleToggleBlockUser}
            />
          );
        })()}

        <DisputeModal
          booking={disputeBooking}
          language={language}
          submitting={disputeSubmitting}
          onClose={() => setDisputeBooking(null)}
          onSubmit={handleSubmitDispute}
        />
        </Suspense>

        <Suspense fallback={null}>
          <AssistantDrawer
          language={language}
          equipment={publicEquipment}
          bookings={bookings}
          selectedCity={selectedCity}
          pageContext={{
            view: activeView,
            openItemId: selectedItemId ?? undefined,
            openItemTitle: selectedItemId
              ? publicEquipment.find((e) => e.id === selectedItemId)?.title
              : undefined,
            cartTitles: cart
              .map((c) => publicEquipment.find((e) => e.id === c.equipmentId)?.title)
              .filter((x): x is string => Boolean(x)),
          }}
          userProfile={userProfile}
          isFirebaseConfigured={isFirebaseConfigured}
          firestoreReady={firestoreReady}
          onSelectItem={(item) => setSelectedItemId(item.id)}
          onQuickAdd={handleQuickAdd}
          onNavigate={(view) => {
            if (view === 'cart') setIsCartOpen(true);
            else if (view === 'list-equipment') handleOpenListGear();
            else handleNavigateView(view as AppView);
          }}
        />
        </Suspense>

        {pendingOwnerCartSwap && (
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-[#071520]/70 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="single-owner-modal-title"
            onClick={() => setPendingOwnerCartSwap(null)}
          >
            <div
              className="w-full max-w-md bg-white/95 dark:bg-[#0b1f2e]/95 backdrop-blur-xl border border-[#102c40]/15 dark:border-white/15 rounded-[24px] kril-shadow-3 p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-1.5">
                <h2
                  id="single-owner-modal-title"
                  className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]"
                >
                  {t.cart.singleOwnerModalTitle}
                </h2>
                <p className="text-xs leading-relaxed text-[#102c40]/80 dark:text-[#f7fafc]/80">
                  {t.cart.singleOwnerModalBody(
                    getPersonName(
                      cart
                        .map((entry) =>
                          equipment.find((eq) => eq.id === entry.equipmentId)
                        )
                        .find((eq): eq is EquipmentItem => Boolean(eq))
                        ?.ownerName ?? 'Propriétaire KriL'
                    ),
                    getPersonName(pendingOwnerCartSwap.item.ownerName)
                  )}
                </p>
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingOwnerCartSwap(null)}
                  className="px-4 py-2.5 min-h-[42px] rounded-[12px] text-xs font-bold border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] cursor-pointer"
                >
                  {t.cart.singleOwnerKeepBtn}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmOwnerCartSwap}
                  className="kril-btn-primary px-5 py-2.5 min-h-[42px] text-xs cursor-pointer"
                >
                  {t.cart.singleOwnerReplaceBtn}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
