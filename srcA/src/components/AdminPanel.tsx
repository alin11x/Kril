import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { KpiDashboard } from './KpiDashboard';
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  BarChart3,
  Check,
  Database,
  Flag,
  History,
  Inbox,
  Lock,
  MapPin,
  Minus,
  Pause,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CAUTION_STATUS_LABELS,
  COPY,
  STATUS_LABELS,
  VERIFICATION_STATUS_LABELS,
  formatMad,
  getEquipmentTitle,
  getPersonName,
} from '../i18n/translations';
import { translateConditionToDarija } from '../lib/krilService';
import type {
  AdminNavigationIntent,
  AuditLogRecord,
  Booking,
  BookingStatus,
  CautionStatus,
  ContactMessageRecord,
  DisputeRecord,
  EquipmentItem,
  Language,
  ReportRecord,
  UserProfile,
  UserRole,
  VerificationRequest,
} from '../types';
import { EquipmentVisual } from './EquipmentVisual';

const BOOKING_STATUSES: BookingStatus[] = [
  'En attente',
  'Confirmée',
  'Remise',
  'À vérifier',
  'Terminée',
  'Refusée',
];

const CAUTION_STATUSES: CautionStatus[] = [
  'en_attente',
  'recue',
  'restituee',
  'retenue_partielle',
];

const CONDITIONS = ['Comme neuf', 'Excellent état', 'Bon état'] as const;

function statusStyle(status: BookingStatus): string {
  switch (status) {
    case 'En attente':
      return 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-500/40';
    case 'Confirmée':
      return 'bg-[#dbff00] text-[#102c40] border-[#102c40]/20 dark:border-[#dbff00]';
    case 'En cours (remise faite)':
    case 'Remise':
      return 'bg-emerald-50 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500/40';
    case 'À vérifier':
      return 'bg-sky-50 text-sky-900 border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-500/40';
    case 'Terminée':
      return 'bg-[#102c40]/8 text-[#102c40]/75 border-[#102c40]/15 dark:bg-white/10 dark:text-[#f7fafc]/80 dark:border-white/15';
    case 'Refusée':
    case 'Annulée':
      return 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-500/40';
  }
}

interface AdminPanelProps {
  language: Language;
  equipment: EquipmentItem[];
  bookings: Booking[];
  cities: string[];
  verifications: VerificationRequest[];
  reports?: ReportRecord[];
  disputes?: DisputeRecord[];
  users?: UserProfile[];
  contactMessages?: ContactMessageRecord[];
  auditLogs?: AuditLogRecord[];
  isFirebaseConfigured: boolean;
  userProfile: UserProfile | null;
  effectiveRole: UserRole | 'guest';
  seedingCatalog: boolean;
  navigationIntent: AdminNavigationIntent | null;
  onClearNavigationIntent: () => void;
  onToggleLanguage: (lang: Language) => void;
  onBackToMarketplace: () => void;
  onOpenFounder: () => void;
  onOpenAuth: () => void;
  onEnableLocalPreviewRole: (role: 'admin' | 'founder') => void;
  onSeedCatalog: () => Promise<void> | void;
  onUpdateBookingStatus: (bookingId: string, status: BookingStatus) => void;
  onUpdateCautionStatus: (bookingId: string, status: CautionStatus) => void;
  onReviewVerification: (
    targetUid: string,
    decision: 'verified' | 'rejected'
  ) => Promise<void> | void;
  onAdjustStock: (equipmentId: string, delta: number) => void;
  onUpdateEquipment: (
    equipmentId: string,
    patch: Partial<
      Pick<
        EquipmentItem,
        'title' | 'dailyPriceMad' | 'cautionMad' | 'city' | 'condition'
      >
    >
  ) => Promise<void>;
  onDeleteEquipment: (equipmentId: string) => Promise<void>;
  onAddCity: (cityName: string) => Promise<void>;
  onTogglePauseEquipment?: (
    equipmentId: string,
    paused: boolean
  ) => Promise<void> | void;
  onUpdateReportStatus?: (
    reportId: string,
    status: ReportRecord['status'],
    resolutionNote?: string
  ) => Promise<void>;
  onUpdateDisputeStatus?: (
    disputeId: string,
    status: DisputeRecord['status'],
    resolutionNote?: string
  ) => Promise<void>;
  onToggleUserBan?: (
    targetUid: string,
    isBanned: boolean,
    banReason?: string
  ) => Promise<void>;
  onUpdateContactMessageStatus?: (
    messageId: string,
    status: ContactMessageRecord['status']
  ) => Promise<void>;
  onDeleteContactMessage?: (messageId: string) => Promise<void>;
}

