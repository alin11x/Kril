import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Crown,
  Lock,
  Search,
  Shield,
  ShieldCheck,
  Sliders,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/mockData';
import {
  CATEGORY_LABELS,
  COPY,
  formatMad,
  getEquipmentTitle,
  getPersonName,
} from '../i18n/translations';
import { isEmailInFounderAllowlist } from '../lib/firebase';
import type {
  AdminNavigationIntent,
  Booking,
  EquipmentItem,
  Language,
  UserProfile,
  UserRole,
} from '../types';

interface FounderDashboardProps {
  language: Language;
  equipment: EquipmentItem[];
  bookings: Booking[];
  cities: string[];
  users: UserProfile[];
  userProfile: UserProfile | null;
  effectiveRole: UserRole | 'guest';
  isFirebaseConfigured: boolean;
  authEmailVerified?: boolean | null;
  onToggleLanguage: (lang: Language) => void;
  onBackToMarketplace: () => void;
  onOpenAdmin: (intent?: AdminNavigationIntent) => void;
  onOpenAuth: () => void;
  onEnableLocalFounderPreview: () => void;
  onUpdateUserRole: (targetUid: string, nextRole: 'user' | 'admin') => Promise<void>;
  onLookupUser: (queryInput: string) => Promise<UserProfile | null>;
}