export function AdminPanel({
  language,
  equipment,
  bookings,
  cities,
  verifications,
  reports = [],
  disputes = [],
  users = [],
  contactMessages = [],
  auditLogs = [],
  isFirebaseConfigured,
  userProfile,
  effectiveRole,
  seedingCatalog,
  navigationIntent,
  onClearNavigationIntent,
  onToggleLanguage,
  onBackToMarketplace,
  onOpenFounder,
  onOpenAuth,
  onEnableLocalPreviewRole,
  onSeedCatalog,
  onUpdateBookingStatus,
  onUpdateCautionStatus,
  onReviewVerification,
  onAdjustStock,
  onUpdateEquipment,
  onDeleteEquipment,
  onAddCity,
  onTogglePauseEquipment,
  onUpdateReportStatus,
  onUpdateDisputeStatus,
  onToggleUserBan,
  onUpdateContactMessageStatus,
  onDeleteContactMessage,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<
    | 'bookings'
    | 'inventory'
    | 'cities'
    | 'verifications'
    | 'moderation'
    | 'users'
    | 'messages'
    | 'audit'
    | 'kpi'
  >('bookings');
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'ALL'>('ALL');
  const [bookingSearch, setBookingSearch] = useState('');
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'low' | 'out'>(
    'all'
  );
  const [reviewingUid, setReviewingUid] = useState<string | null>(null);
  const [zoomedCinPhoto, setZoomedCinPhoto] = useState<string | null>(null);

  // Inventory inline editing & delete confirmation state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCaution, setEditCaution] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editCondition, setEditCondition] = useState('Excellent état');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Cities tab state
  const [newCityName, setNewCityName] = useState('');
  const [addingCity, setAddingCity] = useState(false);
  const [cityError, setCityError] = useState<string | null>(null);

  // Phase 5 moderation / users / messages / audit filters & notes
  const [reportFilter, setReportFilter] = useState<ReportRecord['status'] | 'ALL'>('ALL');
  const [moderationNotes, setModerationNotes] = useState<Record<string, string>>({});
  const [moderationBusyId, setModerationBusyId] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [banReasonDrafts, setBanReasonDrafts] = useState<Record<string, string>>({});
  const [userBusyUid, setUserBusyUid] = useState<string | null>(null);
  const [messageFilter, setMessageFilter] = useState<ContactMessageRecord['status'] | 'ALL'>('ALL');
  const [messageBusyId, setMessageBusyId] = useState<string | null>(null);
  const [auditSearch, setAuditSearch] = useState('');

  const t = COPY[language];

  const hasAdminAccess =
    effectiveRole === 'admin' || effectiveRole === 'founder';
  const canMutate = hasAdminAccess;

  useEffect(() => {
    if (!navigationIntent) return;
    if (
      navigationIntent.tab === 'bookings' ||
      navigationIntent.tab === 'inventory' ||
      navigationIntent.tab === 'cities' ||
      navigationIntent.tab === 'verifications' ||
      navigationIntent.tab === 'moderation' ||
      navigationIntent.tab === 'users' ||
      navigationIntent.tab === 'messages' ||
      navigationIntent.tab === 'audit'
    ) {
      setActiveTab(navigationIntent.tab);
    }
    if (navigationIntent.statusFilter) {
      setStatusFilter(navigationIntent.statusFilter);
    }
    if (navigationIntent.inventoryFilter) {
      setInventoryFilter(navigationIntent.inventoryFilter);
    }
    onClearNavigationIntent();
  }, [navigationIntent, onClearNavigationIntent]);

  const totalBookings = bookings.length;
  const pendingBookings = bookings.filter((b) => b.status === 'En attente').length;
  const totalUnits = equipment.reduce((sum, item) => sum + item.availableUnits, 0);
  const lowStockCount = equipment.filter((item) => item.availableUnits < 2).length;
  const outOfStockCount = equipment.filter(
    (item) => item.availableUnits === 0
  ).length;

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.fullName.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, bookingSearch]);

  const visibleEquipment = useMemo(() => {
    if (inventoryFilter === 'low') {
      return equipment.filter((item) => item.availableUnits < 2);
    }
    if (inventoryFilter === 'out') {
      return equipment.filter((item) => item.availableUnits === 0);
    }
    return equipment;
  }, [equipment, inventoryFilter]);

  const startEditing = (item: EquipmentItem) => {
    setConfirmDeleteId(null);
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditPrice(String(item.dailyPriceMad));
    setEditCaution(String(item.cautionMad));
    setEditCity(item.city);
    setEditCondition(item.condition);
  };

  const handleSaveEdit = async (equipmentId: string) => {
    if (!canMutate) return;
    const price = Math.max(10, Math.round(Number(editPrice) || 10));
    const caution = Math.max(0, Math.round(Number(editCaution) || 0));
    const title = editTitle.trim();
    if (title.length < 3) return;
    setSavingEdit(true);
    try {
      await onUpdateEquipment(equipmentId, {
        title,
        dailyPriceMad: price,
        cautionMad: caution,
        city: editCity.trim() || 'Casablanca',
        condition: editCondition,
      });
      setEditingId(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddCitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canMutate) return;
    const trimmed = newCityName.trim();
    if (trimmed.length < 2) {
      setCityError(t.admin.cities.emptyError);
      return;
    }
    setCityError(null);
    setAddingCity(true);
    try {
      await onAddCity(trimmed);
      setNewCityName('');
    } finally {
      setAddingCity(false);
    }
  };

  if (!hasAdminAccess) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
      >
        <div className="kril-glass rounded-[24px] p-7 sm:p-10 text-center space-y-5 kril-shadow-2">
          <div className="w-12 h-12 rounded-[14px] bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.admin.accessDenied.title}
            </h1>
            <p className="text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75 leading-relaxed max-w-lg mx-auto">
              {t.admin.accessDenied.body}
            </p>
          </div>

          {isFirebaseConfigured && userProfile && (
            <div className="bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/12 dark:border-white/12 rounded-[14px] px-4 py-3 text-xs font-mono text-[#102c40] dark:text-[#f7fafc] break-all">
              {t.admin.accessDenied.uidLabel}{' '}
              <span className="font-bold text-[#14907f] dark:text-[#dbff00]">
                users/{userProfile.uid}
              </span>{' '}
              → role: &quot;admin&quot; | &quot;founder&quot;
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {!userProfile && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="kril-btn-primary px-5 py-2.5 min-h-[44px] text-xs cursor-pointer"
              >
                {t.admin.accessDenied.signInBtn}
              </button>
            )}
            {!isFirebaseConfigured && (
              <>
                <button
                  type="button"
                  onClick={() => onEnableLocalPreviewRole('admin')}
                  className="kril-btn-primary px-4 py-2.5 min-h-[44px] text-xs cursor-pointer"
                >
                  {t.admin.accessDenied.previewAdminBtn}
                </button>
                <button
                  type="button"
                  onClick={() => onEnableLocalPreviewRole('founder')}
                  className="kril-btn px-4 py-2.5 min-h-[44px] text-xs font-bold rounded-[14px] bg-[#102c40] text-[#dbff00] dark:bg-white/10 dark:text-[#dbff00] border border-[#102c40]/20 dark:border-[#dbff00]/35 cursor-pointer"
                >
                  {t.admin.accessDenied.previewFounderBtn}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onBackToMarketplace}
              className="kril-btn inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-[14px] bg-white/80 dark:bg-[#071520] border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
              <span>{t.admin.accessDenied.backBtn}</span>
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8"
    >
      {/* Top Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#102c40]/12 dark:border-white/12">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackToMarketplace}
              className="kril-btn inline-flex items-center gap-1.5 text-xs font-bold text-[#14907f] dark:text-[#dbff00] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
              <span>{t.admin.backToStorefront}</span>
            </button>
            <span aria-hidden="true" className="text-[#102c40]/30 dark:text-white/25">
              ·
            </span>
            <span className="kril-mono-label text-[#102c40]/65 dark:text-[#f7fafc]/65">
              {t.admin.roleTag}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#102c40] dark:text-[#f7fafc]">
            {t.admin.title}
          </h1>
          <p className="text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75">
            {t.admin.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
          {effectiveRole === 'founder' && (
            <button
              type="button"
              onClick={onOpenFounder}
              className="kril-btn inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] text-xs font-bold rounded-[14px] bg-[#102c40] text-[#f7fafc] dark:bg-[#0c2030] dark:border dark:border-[#dbff00]/35 dark:text-[#dbff00] hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BarChart3 className="w-4 h-4 text-[#dbff00]" aria-hidden="true" />
              <span>{t.admin.openFounderBtn}</span>
            </button>
          )}

          <div
            role="group"
            aria-label={t.hero.langLabel}
            className="inline-flex items-center p-1 bg-[#102c40] dark:bg-[#0c2030] border border-[#102c40] dark:border-white/15 rounded-[14px]"
          >
            <button
              type="button"
              onClick={() => onToggleLanguage('fr')}
              className={`px-3 py-1.5 text-xs font-bold rounded-[10px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                language === 'fr'
                  ? 'bg-[#dbff00] text-[#102c40]'
                  : 'text-[#f7fafc]/80 hover:text-[#f7fafc]'
              }`}
            >
              FR
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('darija')}
              className={`px-3 py-1.5 text-xs font-bold rounded-[10px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                language === 'darija'
                  ? 'bg-[#dbff00] text-[#102c40]'
                  : 'text-[#f7fafc]/80 hover:text-[#f7fafc]'
              }`}
            >
              الدارجة / Darija
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#102c40] dark:bg-[#0c2030]/90 backdrop-blur-xl text-[#f7fafc] rounded-[24px] p-5 border border-[#102c40] dark:border-[#dbff00]/35 kril-shadow-2">
          <div className="kril-stat-label text-xs font-medium text-[#f7fafc]/75">
            {t.admin.kpis.totalBookings}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#dbff00] tabular-nums mt-2">
            {totalBookings}
          </div>
          <div className="text-[11px] text-[#f7fafc]/65 mt-1">
            {t.admin.kpis.totalBookingsHint}
          </div>
        </div>

        <div className="kril-glass rounded-[24px] p-5">
          <div className="kril-stat-label text-xs font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65">
            {t.admin.kpis.pendingBookings}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-amber-700 dark:text-amber-300 tabular-nums mt-2">
            {pendingBookings}
          </div>
          <div className="text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60 mt-1">
            {t.admin.kpis.pendingBookingsHint}
          </div>
        </div>

        <div className="kril-glass rounded-[24px] p-5">
          <div className="kril-stat-label text-xs font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65">
            {t.admin.kpis.totalUnits}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#102c40] dark:text-[#f7fafc] tabular-nums mt-2">
            {totalUnits}
          </div>
          <div className="text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60 mt-1">
            {t.admin.kpis.totalUnitsHint}
          </div>
        </div>

        <div className="kril-glass rounded-[24px] p-5">
          <div className="kril-stat-label text-xs font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65">
            {t.admin.kpis.lowStock}
          </div>
          <div
            className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums mt-2 ${
              lowStockCount > 0
                ? 'text-rose-700 dark:text-rose-300'
                : 'text-[#14907f] dark:text-[#dbff00]'
            }`}
          >
            {lowStockCount}
          </div>
          <div className="text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60 mt-1">
            {t.admin.kpis.lowStockHint}
          </div>
        </div>
      </div>

      {/* Section Switcher Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-[#102c40]/12 dark:border-white/12">
        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'bookings'
              ? 'border-[#102c40] dark:border-[#dbff00] text-[#102c40] dark:text-[#102c40] bg-[#dbff00]/35 dark:bg-[#dbff00] rounded-t-lg'
              : 'border-transparent text-[#102c40]/60 dark:text-[#f7fafc]/65 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
          }`}
        >
          {t.admin.tabs.bookings} ({bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'inventory'
              ? 'border-[#102c40] dark:border-[#dbff00] text-[#102c40] dark:text-[#102c40] bg-[#dbff00]/35 dark:bg-[#dbff00] rounded-t-lg'
              : 'border-transparent text-[#102c40]/60 dark:text-[#f7fafc]/65 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
          }`}
        >
          {t.admin.tabs.inventory} ({equipment.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('cities')}
          className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'cities'
              ? 'border-[#102c40] dark:border-[#dbff00] text-[#102c40] dark:text-[#102c40] bg-[#dbff00]/35 dark:bg-[#dbff00] rounded-t-lg'
              : 'border-transparent text-[#102c40]/60 dark:text-[#f7fafc]/65 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
          }`}
        >
          {t.admin.tabs.cities} ({cities.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('verifications')}
          className={`inline-flex items-center gap-1.5 px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'verifications'
              ? 'border-[#102c40] dark:border-[#dbff00] text-[#102c40] dark:text-[#102c40] bg-[#dbff00]/35 dark:bg-[#dbff00] rounded-t-lg'
              : 'border-transparent text-[#102c40]/60 dark:text-[#f7fafc]/65 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
          }`}
        >
          <BadgeCheck className="w-4 h-4" aria-hidden="true" />
          <span>
            {t.admin.tabs.verifications} (
            {verifications.filter((v) => v.status === 'pending').length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('moderation')}
          className={`inline-flex items-center gap-1.5 px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'moderation'
              ? 'border-[#102c40] dark:border-[#dbff00] text-[#102c40] dark:text-[#102c40] bg-[#dbff00]/35 dark:bg-[#dbff00] rounded-t-lg'
              : 'border-transparent text-[#102c40]/60 dark:text-[#f7fafc]/65 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
          }`}
        >
          <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          <span>
            {t.admin.tabs.moderation} (
            {reports.filter((r) => r.status === 'open').length +
              disputes.filter(
                (d) => d.status === 'open' || d.status === 'under_review'
              ).length}
            )
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-1.5 px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'users'
              ? 'border-[#102c40] dark:border-[#dbff00] text-[#102c40] dark:text-[#102c40] bg-[#dbff00]/35 dark:bg-[#dbff00] rounded-t-lg'
              : 'border-transparent text-[#102c40]/60 dark:text-[#f7fafc]/65 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
          }`}
        >
          <Users className="w-4 h-4" aria-hidden="true" />
          <span>
            {t.admin.tabs.users} ({users.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('messages')}
          className={`inline-flex items-center gap-1.5 px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'messages'
              ? 'border-[#102c40] dark:border-[#dbff00] text-[#102c40] dark:text-[#102c40] bg-[#dbff00]/35 dark:bg-[#dbff00] rounded-t-lg'
              : 'border-transparent text-[#102c40]/60 dark:text-[#f7fafc]/65 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
          }`}
        >
          <Inbox className="w-4 h-4" aria-hidden="true" />
          <span>
            {t.admin.tabs.messages} (
            {contactMessages.filter((m) => m.status === 'new').length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`inline-flex items-center gap-1.5 px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'audit'
              ? 'border-[#102c40] dark:border-[#dbff00] text-[#102c40] dark:text-[#102c40] bg-[#dbff00]/35 dark:bg-[#dbff00] rounded-t-lg'
              : 'border-transparent text-[#102c40]/60 dark:text-[#f7fafc]/65 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
          }`}
        >
          <History className="w-4 h-4" aria-hidden="true" />
          <span>
            {t.admin.tabs.audit} ({auditLogs.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('kpi')}
          className={`inline-flex items-center gap-1.5 px-4 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'kpi'
              ? 'border-[#102c40] dark:border-[#dbff00] text-[#102c40] dark:text-[#102c40] bg-[#dbff00]/35 dark:bg-[#dbff00] rounded-t-lg'
              : 'border-transparent text-[#102c40]/60 dark:text-[#f7fafc]/65 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
          }`}
        >
          <BarChart3 className="w-4 h-4" aria-hidden="true" />
          <span>{language === 'darija' ? 'المؤشرات' : language === 'en' ? 'Indicators' : 'Indicateurs'}</span>
        </button>
      </div>

      {activeTab === 'kpi' ? (
        <KpiDashboard
          language={language}
          bookings={bookings}
          equipment={equipment}
          users={users}
          isFirebaseConfigured={isFirebaseConfigured}
        />
      ) : activeTab === 'bookings' ? (
        <section className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.admin.bookings.heading}
            </h2>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              {/* Quick Booking Search */}
              <div className="relative sm:w-64">
                <Search
                  className="w-3.5 h-3.5 text-[#14907f] dark:text-[#dbff00] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder={t.admin.bookings.searchPlaceholder}
                  aria-label={t.admin.bookings.searchPlaceholder}
                  className="w-full ps-9 pe-8 py-2 min-h-[40px] text-xs bg-white/85 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 rounded-[14px] text-[#102c40] dark:text-[#f7fafc] placeholder:text-[#102c40]/45 dark:placeholder:text-[#f7fafc]/45 focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00]"
                />
                {bookingSearch && (
                  <button
                    type="button"
                    onClick={() => setBookingSearch('')}
                    aria-label={t.catalog.clearSearch}
                    className="absolute end-2 top-1/2 -translate-y-1/2 p-1 text-[#102c40]/50 dark:text-[#f7fafc]/60 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Status Filter Controls */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  className={`kril-btn !rounded-[6px] px-3 py-1.5 min-h-[36px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === 'ALL'
                      ? 'bg-[#102c40] text-[#f7fafc] dark:bg-[#dbff00] dark:text-[#102c40]'
                      : 'bg-white/80 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 text-[#102c40]/80 dark:text-[#f7fafc]/80 hover:bg-[#102c40]/5 dark:hover:bg-white/10'
                  }`}
                >
                  {t.admin.bookings.filterAll} ({bookings.length})
                </button>
                {BOOKING_STATUSES.map((st) => {
                  const count = bookings.filter((b) => b.status === st).length;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`kril-btn !rounded-[6px] px-3 py-1.5 min-h-[36px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                        statusFilter === st
                          ? 'bg-[#dbff00] text-[#102c40] kril-shadow-1'
                          : 'bg-white/80 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 text-[#102c40]/80 dark:text-[#f7fafc]/80 hover:bg-[#102c40]/5 dark:hover:bg-white/10'
                      }`}
                    >
                      {STATUS_LABELS[st][language]} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="kril-glass rounded-[24px] p-10 text-center">
              <h3 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
                {t.admin.bookings.emptyTitle}
              </h3>
              <p className="text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-1">
                {t.admin.bookings.emptyBody}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden lg:block kril-glass rounded-[24px] overflow-hidden kril-shadow-1">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="bg-[#102c40] dark:bg-[#071520] text-[#f7fafc] text-xs font-semibold">
                      <th className="py-3.5 px-4 text-start">{t.admin.bookings.customerCol}</th>
                      <th className="py-3.5 px-4 text-start">{t.admin.bookings.itemsCol}</th>
                      <th className="py-3.5 px-4 text-start">{t.admin.bookings.scheduleCol}</th>
                      <th className="py-3.5 px-4 text-end">{t.admin.bookings.amountsCol}</th>
                      <th className="py-3.5 px-4 text-start">{t.admin.bookings.statusCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#102c40]/10 dark:divide-white/10 text-sm">
                    {filteredBookings.map((booking) => (
                      <tr
                        key={booking.id}
                        className="hover:bg-white/60 dark:hover:bg-white/4 transition-colors align-top"
                      >
                        <td className="py-4 px-4">
                          <div className="font-mono text-xs font-bold text-[#14907f] dark:text-[#dbff00]/85">
                            {booking.id}
                          </div>
                          <div className="font-bold text-[#102c40] dark:text-[#f7fafc] mt-0.5">
                            {getPersonName(booking.fullName)}
                          </div>
                          <div className="font-mono text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
                            {booking.phone} · {booking.city}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <ul className="space-y-1 text-xs text-[#102c40]/85 dark:text-[#f7fafc]/85">
                            {booking.items.map((line) => (
                              <li key={line.equipmentId}>
                                <span className="font-mono font-bold text-[#14907f] dark:text-[#dbff00]">
                                  {line.quantity}×
                                </span>{' '}
                                {line.title}
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="py-4 px-4 font-mono text-xs tabular-nums text-[#102c40] dark:text-[#f7fafc]">
                          <div>{booking.startDate}</div>
                          <div className="text-[#102c40]/60 dark:text-[#f7fafc]/60 mt-0.5">
                            {t.admin.bookings.daysShort(booking.rentalDays)}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-end font-mono tabular-nums">
                          <div className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                            {formatMad(booking.rentalSubtotalMad)}
                          </div>
                          <div className="text-xs text-[#102c40]/60 dark:text-[#f7fafc]/60 mt-0.5">
                            {t.admin.bookings.cautionShort}:{' '}
                            {formatMad(booking.totalCautionMad)}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex flex-col gap-1.5 items-start">
                            <span
                              className={`inline-block kril-mono-label font-bold px-2 py-0.5 rounded-[6px] border whitespace-nowrap ${statusStyle(
                                booking.status
                              )}`}
                            >
                              {STATUS_LABELS[booking.status][language]}
                            </span>
                            <select
                              disabled={!canMutate}
                              value={booking.status}
                              onChange={(e) =>
                                onUpdateBookingStatus(
                                  booking.id,
                                  e.target.value as BookingStatus
                                )
                              }
                              aria-label={`${t.admin.bookings.statusCol} — ${getPersonName(booking.fullName)}`}
                              className="text-xs font-semibold px-2.5 py-1.5 rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                            >
                              {BOOKING_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {STATUS_LABELS[st][language]}
                                </option>
                              ))}
                            </select>
                            <select
                              disabled={!canMutate}
                              value={booking.cautionStatus ?? 'en_attente'}
                              onChange={(e) =>
                                onUpdateCautionStatus(
                                  booking.id,
                                  e.target.value as CautionStatus
                                )
                              }
                              aria-label={`${t.admin.bookings.cautionCol} — ${booking.id}`}
                              className="text-[11px] font-mono px-2.5 py-1 rounded-[12px] border border-[#102c40]/15 dark:border-white/15 bg-white/80 dark:bg-[#0c2030] text-[#102c40] dark:text-[#dbff00] cursor-pointer disabled:opacity-45"
                            >
                              {CAUTION_STATUSES.map((cs) => (
                                <option key={cs} value={cs}>
                                  {CAUTION_STATUS_LABELS[cs][language]}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile / Tablet Cards */}
              <div className="lg:hidden space-y-3">
                {filteredBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="kril-glass rounded-[24px] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs text-[#14907f] dark:text-[#dbff00]/85">
                          {booking.id}
                        </span>
                        <h3 className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                          {getPersonName(booking.fullName)}
                        </h3>
                        <p className="font-mono text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70">
                          {booking.phone} · {booking.city}
                        </p>
                      </div>
                      <span
                        className={`kril-mono-label font-bold px-2 py-0.5 rounded-[6px] border shrink-0 whitespace-nowrap ${statusStyle(
                          booking.status
                        )}`}
                      >
                        {STATUS_LABELS[booking.status][language]}
                      </span>
                    </div>

                    <div className="text-xs text-[#102c40]/85 dark:text-[#f7fafc]/85 space-y-1 pt-2 border-t border-[#102c40]/10 dark:border-white/10">
                      {booking.items.map((line) => (
                        <div key={line.equipmentId}>
                          <span className="font-mono font-bold text-[#14907f] dark:text-[#dbff00]">
                            {line.quantity}×
                          </span>{' '}
                          {line.title}
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#102c40]/10 dark:border-white/10 text-xs">
                      <span className="font-mono text-[#102c40]/70 dark:text-[#f7fafc]/70 tabular-nums">
                        {booking.startDate} ·{' '}
                        {t.admin.bookings.daysShort(booking.rentalDays)}
                      </span>
                      <div className="font-mono text-end tabular-nums">
                        <span className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                          {formatMad(booking.rentalSubtotalMad)}
                        </span>
                        <span className="text-[#102c40]/60 dark:text-[#f7fafc]/60 ms-2">
                          ({t.admin.bookings.cautionShort}:{' '}
                          {formatMad(booking.totalCautionMad)})
                        </span>
                      </div>
                    </div>

                    <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        disabled={!canMutate}
                        value={booking.status}
                        onChange={(e) =>
                          onUpdateBookingStatus(
                            booking.id,
                            e.target.value as BookingStatus
                          )
                        }
                        aria-label={`${t.admin.bookings.statusCol} — ${getPersonName(booking.fullName)}`}
                        className="w-full min-h-[42px] text-xs font-bold px-3 py-2 rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {BOOKING_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {STATUS_LABELS[st][language]}
                          </option>
                        ))}
                      </select>

                      <select
                        disabled={!canMutate}
                        value={booking.cautionStatus ?? 'en_attente'}
                        onChange={(e) =>
                          onUpdateCautionStatus(
                            booking.id,
                            e.target.value as CautionStatus
                          )
                        }
                        aria-label={`${t.admin.bookings.cautionCol} — ${booking.id}`}
                        className="w-full min-h-[42px] text-xs font-mono px-3 py-2 rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-white/80 dark:bg-[#0c2030] text-[#102c40] dark:text-[#dbff00] disabled:opacity-45"
                      >
                        {CAUTION_STATUSES.map((cs) => (
                          <option key={cs} value={cs}>
                            {CAUTION_STATUS_LABELS[cs][language]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      ) : activeTab === 'inventory' ? (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
                {t.admin.inventory.heading}
              </h2>
              <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
                {t.admin.inventory.subheading}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isFirebaseConfigured && equipment.length === 0 && (
                <button
                  type="button"
                  disabled={seedingCatalog}
                  onClick={() => void onSeedCatalog()}
                  className="kril-btn inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-bold rounded-md bg-[#dbff00] text-[#102c40] cursor-pointer disabled:opacity-60"
                >
                  <Database className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{seedingCatalog ? t.firebaseBanner.seedingLabel : t.admin.seedBtn}</span>
                </button>
              )}

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setInventoryFilter('all')}
                  className={`kril-btn !rounded-[6px] px-3 py-1.5 min-h-[36px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    inventoryFilter === 'all'
                      ? 'bg-[#102c40] text-[#f7fafc] dark:bg-[#dbff00] dark:text-[#102c40]'
                      : 'bg-white/80 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 text-[#102c40]/80 dark:text-[#f7fafc]/80 hover:bg-[#102c40]/5 dark:hover:bg-white/10'
                  }`}
                >
                  {t.admin.inventory.filterAll} ({equipment.length})
                </button>
                <button
                  type="button"
                  onClick={() => setInventoryFilter('low')}
                  className={`kril-btn !rounded-[6px] px-3 py-1.5 min-h-[36px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    inventoryFilter === 'low'
                      ? 'bg-[#dbff00] text-[#102c40] kril-shadow-1'
                      : 'bg-white/80 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 text-[#102c40]/80 dark:text-[#f7fafc]/80 hover:bg-[#102c40]/5 dark:hover:bg-white/10'
                  }`}
                >
                  {t.admin.inventory.filterLow} ({lowStockCount})
                </button>
                <button
                  type="button"
                  onClick={() => setInventoryFilter('out')}
                  className={`kril-btn !rounded-[6px] px-3 py-1.5 min-h-[36px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    inventoryFilter === 'out'
                      ? 'bg-rose-600 text-white kril-shadow-1'
                      : 'bg-white/80 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 text-[#102c40]/80 dark:text-[#f7fafc]/80 hover:bg-[#102c40]/5 dark:hover:bg-white/10'
                  }`}
                >
                  {t.admin.inventory.filterOut} ({outOfStockCount})
                </button>
              </div>
            </div>
          </div>

          {visibleEquipment.length === 0 ? (
            <div className="kril-glass rounded-[24px] p-10 text-center space-y-3">
              <h3 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
                {t.admin.inventory.emptyTitle}
              </h3>
              <p className="text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
                {t.admin.inventory.emptyBody}
              </p>
              <button
                type="button"
                onClick={() => setInventoryFilter('all')}
                className="kril-btn-primary inline-flex items-center px-4 py-2 min-h-[40px] text-xs cursor-pointer"
              >
                {t.admin.inventory.showAllBtn}
              </button>
            </div>
          ) : (
            <div className="kril-glass rounded-[24px] divide-y divide-[#102c40]/10 dark:divide-white/10 kril-shadow-1 overflow-hidden">
              {visibleEquipment.map((item) => {
                const title = getEquipmentTitle(item);
                const isOut = item.availableUnits === 0;
                const isLow = item.availableUnits === 1;
                const isEditing = editingId === item.id;
                const isDeleting = confirmDeleteId === item.id;

                return (
                  <div key={item.id} className="p-4 sm:px-6 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-20 shrink-0 rounded-[14px] overflow-hidden border border-[#102c40]/12 dark:border-white/12">
                          <EquipmentVisual
                            title={title}
                            category={item.category}
                            categoryLabel={CATEGORY_LABELS[item.category][language]}
                            imageUrl={item.imageUrl}
                            illustrationKey={item.illustrationKey}
                            aspectClassName="aspect-[4/3]"
                          />
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#102c40]/60 dark:text-[#f7fafc]/65">
                            <span>{CATEGORY_LABELS[item.category][language]}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-[#14907f] dark:text-[#dbff00]">
                              {item.city}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatMad(item.dailyPriceMad)} {t.catalog.perDay}
                            </span>
                          </div>
                          <div className="font-bold text-sm text-[#102c40] dark:text-[#f7fafc] truncate">
                            {title}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0">
                        <span
                          className={`kril-mono-label font-bold px-2.5 py-1 rounded-[6px] border whitespace-nowrap ${
                            isOut
                              ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-500/40'
                              : isLow
                                ? 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-500/40'
                                : 'bg-[#dbff00]/50 text-[#102c40] border-[#102c40]/15 dark:bg-[#dbff00] dark:text-[#102c40] dark:border-[#dbff00]'
                          }`}
                        >
                          {isOut
                            ? t.admin.inventory.outOfStockBadge
                            : isLow
                              ? t.admin.inventory.lowStockBadge
                              : t.admin.inventory.inStockBadge}
                        </span>

                        {isOut && (
                          <button
                            type="button"
                            disabled={!canMutate}
                            onClick={() => onAdjustStock(item.id, 2)}
                            className="kril-btn px-2.5 py-1.5 min-h-[36px] text-xs font-bold rounded-[12px] bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#102c40] cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            {t.admin.inventory.quickRestock}
                          </button>
                        )}

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!canMutate || item.availableUnits <= 0}
                            onClick={() => onAdjustStock(item.id, -1)}
                            aria-label={`${t.admin.inventory.decreaseStock} — ${title}`}
                            className="kril-btn w-9 h-9 inline-flex items-center justify-center rounded-[12px] border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] bg-white dark:bg-[#071520] hover:bg-[#f7fafc] dark:hover:bg-white/10 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Minus className="w-4 h-4" />
                          </button>

                          <span className="min-w-[4.5rem] text-center font-mono text-sm font-bold tabular-nums text-[#102c40] dark:text-[#f7fafc]">
                            {item.availableUnits}{' '}
                            <span className="text-[11px] font-normal text-[#102c40]/55 dark:text-[#f7fafc]/55">
                              {t.admin.inventory.unitsLabel}
                            </span>
                          </span>

                          <button
                            type="button"
                            disabled={!canMutate}
                            onClick={() => onAdjustStock(item.id, 1)}
                            aria-label={`${t.admin.inventory.increaseStock} — ${title}`}
                            className="kril-btn w-9 h-9 inline-flex items-center justify-center rounded-[12px] border border-[#102c40]/20 dark:border-[#dbff00] bg-[#dbff00] text-[#102c40] hover:bg-[#c9eb00] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={!canMutate}
                          onClick={() =>
                            isEditing ? setEditingId(null) : startEditing(item)
                          }
                          aria-label={`${t.admin.inventory.editItem} — ${title}`}
                          className="w-9 h-9 inline-flex items-center justify-center rounded-[12px] border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] hover:bg-[#f7fafc] dark:hover:bg-white/10 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        {isDeleting ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!canMutate}
                              onClick={() => {
                                void onDeleteEquipment(item.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 text-xs font-bold rounded-[12px] bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                            >
                              {t.admin.inventory.confirmDelete}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-xs font-semibold rounded-[12px] border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] cursor-pointer"
                            >
                              {t.admin.inventory.cancelEdit}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canMutate}
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`${t.admin.inventory.deleteItem} — ${title}`}
                            className="w-9 h-9 inline-flex items-center justify-center rounded-[12px] border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditing && (
                      <div className="pt-3 border-t border-[#102c40]/10 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 bg-[#f7fafc] dark:bg-[#071520] p-3.5 rounded-[16px]">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="lg:col-span-2 px-3 py-2 text-xs rounded-[12px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#0c2030] text-[#102c40] dark:text-[#f7fafc]"
                        />
                        <input
                          type="number"
                          min={10}
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          aria-label={t.listing.dailyPriceLabel}
                          className="px-3 py-2 text-xs font-mono rounded-[12px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#0c2030] text-[#102c40] dark:text-[#f7fafc]"
                        />
                        <input
                          type="number"
                          min={0}
                          value={editCaution}
                          onChange={(e) => setEditCaution(e.target.value)}
                          aria-label={t.listing.cautionLabel}
                          className="px-3 py-2 text-xs font-mono rounded-[12px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#0c2030] text-[#102c40] dark:text-[#f7fafc]"
                        />
                        <select
                          value={editCity}
                          onChange={(e) => setEditCity(e.target.value)}
                          className="px-3 py-2 text-xs rounded-[12px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#0c2030] text-[#102c40] dark:text-[#f7fafc]"
                        >
                          {cities.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={editCondition}
                            onChange={(e) => setEditCondition(e.target.value)}
                            className="flex-1 px-2 py-2 text-xs rounded-[12px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#0c2030] text-[#102c40] dark:text-[#f7fafc]"
                          >
                            {CONDITIONS.map((c) => (
                              <option key={c} value={c}>
                                {language === 'darija'
                                  ? translateConditionToDarija(c)
                                  : c}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => void handleSaveEdit(item.id)}
                            aria-label={t.admin.inventory.saveEdit}
                            className="px-3 py-2 text-xs font-bold rounded-[12px] bg-[#dbff00] text-[#102c40] cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : activeTab === 'cities' ? (
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.admin.cities.heading}
            </h2>
            <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
              {t.admin.cities.subheading}
            </p>
          </div>

          <form
            onSubmit={handleAddCitySubmit}
            className="kril-glass rounded-[24px] p-4 flex flex-col sm:flex-row gap-3 kril-shadow-1"
          >
            <div className="flex-1">
              <input
                type="text"
                disabled={!canMutate}
                value={newCityName}
                onChange={(e) => {
                  setNewCityName(e.target.value);
                  if (cityError) setCityError(null);
                }}
                placeholder={t.admin.cities.inputPlaceholder}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] disabled:opacity-50"
              />
              {cityError && (
                <p className="text-xs text-rose-700 dark:text-rose-300 mt-1">
                  {cityError}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={!canMutate || addingCity}
              className="kril-btn-primary px-5 py-2.5 min-h-[44px] text-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              {addingCity ? t.admin.cities.addingBtn : t.admin.cities.addBtn}
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cities.map((cityName) => {
              const itemsInCity = equipment.filter(
                (e) => e.city.toLowerCase() === cityName.toLowerCase()
              ).length;
              const bookingsInCity = bookings.filter(
                (b) => b.city.toLowerCase() === cityName.toLowerCase()
              ).length;

              return (
                <div
                  key={cityName}
                  className="kril-glass rounded-[24px] p-4 flex items-center justify-between gap-3 kril-shadow-1"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-[12px] bg-[#102c40] dark:bg-[#071520] text-[#dbff00] flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <span className="font-display font-bold text-sm text-[#102c40] dark:text-[#f7fafc] truncate">
                      {cityName}
                    </span>
                  </div>
                  <div className="text-end text-xs font-mono tabular-nums text-[#102c40]/70 dark:text-[#f7fafc]/75 shrink-0">
                    <div>
                      {itemsInCity} {t.admin.cities.itemsCol}
                    </div>
                    <div>
                      {bookingsInCity} {t.admin.cities.bookingsCol}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : activeTab === 'verifications' ? (
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.admin.verifications.heading}
            </h2>
            <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
              {t.admin.verifications.subheading}
            </p>
          </div>

          {verifications.length === 0 ? (
            <div className="kril-glass rounded-[24px] p-10 text-center space-y-1">
              <h3 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
                {t.admin.verifications.emptyTitle}
              </h3>
              <p className="text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
                {t.admin.verifications.emptyBody}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {verifications.map((req) => (
                <div
                  key={req.uid}
                  className="kril-glass rounded-[24px] p-5 space-y-4 kril-shadow-1"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-base text-[#102c40] dark:text-[#f7fafc] truncate">
                        {getPersonName(req.displayName)}
                      </h3>
                      <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 truncate">
                        {req.email} · {req.city}
                      </p>
                      <div className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#14907f] dark:text-[#dbff00]">
                        <span>{t.admin.verifications.cinLabel}:</span>
                        <span>{req.documentType === 'permis' ? 'Permis' : req.documentType === 'etudiant' ? 'Étudiant' : 'CIN'} · {req.cinNumber}</span>
                      </div>
                    </div>

                    <span className="kril-mono-label font-bold px-2.5 py-0.5 rounded-[6px] border border-[#102c40]/15 dark:border-white/15 bg-white/80 dark:bg-[#071520] text-[#102c40] dark:text-[#dbff00] shrink-0">
                      {VERIFICATION_STATUS_LABELS[req.status][language]}
                    </span>
                  </div>

                  {req.cinPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setZoomedCinPhoto(req.cinPhotoUrl)}
                      className="block w-full rounded-[14px] overflow-hidden border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] cursor-zoom-in"
                    >
                      <img
                        src={req.cinPhotoUrl}
                        alt={`${req.displayName} CIN`}
                        className="w-full h-44 object-cover"
                      />
                    </button>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#102c40]/10 dark:border-white/10">
                    <button
                      type="button"
                      disabled={!canMutate || reviewingUid === req.uid}
                      onClick={async () => {
                        setReviewingUid(req.uid);
                        try {
                          await onReviewVerification(req.uid, 'rejected');
                        } finally {
                          setReviewingUid(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.admin.verifications.rejectBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canMutate || reviewingUid === req.uid}
                      onClick={async () => {
                        setReviewingUid(req.uid);
                        try {
                          await onReviewVerification(req.uid, 'verified');
                        } finally {
                          setReviewingUid(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#dbff00] text-[#102c40] text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.admin.verifications.approveBtn}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {zoomedCinPhoto && (
            <div
              role="dialog"
              aria-modal="true"
              onClick={() => setZoomedCinPhoto(null)}
              className="fixed inset-0 z-50 bg-[#071520]/85 backdrop-blur-md flex items-center justify-center p-4"
            >
              <button
                type="button"
                onClick={() => setZoomedCinPhoto(null)}
                aria-label={t.modal.close}
                className="absolute top-4 end-4 w-10 h-10 rounded-full bg-[#dbff00] text-[#102c40] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={zoomedCinPhoto}
                alt="CIN"
                className="max-w-full max-h-[85vh] rounded-[16px] object-contain"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}
        </section>
      ) : activeTab === 'moderation' ? (
        <section className="space-y-8">
          {/* Reports Section */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
                  {t.admin.moderation.reportsHeading} ({reports.length})
                </h2>
                <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
                  {t.admin.moderation.reportsSubheading}
                </p>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {(['ALL', 'open', 'resolved', 'dismissed'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setReportFilter(st)}
                    className={`px-3 py-1.5 min-h-[36px] rounded-[8px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      reportFilter === st
                        ? 'bg-[#102c40] text-[#f7fafc] dark:bg-[#dbff00] dark:text-[#102c40]'
                        : 'bg-white/80 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 text-[#102c40]/80 dark:text-[#f7fafc]/80'
                    }`}
                  >
                    {st === 'ALL'
                      ? t.admin.moderation.filterAll
                      : t.admin.moderation.reportStatusLabels[st]}
                  </button>
                ))}
              </div>
            </div>

            {reports.filter((r) => reportFilter === 'ALL' || r.status === reportFilter)
              .length === 0 ? (
              <div className="kril-glass rounded-[24px] p-8 text-center text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
                {t.admin.moderation.reportsEmpty}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {reports
                  .filter((r) => reportFilter === 'ALL' || r.status === reportFilter)
                  .map((rep) => {
                    const targetItem =
                      rep.targetType === 'listing'
                        ? equipment.find((eq) => eq.id === rep.targetId)
                        : undefined;
                    const noteValue =
                      moderationNotes[rep.id] ?? rep.resolutionNote ?? '';
                    const isBusy = moderationBusyId === rep.id;

                    return (
                      <div
                        key={rep.id}
                        className="kril-glass rounded-[24px] p-5 space-y-3 kril-shadow-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65">
                              <Flag className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300 shrink-0" aria-hidden="true" />
                              <span className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                                {t.admin.moderation.targetTypeLabels[rep.targetType]}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono truncate">{rep.targetId}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {rep.createdAt.slice(0, 10)}
                              </span>
                            </div>
                            <h3 className="font-bold text-sm text-[#102c40] dark:text-[#f7fafc]">
                              {targetItem ? getEquipmentTitle(targetItem) : rep.reason}
                            </h3>
                            <p className="text-xs text-[#102c40]/80 dark:text-[#f7fafc]/80">
                              {rep.reason}
                              {rep.details ? ` — ${rep.details}` : ''}
                            </p>
                          </div>

                          <span
                            className={`kril-mono-label font-bold px-2.5 py-0.5 rounded-[6px] border whitespace-nowrap shrink-0 ${
                              rep.status === 'open'
                                ? 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-500/40'
                                : rep.status === 'resolved'
                                  ? 'bg-emerald-50 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-500/40'
                                  : 'bg-[#102c40]/8 text-[#102c40]/75 border-[#102c40]/15 dark:bg-white/10 dark:text-[#f7fafc]/75 dark:border-white/15'
                            }`}
                          >
                            {t.admin.moderation.reportStatusLabels[rep.status]}
                          </span>
                        </div>

                        <input
                          type="text"
                          value={noteValue}
                          onChange={(e) =>
                            setModerationNotes((prev) => ({
                              ...prev,
                              [rep.id]: e.target.value,
                            }))
                          }
                          placeholder={t.admin.moderation.notePlaceholder}
                          className="w-full px-3 py-2 min-h-[38px] text-xs rounded-[10px] border border-[#102c40]/15 dark:border-white/15 bg-white/85 dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                        />

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#102c40]/10 dark:border-white/10">
                          {targetItem && !targetItem.isPaused && onTogglePauseEquipment && (
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={async () => {
                                setModerationBusyId(rep.id);
                                try {
                                  await onTogglePauseEquipment(targetItem.id, true);
                                } finally {
                                  setModerationBusyId(null);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-[10px] border border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.admin.moderation.pauseListingBtn}</span>
                            </button>
                          )}

                          {onUpdateReportStatus && rep.status !== 'dismissed' && (
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={async () => {
                                setModerationBusyId(rep.id);
                                try {
                                  await onUpdateReportStatus(rep.id, 'dismissed', noteValue);
                                } finally {
                                  setModerationBusyId(null);
                                }
                              }}
                              className="px-3 py-1.5 min-h-[36px] rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] cursor-pointer disabled:opacity-50"
                            >
                              {t.admin.moderation.dismissBtn}
                            </button>
                          )}

                          {onUpdateReportStatus && rep.status !== 'resolved' && (
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={async () => {
                                setModerationBusyId(rep.id);
                                try {
                                  await onUpdateReportStatus(rep.id, 'resolved', noteValue);
                                } finally {
                                  setModerationBusyId(null);
                                }
                              }}
                              className="px-3.5 py-1.5 min-h-[36px] rounded-[10px] bg-[#dbff00] text-[#102c40] text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              {t.admin.moderation.resolveBtn}
                            </button>
                          )}

                          {onUpdateReportStatus && rep.status !== 'open' && (
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={async () => {
                                setModerationBusyId(rep.id);
                                try {
                                  await onUpdateReportStatus(rep.id, 'open', noteValue);
                                } finally {
                                  setModerationBusyId(null);
                                }
                              }}
                              className="px-3 py-1.5 min-h-[36px] rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-xs font-semibold text-[#102c40]/75 dark:text-[#f7fafc]/75 cursor-pointer disabled:opacity-50"
                            >
                              {t.admin.moderation.reopenBtn}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Disputes Section */}
          <div className="space-y-4 pt-4 border-t border-[#102c40]/12 dark:border-white/12">
            <div>
              <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
                {t.admin.moderation.disputesHeading} ({disputes.length})
              </h2>
              <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
                {t.admin.moderation.disputesSubheading}
              </p>
            </div>

            {disputes.length === 0 ? (
              <div className="kril-glass rounded-[24px] p-8 text-center text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
                {t.admin.moderation.disputesEmpty}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {disputes.map((disp) => {
                  const booking = bookings.find((b) => b.id === disp.bookingId);
                  const noteValue =
                    moderationNotes[disp.id] ?? disp.resolutionNote ?? '';
                  const isBusy = moderationBusyId === disp.id;

                  return (
                    <div
                      key={disp.id}
                      className="kril-glass rounded-[24px] p-5 space-y-3 kril-shadow-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65">
                            <span className="font-mono font-bold text-[#14907f] dark:text-[#dbff00]">
                              {booking?.referenceCode || disp.bookingId}
                            </span>
                            {booking && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {t.admin.bookings.cautionShort}:{' '}
                                  {formatMad(booking.totalCautionMad)}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {disp.createdAt.slice(0, 10)}
                            </span>
                          </div>
                          <h3 className="font-bold text-sm text-[#102c40] dark:text-[#f7fafc]">
                            {disp.reason}
                          </h3>
                          <p className="text-xs text-[#102c40]/80 dark:text-[#f7fafc]/80">
                            {disp.details}
                          </p>
                        </div>

                        <span className="kril-mono-label font-bold px-2.5 py-0.5 rounded-[6px] border border-[#102c40]/15 dark:border-white/15 bg-white/80 dark:bg-[#071520] text-[#102c40] dark:text-[#dbff00] whitespace-nowrap shrink-0">
                          {t.disputes.statusLabels[disp.status]}
                        </span>
                      </div>

                      <input
                        type="text"
                        value={noteValue}
                        onChange={(e) =>
                          setModerationNotes((prev) => ({
                            ...prev,
                            [disp.id]: e.target.value,
                          }))
                        }
                        placeholder={t.admin.moderation.notePlaceholder}
                        className="w-full px-3 py-2 min-h-[38px] text-xs rounded-[10px] border border-[#102c40]/15 dark:border-white/15 bg-white/85 dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#102c40]/10 dark:border-white/10">
                        {booking ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={() =>
                                void onUpdateCautionStatus(booking.id, 'restituee')
                              }
                              className="px-2.5 py-1.5 min-h-[34px] rounded-[8px] border border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              {t.admin.moderation.releaseCautionBtn}
                            </button>
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={() =>
                                void onUpdateCautionStatus(
                                  booking.id,
                                  'retenue_partielle'
                                )
                              }
                              className="px-2.5 py-1.5 min-h-[34px] rounded-[8px] border border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              {t.admin.moderation.holdCautionBtn}
                            </button>
                          </div>
                        ) : (
                          <span />
                        )}

                        {onUpdateDisputeStatus && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={async () => {
                                setModerationBusyId(disp.id);
                                try {
                                  await onUpdateDisputeStatus(
                                    disp.id,
                                    'under_review',
                                    noteValue
                                  );
                                } finally {
                                  setModerationBusyId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 min-h-[34px] rounded-[8px] border border-[#102c40]/15 dark:border-white/15 text-[11px] font-bold text-[#102c40] dark:text-[#f7fafc] cursor-pointer disabled:opacity-50"
                            >
                              {t.admin.moderation.underReviewBtn}
                            </button>
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={async () => {
                                setModerationBusyId(disp.id);
                                try {
                                  await onUpdateDisputeStatus(
                                    disp.id,
                                    'resolved_renter',
                                    noteValue
                                  );
                                } finally {
                                  setModerationBusyId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 min-h-[34px] rounded-[8px] bg-[#14907f] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              {t.admin.moderation.resolveRenterBtn}
                            </button>
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={async () => {
                                setModerationBusyId(disp.id);
                                try {
                                  await onUpdateDisputeStatus(
                                    disp.id,
                                    'resolved_owner',
                                    noteValue
                                  );
                                } finally {
                                  setModerationBusyId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 min-h-[34px] rounded-[8px] bg-[#dbff00] text-[#102c40] text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              {t.admin.moderation.resolveOwnerBtn}
                            </button>
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={async () => {
                                setModerationBusyId(disp.id);
                                try {
                                  await onUpdateDisputeStatus(
                                    disp.id,
                                    'closed',
                                    noteValue
                                  );
                                } finally {
                                  setModerationBusyId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 min-h-[34px] rounded-[8px] border border-[#102c40]/15 dark:border-white/15 text-[11px] font-semibold text-[#102c40]/75 dark:text-[#f7fafc]/75 cursor-pointer disabled:opacity-50"
                            >
                              {t.admin.moderation.closeDisputeBtn}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      ) : activeTab === 'users' ? (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
                {t.admin.users.heading} ({users.length})
              </h2>
              <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
                {t.admin.users.subheading}
              </p>
            </div>
            <div className="relative sm:w-72">
              <Search
                className="w-3.5 h-3.5 text-[#14907f] dark:text-[#dbff00] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder={t.admin.users.searchPlaceholder}
                aria-label={t.admin.users.searchPlaceholder}
                className="w-full ps-9 pe-3 py-2 min-h-[40px] text-xs bg-white/85 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 rounded-[14px] text-[#102c40] dark:text-[#f7fafc]"
              />
            </div>
          </div>

          {(() => {
            const q = userSearch.trim().toLowerCase();
            const filteredUsers = users.filter((u) => {
              if (!q) return true;
              return (
                u.displayName.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                u.city.toLowerCase().includes(q) ||
                u.uid.toLowerCase().includes(q)
              );
            });
            if (filteredUsers.length === 0) {
              return (
                <div className="kril-glass rounded-[24px] p-10 text-center text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
                  {t.admin.users.empty}
                </div>
              );
            }
            return (
              <div className="kril-glass rounded-[24px] overflow-hidden kril-shadow-1">
                <ul className="divide-y divide-[#102c40]/10 dark:divide-white/10">
                  {filteredUsers.map((member) => {
                    const isSelf = member.uid === userProfile?.uid;
                    const isProtected = member.role === 'founder';
                    const reasonDraft =
                      banReasonDrafts[member.uid] ?? member.banReason ?? '';
                    const isBusy = userBusyUid === member.uid;

                    return (
                      <li
                        key={member.uid}
                        className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65">
                            <span className="font-bold text-sm text-[#102c40] dark:text-[#f7fafc]">
                              {getPersonName(member.displayName)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{member.role}</span>
                            <span aria-hidden="true">·</span>
                            <span>{member.city}</span>
                            {member.isVerified && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-bold text-[#14907f] dark:text-[#dbff00]">
                                  {VERIFICATION_STATUS_LABELS.verified[language]}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-bold ${
                                member.isBanned
                                  ? 'text-rose-700 dark:text-rose-300'
                                  : 'text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {member.isBanned
                                ? t.admin.users.bannedBadge
                                : t.admin.users.activeBadge}
                            </span>
                          </div>
                          <div className="text-xs font-mono text-[#102c40]/65 dark:text-[#f7fafc]/65 break-all">
                            {member.email} · {member.uid}
                          </div>
                          {member.isBanned && member.banReason && (
                            <div className="text-xs text-rose-700 dark:text-rose-300">
                              {member.banReason}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {isProtected ? (
                            <span className="text-xs font-mono text-[#102c40]/60 dark:text-[#f7fafc]/60">
                              {t.admin.users.founderProtected}
                            </span>
                          ) : (
                            onToggleUserBan && (
                              <>
                                {!member.isBanned && (
                                  <input
                                    type="text"
                                    value={reasonDraft}
                                    onChange={(e) =>
                                      setBanReasonDrafts((prev) => ({
                                        ...prev,
                                        [member.uid]: e.target.value,
                                      }))
                                    }
                                    placeholder={t.admin.users.banReasonPlaceholder}
                                    className="w-56 px-3 py-1.5 min-h-[36px] text-xs rounded-[10px] border border-[#102c40]/15 dark:border-white/15 bg-white/85 dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                                  />
                                )}
                                <button
                                  type="button"
                                  disabled={!canMutate || isSelf || isBusy}
                                  onClick={async () => {
                                    setUserBusyUid(member.uid);
                                    try {
                                      await onToggleUserBan(
                                        member.uid,
                                        !member.isBanned,
                                        reasonDraft
                                      );
                                    } finally {
                                      setUserBusyUid(null);
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-[10px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 ${
                                    member.isBanned
                                      ? 'bg-[#dbff00] text-[#102c40]'
                                      : 'border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                                  }`}
                                >
                                  {member.isBanned ? (
                                    <>
                                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>{t.admin.users.unbanBtn}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>{t.admin.users.banBtn}</span>
                                    </>
                                  )}
                                </button>
                              </>
                            )
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })()}
        </section>
      ) : activeTab === 'messages' ? (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
                {t.admin.messages.heading} ({contactMessages.length})
              </h2>
              <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
                {t.admin.messages.subheading}
              </p>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(['ALL', 'new', 'read', 'archived'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setMessageFilter(st)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-[8px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    messageFilter === st
                      ? 'bg-[#102c40] text-[#f7fafc] dark:bg-[#dbff00] dark:text-[#102c40]'
                      : 'bg-white/80 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 text-[#102c40]/80 dark:text-[#f7fafc]/80'
                  }`}
                >
                  {st === 'ALL'
                    ? t.admin.messages.filterAll
                    : st === 'new'
                      ? t.admin.messages.filterNew
                      : st === 'read'
                        ? t.admin.messages.filterRead
                        : t.admin.messages.filterArchived}
                </button>
              ))}
            </div>
          </div>

          {contactMessages.filter(
            (m) => messageFilter === 'ALL' || m.status === messageFilter
          ).length === 0 ? (
            <div className="kril-glass rounded-[24px] p-10 text-center text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
              {t.admin.messages.empty}
            </div>
          ) : (
            <div className="space-y-3">
              {contactMessages
                .filter((m) => messageFilter === 'ALL' || m.status === messageFilter)
                .map((msg) => {
                  const isBusy = messageBusyId === msg.id;
                  return (
                    <div
                      key={msg.id}
                      className="kril-glass rounded-[24px] p-5 space-y-3 kril-shadow-1"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65">
                            <span className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                              {msg.name}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{msg.email}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {msg.createdAt.slice(0, 10)}
                            </span>
                          </div>
                          <h3 className="font-bold text-sm text-[#102c40] dark:text-[#f7fafc]">
                            {msg.subject}
                          </h3>
                        </div>

                        <span className="kril-mono-label font-bold px-2.5 py-0.5 rounded-[6px] border border-[#102c40]/15 dark:border-white/15 bg-white/80 dark:bg-[#071520] text-[#102c40] dark:text-[#dbff00] shrink-0">
                          {t.admin.messages.statusLabels[msg.status]}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-[#102c40]/85 dark:text-[#f7fafc]/85 whitespace-pre-wrap leading-relaxed">
                        {msg.message}
                      </p>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#102c40]/10 dark:border-white/10">
                        {onUpdateContactMessageStatus && msg.status === 'new' && (
                          <button
                            type="button"
                            disabled={!canMutate || isBusy}
                            onClick={async () => {
                              setMessageBusyId(msg.id);
                              try {
                                await onUpdateContactMessageStatus(msg.id, 'read');
                              } finally {
                                setMessageBusyId(null);
                              }
                            }}
                            className="px-3 py-1.5 min-h-[36px] rounded-[10px] bg-[#dbff00] text-[#102c40] text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            {t.admin.messages.markReadBtn}
                          </button>
                        )}
                        {onUpdateContactMessageStatus &&
                          msg.status !== 'archived' && (
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={async () => {
                                setMessageBusyId(msg.id);
                                try {
                                  await onUpdateContactMessageStatus(
                                    msg.id,
                                    'archived'
                                  );
                                } finally {
                                  setMessageBusyId(null);
                                }
                              }}
                              className="px-3 py-1.5 min-h-[36px] rounded-[10px] border border-[#102c40]/15 dark:border-white/15 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] cursor-pointer disabled:opacity-50"
                            >
                              {t.admin.messages.archiveBtn}
                            </button>
                          )}
                        {onDeleteContactMessage && (
                          <button
                            type="button"
                            disabled={!canMutate || isBusy}
                            onClick={async () => {
                              setMessageBusyId(msg.id);
                              try {
                                await onDeleteContactMessage(msg.id);
                              } finally {
                                setMessageBusyId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-[10px] border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.admin.messages.deleteBtn}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
                {t.admin.audit.heading} ({auditLogs.length})
              </h2>
              <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
                {t.admin.audit.subheading}
              </p>
            </div>
            <div className="relative sm:w-72">
              <Search
                className="w-3.5 h-3.5 text-[#14907f] dark:text-[#dbff00] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder={t.admin.audit.searchPlaceholder}
                aria-label={t.admin.audit.searchPlaceholder}
                className="w-full ps-9 pe-3 py-2 min-h-[40px] text-xs bg-white/85 dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 rounded-[14px] text-[#102c40] dark:text-[#f7fafc]"
              />
            </div>
          </div>

          {(() => {
            const q = auditSearch.trim().toLowerCase();
            const filteredLogs = auditLogs.filter((log) => {
              if (!q) return true;
              return (
                log.action.toLowerCase().includes(q) ||
                log.summary.toLowerCase().includes(q) ||
                log.targetId.toLowerCase().includes(q) ||
                log.targetCollection.toLowerCase().includes(q) ||
                (log.actorEmail ?? log.actorUid).toLowerCase().includes(q)
              );
            });
            if (filteredLogs.length === 0) {
              return (
                <div className="kril-glass rounded-[24px] p-10 text-center text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70">
                  {t.admin.audit.empty}
                </div>
              );
            }
            return (
              <div className="kril-glass rounded-[24px] overflow-hidden kril-shadow-1">
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs">
                    <thead>
                      <tr className="border-b border-[#102c40]/10 dark:border-white/10 text-[#102c40]/65 dark:text-[#f7fafc]/65 font-mono">
                        <th className="py-3 px-4 text-start font-bold">
                          {t.admin.audit.dateCol}
                        </th>
                        <th className="py-3 px-4 text-start font-bold">
                          {t.admin.audit.actorCol}
                        </th>
                        <th className="py-3 px-4 text-start font-bold">
                          {t.admin.audit.actionCol}
                        </th>
                        <th className="py-3 px-4 text-start font-bold">
                          {t.admin.audit.targetCol}
                        </th>
                        <th className="py-3 px-4 text-start font-bold">
                          {t.admin.audit.summaryCol}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#102c40]/10 dark:divide-white/10">
                      {filteredLogs.map((log) => (
                        <tr
                          key={log.id}
                          className="hover:bg-[#102c40]/3 dark:hover:bg-white/4"
                        >
                          <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap text-[#102c40]/70 dark:text-[#f7fafc]/70">
                            {log.createdAt.slice(0, 19).replace('T', ' ')}
                          </td>
                          <td className="py-3 px-4 font-mono text-[#102c40] dark:text-[#f7fafc]">
                            {log.actorEmail || log.actorUid}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-[#14907f] dark:text-[#dbff00] whitespace-nowrap">
                            {log.action}
                          </td>
                          <td className="py-3 px-4 font-mono text-[#102c40]/75 dark:text-[#f7fafc]/75 whitespace-nowrap">
                            {log.targetCollection}/{log.targetId}
                          </td>
                          <td className="py-3 px-4 text-[#102c40] dark:text-[#f7fafc]">
                            {log.summary}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </section>
      )}
    </motion.div>
  );
}