export function FounderDashboard({
  language,
  equipment,
  bookings,
  cities,
  users,
  userProfile,
  effectiveRole,
  isFirebaseConfigured,
  authEmailVerified = null,
  onToggleLanguage,
  onBackToMarketplace,
  onOpenAdmin,
  onOpenAuth,
  onEnableLocalFounderPreview,
  onUpdateUserRole,
  onLookupUser,
}: FounderDashboardProps) {
  const t = COPY[language];

  const [userSearch, setUserSearch] = useState('');
  const [lookupInput, setLookupInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupNotFound, setLookupNotFound] = useState(false);
  const [lookedUpUser, setLookedUpUser] = useState<UserProfile | null>(null);
  const [confirmRoleChange, setConfirmRoleChange] = useState<{
    uid: string;
    nextRole: 'user' | 'admin';
  } | null>(null);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [roleFeedback, setRoleFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const metrics = useMemo(() => {
    const equipmentMap = new Map(equipment.map((item) => [item.id, item]));
    const activeNonDeclinedBookings = bookings.filter(
      (b) => b.status !== 'Refusée'
    );

    const totalEstimatedRevenue = activeNonDeclinedBookings.reduce(
      (sum, b) => sum + b.rentalSubtotalMad,
      0
    );
    const confirmedRevenue = activeNonDeclinedBookings
      .filter((b) => b.status !== 'En attente')
      .reduce((sum, b) => sum + b.rentalSubtotalMad, 0);
    const pendingRevenue = activeNonDeclinedBookings
      .filter((b) => b.status === 'En attente')
      .reduce((sum, b) => sum + b.rentalSubtotalMad, 0);

    const activeCautionVolume = activeNonDeclinedBookings
      .filter((b) => b.status !== 'Terminée')
      .reduce((sum, b) => sum + b.totalCautionMad, 0);
    const totalAllCautionVolume = activeNonDeclinedBookings.reduce(
      (sum, b) => sum + b.totalCautionMad,
      0
    );

    const activeBookingsCount = activeNonDeclinedBookings.filter(
      (b) => b.status !== 'Terminée'
    ).length;
    const pendingCount = activeNonDeclinedBookings.filter(
      (b) => b.status === 'En attente'
    ).length;
    const inspectCount = activeNonDeclinedBookings.filter(
      (b) => b.status === 'À vérifier'
    ).length;

    const totalCatalogCount = equipment.length;
    const inStockItemsCount = equipment.filter((e) => e.availableUnits > 0).length;
    const totalAvailableUnits = equipment.reduce(
      (sum, e) => sum + e.availableUnits,
      0
    );
    const availabilityRate =
      totalCatalogCount > 0
        ? Math.round((inStockItemsCount / totalCatalogCount) * 100)
        : 0;

    // Category breakdown (supply + live booking demand)
    const categoryStats = CATEGORIES.map((category) => {
      const catItems = equipment.filter((e) => e.category === category);
      const units = catItems.reduce((sum, e) => sum + e.availableUnits, 0);
      let revenueMad = 0;
      let rentedUnits = 0;

      for (const b of activeNonDeclinedBookings) {
        for (const line of b.items) {
          const item = equipmentMap.get(line.equipmentId);
          if (item?.category === category) {
            revenueMad += line.dailyPriceMad * line.quantity * b.rentalDays;
            rentedUnits += line.quantity;
          }
        }
      }

      return {
        category,
        itemsCount: catItems.length,
        availableUnits: units,
        revenueMad,
        rentedUnits,
      };
    });

    const maxCategoryRevenue = Math.max(
      1,
      ...categoryStats.map((c) => c.revenueMad)
    );
    const maxCategoryUnits = Math.max(
      1,
      ...categoryStats.map((c) => c.availableUnits)
    );

    // Dynamic City breakdown across Moroccan cities with activity
    const allCityStats = cities.map((city) => {
      const cityItems = equipment.filter(
        (e) => e.city.toLowerCase() === city.toLowerCase()
      );
      const availableUnits = cityItems.reduce(
        (sum, e) => sum + e.availableUnits,
        0
      );
      const cityBookings = activeNonDeclinedBookings.filter(
        (b) => b.city.toLowerCase() === city.toLowerCase()
      );
      const revenueMad = cityBookings.reduce(
        (sum, b) => sum + b.rentalSubtotalMad,
        0
      );

      return {
        city,
        itemsCount: cityItems.length,
        availableUnits,
        bookingsCount: cityBookings.length,
        revenueMad,
      };
    });

    const activeCitiesOnly = allCityStats.filter(
      (c) => c.itemsCount > 0 || c.bookingsCount > 0
    );
    const cityStats = (
      activeCitiesOnly.length > 0 ? activeCitiesOnly : allCityStats.slice(0, 6)
    ).sort(
      (a, b) =>
        b.revenueMad - a.revenueMad ||
        b.bookingsCount - a.bookingsCount ||
        b.itemsCount - a.itemsCount
    );

    const maxCityVolume = Math.max(
      1,
      ...cityStats.map((c) => c.revenueMad)
    );

    // Top performing equipment
    const perfMap = new Map<
      string,
      {
        id: string;
        title: string;
        city: string;
        rentedUnits: number;
        revenueMad: number;
        availableUnits: number;
      }
    >();

    for (const b of activeNonDeclinedBookings) {
      for (const line of b.items) {
        const current = perfMap.get(line.equipmentId);
        const eq = equipmentMap.get(line.equipmentId);
        const lineRevenue = line.dailyPriceMad * line.quantity * b.rentalDays;
        if (current) {
          current.rentedUnits += line.quantity;
          current.revenueMad += lineRevenue;
        } else {
          perfMap.set(line.equipmentId, {
            id: line.equipmentId,
            title: eq ? getEquipmentTitle(eq) : line.title,
            city: eq ? eq.city : b.city,
            rentedUnits: line.quantity,
            revenueMad: lineRevenue,
            availableUnits: eq ? eq.availableUnits : 0,
          });
        }
      }
    }

    const topEquipment = Array.from(perfMap.values())
      .sort((a, b) => b.revenueMad - a.revenueMad || b.rentedUnits - a.rentedUnits)
      .slice(0, 5);

    const outOfStockItems = equipment.filter((e) => e.availableUnits === 0);
    const lowStockItems = equipment.filter((e) => e.availableUnits === 1);

    return {
      totalEstimatedRevenue,
      confirmedRevenue,
      pendingRevenue,
      activeCautionVolume,
      totalAllCautionVolume,
      activeBookingsCount,
      pendingCount,
      inspectCount,
      totalCatalogCount,
      inStockItemsCount,
      totalAvailableUnits,
      availabilityRate,
      categoryStats,
      maxCategoryRevenue,
      maxCategoryUnits,
      cityStats,
      maxCityVolume,
      topEquipment,
      outOfStockItems,
      lowStockItems,
    };
  }, [equipment, bookings, cities]);

  const hasAlerts =
    metrics.outOfStockItems.length > 0 ||
    metrics.inspectCount > 0 ||
    metrics.pendingCount > 0 ||
    metrics.lowStockItems.length > 0;

  const mergedUsers = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const u of users) map.set(u.uid, u);
    if (lookedUpUser) {
      const existing = map.get(lookedUpUser.uid);
      map.set(lookedUpUser.uid, existing ?? lookedUpUser);
    }
    const order: Record<UserRole, number> = { founder: 0, admin: 1, user: 2 };
    return Array.from(map.values()).sort(
      (a, b) =>
        order[a.role] - order[b.role] ||
        a.displayName.localeCompare(b.displayName)
    );
  }, [users, lookedUpUser]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return mergedUsers;
    return mergedUsers.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q)
    );
  }, [mergedUsers, userSearch]);

  const adminsCount = useMemo(
    () => mergedUsers.filter((u) => u.role === 'admin').length,
    [mergedUsers]
  );
  const membersCount = useMemo(
    () => mergedUsers.filter((u) => u.role === 'user').length,
    [mergedUsers]
  );

  const handleDirectLookup = async (e: FormEvent) => {
    e.preventDefault();
    const q = lookupInput.trim();
    if (!q) return;
    setLookupLoading(true);
    setLookupNotFound(false);
    setRoleFeedback(null);
    try {
      const found = await onLookupUser(q);
      if (found) {
        setLookedUpUser(found);
        setUserSearch(found.email || found.uid);
      } else {
        setLookedUpUser(null);
        setLookupNotFound(true);
      }
    } catch {
      setRoleFeedback({ type: 'error', message: t.founder.adminMgmt.actionError });
    } finally {
      setLookupLoading(false);
    }
  };

  const handleConfirmRoleUpdate = async (
    targetUser: UserProfile,
    nextRole: 'user' | 'admin'
  ) => {
    setUpdatingUid(targetUser.uid);
    setRoleFeedback(null);
    try {
      await onUpdateUserRole(targetUser.uid, nextRole);
      if (lookedUpUser?.uid === targetUser.uid) {
        setLookedUpUser({ ...lookedUpUser, role: nextRole });
      }
      setConfirmRoleChange(null);
      const display = getPersonName(targetUser.displayName);
      setRoleFeedback({
        type: 'success',
        message:
          nextRole === 'admin'
            ? t.founder.adminMgmt.promoteSuccess(display)
            : t.founder.adminMgmt.demoteSuccess(display),
      });
    } catch {
      setRoleFeedback({
        type: 'error',
        message: t.founder.adminMgmt.actionError,
      });
    } finally {
      setUpdatingUid(null);
    }
  };

  if (effectiveRole !== 'founder') {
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
              {t.founder.accessDenied.title}
            </h1>
            <p className="text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75 leading-relaxed max-w-lg mx-auto">
              {t.founder.accessDenied.body}
            </p>
          </div>

          {isFirebaseConfigured && userProfile && (
            <div className="space-y-2.5">
              <div className="bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/12 dark:border-white/12 rounded-[14px] px-4 py-3 text-xs font-mono text-[#102c40] dark:text-[#f7fafc] break-all">
                {t.founder.accessDenied.uidLabel}{' '}
                <span className="font-bold text-[#14907f] dark:text-[#dbff00]">
                  users/{userProfile.uid}
                </span>{' '}
                → role: &quot;founder&quot;
              </div>
              {isEmailInFounderAllowlist(userProfile.email) && (
                <div className="rounded-[14px] px-4 py-3 text-xs bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-500/40 text-amber-950 dark:text-amber-100 leading-relaxed">
                  {authEmailVerified === false
                    ? t.account.emailUnverifiedBody
                    : t.account.founderBootstrapHintBody}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {!userProfile && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="kril-btn-primary px-5 py-2.5 min-h-[44px] text-xs cursor-pointer"
              >
                {t.founder.accessDenied.signInBtn}
              </button>
            )}
            {!isFirebaseConfigured && (
              <button
                type="button"
                onClick={onEnableLocalFounderPreview}
                className="kril-btn-primary px-5 py-2.5 min-h-[44px] text-xs cursor-pointer"
              >
                {t.founder.accessDenied.previewFounderBtn}
              </button>
            )}
            <button
              type="button"
              onClick={onBackToMarketplace}
              className="kril-btn inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-[14px] bg-white/80 dark:bg-[#071520] border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
              <span>{t.founder.accessDenied.backBtn}</span>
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
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#102c40]/12 dark:border-white/12">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackToMarketplace}
              className="kril-btn inline-flex items-center gap-1.5 text-xs font-bold text-[#14907f] dark:text-[#dbff00] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
              <span>{t.founder.backToStorefront}</span>
            </button>
            <span aria-hidden="true" className="text-[#102c40]/30 dark:text-white/25">
              ·
            </span>
            <span className="kril-mono-label text-[#102c40]/65 dark:text-[#f7fafc]/65">
              {t.founder.roleTag}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#102c40] dark:text-[#f7fafc]">
            {t.founder.title}
          </h1>
          <p className="text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75 max-w-3xl">
            {t.founder.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
          <button
            type="button"
            onClick={() => onOpenAdmin()}
            className="kril-btn-primary inline-flex items-center gap-2 px-4 py-2 min-h-[42px] text-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sliders className="w-4 h-4" aria-hidden="true" />
            <span>{t.founder.openAdminBtn}</span>
          </button>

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

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#102c40] dark:bg-[#0c2030]/90 backdrop-blur-xl text-[#f7fafc] rounded-[24px] p-5 border border-[#102c40] dark:border-[#dbff00]/40 kril-shadow-2">
          <div className="kril-stat-label text-xs font-medium text-[#f7fafc]/75">
            {t.founder.kpis.revenue}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#dbff00] tabular-nums mt-2">
            {formatMad(metrics.totalEstimatedRevenue)}
          </div>
          <div className="text-[11px] text-[#f7fafc]/70 mt-1.5 tabular-nums">
            {t.founder.kpis.revenueSub(
              metrics.confirmedRevenue,
              metrics.pendingRevenue
            )}
          </div>
        </div>

        <div className="kril-glass rounded-[24px] p-5">
          <div className="kril-stat-label text-xs font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65">
            {t.founder.kpis.cautionVolume}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#102c40] dark:text-[#f7fafc] tabular-nums mt-2">
            {formatMad(metrics.activeCautionVolume)}
          </div>
          <div className="text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60 mt-1.5 tabular-nums">
            {t.founder.kpis.cautionVolumeSub(metrics.totalAllCautionVolume)}
          </div>
        </div>

        <div className="kril-glass rounded-[24px] p-5">
          <div className="kril-stat-label text-xs font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65">
            {t.founder.kpis.activeBookings}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-amber-700 dark:text-amber-300 tabular-nums mt-2">
            {metrics.activeBookingsCount}
          </div>
          <div className="text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60 mt-1.5 tabular-nums">
            {t.founder.kpis.activeBookingsSub(
              metrics.pendingCount,
              metrics.inspectCount
            )}
          </div>
        </div>

        <div className="kril-glass rounded-[24px] p-5">
          <div className="kril-stat-label text-xs font-medium text-[#102c40]/65 dark:text-[#f7fafc]/65">
            {t.founder.kpis.availabilityRate}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#14907f] dark:text-[#dbff00] tabular-nums mt-2">
            {metrics.availabilityRate}%
          </div>
          <div className="text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60 mt-1.5 tabular-nums">
            {t.founder.kpis.availabilityRateSub(
              metrics.inStockItemsCount,
              metrics.totalCatalogCount,
              metrics.totalAvailableUnits
            )}
          </div>
        </div>
      </div>

      {/* Category & City Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 5 Categories Distribution */}
        <section className="kril-glass rounded-[24px] p-6 space-y-5 kril-shadow-1">
          <div>
            <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.founder.breakdowns.categoryTitle}
            </h2>
            <p className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65 mt-0.5">
              {t.founder.breakdowns.categorySub}
            </p>
          </div>

          <div className="space-y-4">
            {metrics.categoryStats.map((stat) => {
              const barPct =
                stat.revenueMad > 0
                  ? Math.max(8, Math.round((stat.revenueMad / metrics.maxCategoryRevenue) * 100))
                  : Math.max(6, Math.round((stat.availableUnits / metrics.maxCategoryUnits) * 45));

              return (
                <div key={stat.category} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                      {CATEGORY_LABELS[stat.category][language]}
                    </span>
                    <div className="flex items-center gap-2 font-mono tabular-nums text-[#102c40]/75 dark:text-[#f7fafc]/75">
                      <span>{t.founder.breakdowns.itemsUnit(stat.itemsCount)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.founder.breakdowns.unitsUnit(stat.availableUnits)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-bold text-[#14907f] dark:text-[#dbff00]">
                        {formatMad(stat.revenueMad)}
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#102c40]/8 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        stat.revenueMad > 0
                          ? 'bg-[#14907f] dark:bg-[#dbff00]'
                          : 'bg-[#102c40]/30 dark:bg-white/30'
                      }`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Moroccan Cities Demand Breakdown */}
        <section className="kril-glass rounded-[24px] p-6 space-y-5 kril-shadow-1">
          <div>
            <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.founder.breakdowns.cityTitle}
            </h2>
            <p className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65 mt-0.5 tabular-nums">
              {language === 'darija'
                ? `${metrics.cityStats.length} مدن نشطة من أصل ${cities.length} مدينة مغربية`
                : language === 'en' ? `${metrics.cityStats.length} active cities out of ${cities.length} covered` : `${metrics.cityStats.length} villes actives sur ${cities.length} villes couvertes`}
            </p>
          </div>

          <div className="space-y-4">
            {metrics.cityStats.map((cityStat) => {
              const widthPct =
                cityStat.revenueMad > 0
                  ? Math.max(
                      10,
                      Math.round((cityStat.revenueMad / metrics.maxCityVolume) * 100)
                    )
                  : 8;

              return (
                <div key={cityStat.city} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                      {cityStat.city}
                    </span>
                    <div className="flex items-center gap-2 font-mono tabular-nums text-[#102c40]/75 dark:text-[#f7fafc]/75">
                      <span>{t.founder.breakdowns.unitsUnit(cityStat.availableUnits)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.founder.breakdowns.bookingsUnit(cityStat.bookingsCount)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-bold text-[#102c40] dark:text-[#dbff00]">
                        {formatMad(cityStat.revenueMad)}
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#102c40]/8 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        cityStat.revenueMad > 0
                          ? 'bg-[#dbff00] border border-[#102c40]/20 dark:border-transparent'
                          : 'bg-[#102c40]/25 dark:bg-white/25'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Split: Top Performing Equipment + Actionable Operational Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Performing Equipment */}
        <section className="lg:col-span-7 kril-glass rounded-[24px] overflow-hidden flex flex-col kril-shadow-1">
          <div className="p-6 pb-4 border-b border-[#102c40]/10 dark:border-white/10">
            <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.founder.topGear.title}
            </h2>
            <p className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65 mt-0.5">
              {t.founder.topGear.subtitle}
            </p>
          </div>

          {metrics.topEquipment.length === 0 ? (
            <div className="p-10 text-center space-y-1">
              <h3 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
                {t.founder.topGear.emptyTitle}
              </h3>
              <p className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65">
                {t.founder.topGear.emptyBody}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="bg-[#f7fafc]/80 dark:bg-[#071520] text-[#102c40]/70 dark:text-[#f7fafc]/70 text-xs font-semibold border-b border-[#102c40]/10 dark:border-white/10">
                    <th className="py-3 px-5 text-start">{t.founder.topGear.equipmentCol}</th>
                    <th className="py-3 px-4 text-start">{t.founder.topGear.cityCol}</th>
                    <th className="py-3 px-4 text-end">{t.founder.topGear.rentedCol}</th>
                    <th className="py-3 px-4 text-end">{t.founder.topGear.revenueCol}</th>
                    <th className="py-3 px-5 text-end">{t.founder.topGear.stockCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#102c40]/10 dark:divide-white/10 text-xs">
                  {metrics.topEquipment.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-white/60 dark:hover:bg-white/4 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-bold text-[#102c40] dark:text-[#f7fafc] max-w-[230px] truncate">
                        {row.title}
                      </td>
                      <td className="py-3.5 px-4 text-[#102c40]/75 dark:text-[#f7fafc]/75 whitespace-nowrap">
                        {row.city}
                      </td>
                      <td className="py-3.5 px-4 text-end font-mono font-bold tabular-nums text-[#102c40] dark:text-[#f7fafc]">
                        {row.rentedUnits}
                      </td>
                      <td className="py-3.5 px-4 text-end font-mono font-bold tabular-nums text-[#14907f] dark:text-[#dbff00] whitespace-nowrap">
                        {formatMad(row.revenueMad)}
                      </td>
                      <td className="py-3.5 px-5 text-end font-mono font-bold tabular-nums">
                        <span
                          className={
                            row.availableUnits === 0
                              ? 'text-rose-700 dark:text-rose-300'
                              : row.availableUnits === 1
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-[#102c40] dark:text-[#f7fafc]'
                          }
                        >
                          {row.availableUnits}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Actionable Business & Operational Alerts */}
        <section className="lg:col-span-5 kril-glass rounded-[24px] p-6 space-y-4 kril-shadow-1">
          <div>
            <h2 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.founder.alerts.title}
            </h2>
            <p className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65 mt-0.5">
              {t.founder.alerts.subtitle}
            </p>
          </div>

          {!hasAlerts ? (
            <div className="p-5 rounded-[18px] bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/12 dark:border-white/12 flex items-start gap-3">
              <CheckCircle2
                className="w-5 h-5 text-[#14907f] dark:text-[#dbff00] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <div className="text-sm font-bold text-[#102c40] dark:text-[#f7fafc]">
                  {t.founder.alerts.allClearTitle}
                </div>
                <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-1">
                  {t.founder.alerts.allClearBody}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {metrics.outOfStockItems.length > 0 && (
                <div className="p-4 rounded-[18px] bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/40 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="w-4 h-4 text-rose-700 dark:text-rose-300 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-rose-900 dark:text-rose-200">
                        {t.founder.alerts.outOfStockTitle(
                          metrics.outOfStockItems.length
                        )}
                      </h3>
                      <p className="text-xs text-rose-800/90 dark:text-rose-200/85 mt-1">
                        {t.founder.alerts.outOfStockDesc(
                          metrics.outOfStockItems
                            .map((item) => getEquipmentTitle(item))
                            .join(', ')
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAdmin({ tab: 'inventory', inventoryFilter: 'out' })
                    }
                    className="kril-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-[12px] bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#102c40] cursor-pointer"
                  >
                    <span>{t.founder.alerts.outOfStockAction}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </div>
              )}

              {metrics.inspectCount > 0 && (
                <div className="p-4 rounded-[18px] bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-500/40 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <ClipboardCheck
                      className="w-4 h-4 text-sky-700 dark:text-sky-300 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-sky-900 dark:text-sky-200">
                        {t.founder.alerts.verifyTitle(metrics.inspectCount)}
                      </h3>
                      <p className="text-xs text-sky-800/90 dark:text-sky-200/85 mt-1">
                        {t.founder.alerts.verifyDesc}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAdmin({ tab: 'bookings', statusFilter: 'À vérifier' })
                    }
                    className="kril-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-[12px] bg-[#102c40] text-[#f7fafc] dark:bg-[#dbff00] dark:text-[#102c40] cursor-pointer"
                  >
                    <span>{t.founder.alerts.verifyAction}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </div>
              )}

              {metrics.pendingCount > 0 && (
                <div className="p-4 rounded-[18px] bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-500/40 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <Clock
                      className="w-4 h-4 text-amber-800 dark:text-amber-300 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-amber-950 dark:text-amber-200">
                        {t.founder.alerts.pendingTitle(metrics.pendingCount)}
                      </h3>
                      <p className="text-xs text-amber-900/90 dark:text-amber-200/85 mt-1">
                        {t.founder.alerts.pendingDesc}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAdmin({ tab: 'bookings', statusFilter: 'En attente' })
                    }
                    className="kril-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-[12px] bg-[#102c40] text-[#f7fafc] dark:bg-[#dbff00] dark:text-[#102c40] cursor-pointer"
                  >
                    <span>{t.founder.alerts.pendingAction}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </div>
              )}

              {metrics.lowStockItems.length > 0 && (
                <div className="p-4 rounded-[18px] bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/15 dark:border-white/15 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="w-4 h-4 text-[#14907f] dark:text-[#dbff00] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc]">
                        {t.founder.alerts.lowStockTitle(
                          metrics.lowStockItems.length
                        )}
                      </h3>
                      <p className="text-xs text-[#102c40]/75 dark:text-[#f7fafc]/75 mt-1">
                        {t.founder.alerts.lowStockDesc(
                          metrics.lowStockItems
                            .map((item) => getEquipmentTitle(item))
                            .join(', ')
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAdmin({ tab: 'inventory', inventoryFilter: 'low' })
                    }
                    className="kril-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
                  >
                    <span>{t.founder.alerts.lowStockAction}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Founder-Only Admin & Role Management Section */}
      <section className="kril-glass rounded-[24px] overflow-hidden kril-shadow-1">
        <div className="p-6 border-b border-[#102c40]/10 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 kril-mono-label font-bold text-[#14907f] dark:text-[#dbff00]">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>{t.founder.roleTag}</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#102c40] dark:text-[#f7fafc]">
              {t.founder.adminMgmt.heading}
            </h2>
            <p className="text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70 max-w-2xl">
              {t.founder.adminMgmt.subheading}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-[14px] bg-[#102c40] dark:bg-[#071520] text-[#f7fafc] border border-[#102c40] dark:border-[#dbff00]/30">
              <div className="text-[11px] text-[#f7fafc]/70">
                {t.founder.adminMgmt.adminsCountLabel}
              </div>
              <div className="font-mono text-lg font-bold text-[#dbff00] tabular-nums">
                {adminsCount}
              </div>
            </div>
            <div className="px-4 py-2.5 rounded-[14px] bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/12 dark:border-white/12">
              <div className="text-[11px] text-[#102c40]/65 dark:text-[#f7fafc]/65">
                {t.founder.adminMgmt.membersCountLabel}
              </div>
              <div className="font-mono text-lg font-bold text-[#102c40] dark:text-[#f7fafc] tabular-nums">
                {membersCount}
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {/* Search + Direct Email/UID Lookup */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#14907f] dark:text-[#dbff00] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  if (lookupNotFound) setLookupNotFound(false);
                }}
                placeholder={t.founder.adminMgmt.searchPlaceholder}
                aria-label={t.founder.adminMgmt.searchPlaceholder}
                className="w-full ps-10 pe-9 py-2.5 min-h-[44px] text-xs rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] placeholder:text-[#102c40]/45 dark:placeholder:text-[#f7fafc]/45 focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00]"
              />
              {userSearch && (
                <button
                  type="button"
                  onClick={() => setUserSearch('')}
                  aria-label={t.catalog.clearSearch}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1 text-[#102c40]/50 dark:text-[#f7fafc]/60 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <form onSubmit={handleDirectLookup} className="flex gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => {
                  setLookupInput(e.target.value);
                  if (lookupNotFound) setLookupNotFound(false);
                }}
                placeholder={t.founder.adminMgmt.lookupPlaceholder}
                aria-label={t.founder.adminMgmt.lookupPlaceholder}
                className="flex-1 px-3.5 py-2.5 min-h-[44px] text-xs font-mono rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] placeholder:text-[#102c40]/45 dark:placeholder:text-[#f7fafc]/45 focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00]"
              />
              <button
                type="submit"
                disabled={lookupLoading || !lookupInput.trim()}
                className="kril-btn px-4 py-2.5 min-h-[44px] text-xs font-bold rounded-[14px] bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#102c40] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {t.founder.adminMgmt.lookupBtn}
              </button>
            </form>
          </div>

          {lookupNotFound && (
            <div className="px-4 py-2.5 rounded-[14px] bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-500/40 text-xs text-amber-900 dark:text-amber-200">
              {t.founder.adminMgmt.lookupNotFound}
            </div>
          )}

          {roleFeedback && (
            <div
              role="status"
              className={`px-4 py-2.5 rounded-[14px] border text-xs font-semibold flex items-center justify-between gap-2 ${
                roleFeedback.type === 'success'
                  ? 'bg-[#dbff00]/25 dark:bg-[#dbff00]/15 border-[#102c40]/20 dark:border-[#dbff00]/40 text-[#102c40] dark:text-[#dbff00]'
                  : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-500/40 text-rose-800 dark:text-rose-200'
              }`}
            >
              <span>{roleFeedback.message}</span>
              <button
                type="button"
                onClick={() => setRoleFeedback(null)}
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {filteredUsers.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65 border border-dashed border-[#102c40]/15 dark:border-white/15 rounded-[18px]">
              {t.founder.adminMgmt.emptyUsers}
            </div>
          ) : (
            <div className="divide-y divide-[#102c40]/10 dark:divide-white/10 border border-[#102c40]/12 dark:border-white/12 rounded-[18px] overflow-hidden">
              {filteredUsers.map((accountUser) => {
                const isFounderAccount = accountUser.role === 'founder';
                const isAdminAccount = accountUser.role === 'admin';
                const isSelf = accountUser.uid === userProfile?.uid;
                const isPendingConfirm =
                  confirmRoleChange?.uid === accountUser.uid;
                const isBusy = updatingUid === accountUser.uid;
                const displayName = getPersonName(accountUser.displayName);

                return (
                  <div
                    key={accountUser.uid}
                    className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white/85 dark:bg-[#0c2030]/85 hover:bg-white dark:hover:bg-white/6 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#102c40] dark:text-[#f7fafc]">
                          {displayName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 kril-mono-label font-bold px-2 py-0.5 rounded-[6px] border whitespace-nowrap ${
                            isFounderAccount
                              ? 'bg-[#dbff00] text-[#102c40] border-[#102c40]/20'
                              : isAdminAccount
                                ? 'bg-[#102c40] text-[#dbff00] border-[#102c40] dark:border-[#dbff00]/45'
                                : 'bg-[#f7fafc] text-[#102c40]/75 border-[#102c40]/15 dark:bg-[#071520] dark:text-[#f7fafc]/80 dark:border-white/15'
                          }`}
                        >
                          {isFounderAccount ? (
                            <Crown className="w-3 h-3" aria-hidden="true" />
                          ) : isAdminAccount ? (
                            <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                          ) : (
                            <Shield className="w-3 h-3" aria-hidden="true" />
                          )}
                          {isFounderAccount
                            ? t.founder.adminMgmt.roleFounder
                            : isAdminAccount
                              ? t.founder.adminMgmt.roleAdmin
                              : t.founder.adminMgmt.roleUser}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70">
                        <span>{accountUser.email || '—'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#14907f] dark:text-[#dbff00]">
                          {accountUser.city}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] opacity-75">
                          UID: {accountUser.uid}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isFounderAccount ? (
                        <span className="text-xs font-semibold text-[#102c40]/60 dark:text-[#f7fafc]/60 px-2.5 py-1.5 rounded-[12px] bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/10 dark:border-white/10">
                          {isSelf
                            ? t.founder.adminMgmt.selfProtected
                            : t.founder.adminMgmt.founderProtected}
                        </span>
                      ) : isPendingConfirm ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleConfirmRoleUpdate(
                                accountUser,
                                confirmRoleChange.nextRole
                              )
                            }
                            className={`kril-btn px-3 py-1.5 min-h-[36px] text-xs font-bold rounded-[12px] cursor-pointer disabled:opacity-50 ${
                              confirmRoleChange.nextRole === 'admin'
                                ? 'bg-[#dbff00] text-[#102c40] hover:bg-[#c9eb00]'
                                : 'bg-rose-600 text-white hover:bg-rose-700'
                            }`}
                          >
                            {t.founder.adminMgmt.confirmBtn}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmRoleChange(null)}
                            className="px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-[12px] border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] cursor-pointer"
                          >
                            {t.founder.adminMgmt.cancelBtn}
                          </button>
                        </div>
                      ) : isAdminAccount ? (
                        <button
                          type="button"
                          disabled={isBusy || isSelf}
                          onClick={() =>
                            setConfirmRoleChange({
                              uid: accountUser.uid,
                              nextRole: 'user',
                            })
                          }
                          className="kril-btn inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-bold rounded-[12px] border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.founder.adminMgmt.demoteBtn}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy || isSelf}
                          onClick={() =>
                            setConfirmRoleChange({
                              uid: accountUser.uid,
                              nextRole: 'admin',
                            })
                          }
                          className="kril-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.founder.adminMgmt.promoteBtn}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </motion.div>
  );
}
