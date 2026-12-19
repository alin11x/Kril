import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  ChevronDown,
  ClipboardList,
  Heart,
  LogOut,
  ShieldCheck,
  Crown,
  Menu,
  Moon,
  PlusCircle,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import type {
  AppNotification,
  AppView,
  Language,
  ThemeMode,
  UserProfile,
} from '../types';
import { COPY, getPersonName } from '../i18n/translations';
import { AnimatedBrandMark } from './AnimatedBrandMark';
import { NotificationBell } from './NotificationBell';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  language: Language;
  theme: ThemeMode;
  activeView: AppView;
  cartCount: number;
  favoriteCount?: number;
  userProfile: UserProfile | null;
  brandDocked: boolean;
  notifications?: AppNotification[];
  onNavigateView: (view: AppView, anchorId?: string) => void;
  onOpenCart: () => void;
  onOpenListGear: () => void;
  onOpenAuth: () => void;
  onToggleLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onSelectNotification?: (notification: AppNotification) => void;
  onSignOut?: () => void;
}

type NavKey = 'about' | 'catalog' | 'how-it-works' | 'faq' | 'admin' | 'founder';

export function Header({
  language,
  theme,
  activeView,
  cartCount,
  favoriteCount = 0,
  userProfile,
  brandDocked,
  notifications = [],
  onNavigateView,
  onOpenCart,
  onOpenListGear,
  onOpenAuth,
  onToggleLanguage,
  onToggleTheme,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onSelectNotification,
  onSignOut,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const isFounderRole = userProfile?.role === 'founder';
  const isStaffRole = isFounderRole || userProfile?.role === 'admin';
  const [activeSection, setActiveSection] = useState<NavKey>('catalog');
  const t = COPY[language];
  const isDark = theme === 'dark';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    if (activeView !== 'marketplace') return;
    const sectionIds: ('about' | 'catalog' | 'how-it-works' | 'faq')[] = [
      'about',
      'catalog',
      'how-it-works',
      'faq',
    ];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id as NavKey);
          }
        }
      },
      { rootMargin: '-32% 0px -52% 0px', threshold: 0.05 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [activeView]);

  const activeNavKey: NavKey =
    activeView === 'admin'
      ? 'admin'
      : activeView === 'founder'
        ? 'founder'
        : activeSection;

  const handleNav = (view: AppView, anchorId?: string) => {
    setMobileMenuOpen(false);
    if (anchorId) {
      setActiveSection(anchorId as NavKey);
    }
    onNavigateView(view, anchorId);
  };

  const firstName = userProfile
    ? getPersonName(userProfile.displayName).split(' ')[0]
    : null;

  const navItems: { key: NavKey; label: string; view: AppView; anchor?: string }[] = [
    { key: 'about', label: t.nav.about, view: 'marketplace', anchor: 'about' },
    { key: 'catalog', label: t.nav.catalog, view: 'marketplace', anchor: 'catalog' },
    {
      key: 'how-it-works',
      label: t.nav.howItWorks,
      view: 'marketplace',
      anchor: 'how-it-works',
    },
    { key: 'faq', label: t.nav.faq, view: 'marketplace', anchor: 'faq' },
  ];

  const staffItems: { key: NavKey; label: string; view: AppView; icon: typeof ShieldCheck }[] = [
    ...(isStaffRole
      ? [{ key: 'admin' as NavKey, label: t.nav.admin, view: 'admin' as AppView, icon: ShieldCheck }]
      : []),
    ...(isFounderRole
      ? [{ key: 'founder' as NavKey, label: t.nav.founder, view: 'founder' as AppView, icon: Crown }]
      : []),
  ];

  return (
    <header className="sticky top-3 z-40 px-3 sm:px-6 pointer-events-none">
      <div
        className={`pointer-events-auto mx-auto transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] kril-glass ${
          scrolled
            ? 'max-w-[1200px] px-3.5 sm:px-5 py-2 kril-shadow-2'
            : 'max-w-[1320px] px-4 sm:px-6 py-2.5 kril-shadow-1'
        } rounded-[24px] [background-color:rgba(247,250,252,0.96)] dark:[background-color:rgba(7,21,32,0.94)]`}
      >
        <div className="flex items-center justify-between gap-2 lg:gap-4">
          {/* Dock Target Brand Mark */}
          <div
            id="kril-header-brand-target"
            className={`shrink-0 transition-opacity duration-200 ${
              brandDocked ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <AnimatedBrandMark
              onClick={() => handleNav('marketplace')}
              tone={isDark ? 'on-dark' : 'on-light'}
              language={language}
            />
          </div>

          {/* Floating Pill Center Navigation with layoutId indicator */}
          <nav
            aria-label="Navigation principale"
            className="hidden lg:flex items-center gap-1 p-1 rounded-[14px] bg-[#102c40]/6 dark:bg-white/6 border border-[#102c40]/10 dark:border-white/10"
          >
            {navItems.map((item) => {
              const isActive = activeNavKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNav(item.view, item.anchor)}
                  className={`relative px-3 py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 rounded-[10px] transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#102c40] dark:text-[#071520] font-bold'
                      : 'text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/8 dark:hover:bg-white/10'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="kril-header-active-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-[10px] bg-[#dbff00] -z-0"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utility Controls + Primary Cart CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenListGear}
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-[14px] border border-[#102c40]/16 dark:border-white/16 bg-white/65 dark:bg-white/8 hover:bg-white dark:hover:bg-white/15 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] whitespace-nowrap shrink-0 cursor-pointer kril-btn"
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#14907f] dark:text-[#dbff00] shrink-0" aria-hidden="true" />
              <span>{t.nav.listGear}</span>
            </button>

            {/* Combined Language + Theme Segmented Control */}
            <div className="hidden sm:inline-flex items-center p-0.5 rounded-[14px] bg-[#102c40]/8 dark:bg-white/8 border border-[#102c40]/12 dark:border-white/14">
              <label className="relative inline-flex items-center">
                <span className="sr-only">{t.hero.langLabel}</span>
                <select
                  value={language}
                  onChange={(e) => onToggleLanguage(e.target.value as Language)}
                  aria-label={t.hero.langLabel}
                  className="appearance-none pl-2.5 pr-6 py-1.5 min-h-[34px] rounded-[11px] bg-transparent text-xs font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-white/75 dark:hover:bg-white/12 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14907f]"
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                  <option value="darija">دارجة</option>
                </select>
                <span aria-hidden="true" className="pointer-events-none absolute right-2 text-[9px] text-[#102c40]/60 dark:text-white/60">▾</span>
              </label>
              <span
                aria-hidden="true"
                className="w-px h-4 bg-[#102c40]/15 dark:bg-white/15"
              />
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? t.theme.switchToLight : t.theme.switchToDark}
                aria-pressed={isDark}
                title={isDark ? t.theme.switchToLight : t.theme.switchToDark}
                className="inline-flex items-center justify-center w-8 h-[34px] rounded-[11px] text-[#102c40] dark:text-[#dbff00] hover:bg-white/75 dark:hover:bg-white/12 cursor-pointer transition-colors"
              >
                {isDark ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Favorites View Shortcut */}
            <button
              type="button"
              onClick={() => handleNav('favorites')}
              aria-label={t.nav.favorites}
              title={t.nav.favorites}
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[38px] rounded-[14px] border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer kril-btn ${
                activeView === 'favorites'
                  ? 'border-[#102c40] dark:border-[#dbff00] bg-[#102c40]/10 dark:bg-[#dbff00]/15 text-[#102c40] dark:text-[#dbff00]'
                  : 'border-[#102c40]/15 dark:border-white/15 bg-white/60 dark:bg-white/8 hover:bg-white dark:hover:bg-white/14 text-[#102c40] dark:text-[#f7fafc]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 shrink-0 ${
                  favoriteCount > 0
                    ? 'fill-[#14907f] text-[#14907f] dark:fill-[#dbff00] dark:text-[#dbff00]'
                    : 'text-[#14907f] dark:text-[#dbff00]'
                }`}
                aria-hidden="true"
              />
              {favoriteCount > 0 && (
                <span className="font-mono text-[11px] tabular-nums">
                  {favoriteCount}
                </span>
              )}
            </button>

            {/* In-App Notifications */}
            {userProfile && onMarkNotificationRead && onMarkAllNotificationsRead && onSelectNotification && (
              <NotificationBell
                language={language}
                notifications={notifications}
                onMarkRead={onMarkNotificationRead}
                onMarkAllRead={onMarkAllNotificationsRead}
                onSelectNotification={onSelectNotification}
              />
            )}

            {/* Account / Sign In (dropdown with role-aware links) */}
            <div className="relative hidden md:block" ref={accountMenuRef}>
              <button
                type="button"
                aria-haspopup={userProfile ? 'menu' : undefined}
                aria-expanded={userProfile ? accountMenuOpen : undefined}
                onClick={() => {
                  if (userProfile) {
                    setAccountMenuOpen((v) => !v);
                  } else {
                    onOpenAuth();
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-[14px] border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer kril-btn ${
                  activeView === 'account' || accountMenuOpen
                    ? 'border-[#102c40] dark:border-[#dbff00] bg-[#102c40]/10 dark:bg-[#dbff00]/15 text-[#102c40] dark:text-[#dbff00]'
                    : 'border-[#102c40]/15 dark:border-white/15 bg-white/60 dark:bg-white/8 hover:bg-white dark:hover:bg-white/14 text-[#102c40] dark:text-[#f7fafc]'
                }`}
              >
                <User className="w-3.5 h-3.5 text-[#14907f] dark:text-[#dbff00] shrink-0" aria-hidden="true" />
                <span className="max-w-[92px] truncate">
                  {firstName || t.nav.signIn}
                </span>
                {userProfile && <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
              </button>

              {userProfile && accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute end-0 top-full mt-2 w-64 rounded-[16px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#0b1f2e] shadow-2xl p-1.5 z-50"
                >
                  <p className="px-3 pt-2 pb-1 text-[11px] opacity-70 truncate">{userProfile.email}</p>
                  {[
                    { label: t.nav.account, view: 'account' as AppView, icon: User },
                    { label: t.nav.ownerDashboard, view: 'owner-dashboard' as AppView, icon: ClipboardList },
                    { label: t.nav.favorites, view: 'favorites' as AppView, icon: Heart },
                    ...staffItems.map((i) => ({ label: i.label, view: i.view, icon: i.icon })),
                  ].map((entry) => (
                    <button
                      key={entry.view}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleNav(entry.view);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[40px] rounded-[12px] text-sm font-semibold text-start text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/8 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <entry.icon className="w-4 h-4 text-[#14907f] dark:text-[#dbff00] shrink-0" aria-hidden="true" />
                      <span className="truncate">{entry.label}</span>
                    </button>
                  ))}
                  {isStaffRole && (
                    <a
                      href="/?guide=1"
                      role="menuitem"
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[40px] rounded-[12px] text-sm font-semibold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/8 dark:hover:bg-white/10"
                    >
                      <BookOpen className="w-4 h-4 text-[#14907f] dark:text-[#dbff00] shrink-0" aria-hidden="true" />
                      <span>{language === 'darija' ? 'دليل الديمو' : language === 'en' ? 'Demo guide' : 'Guide démo'}</span>
                    </a>
                  )}
                  {onSignOut && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[40px] rounded-[12px] text-sm font-semibold text-start text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer border-t border-[#102c40]/10 dark:border-white/10 mt-1"
                    >
                      <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{language === 'darija' ? 'خروج' : language === 'en' ? 'Sign out' : 'Déconnexion'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Primary Volt Cart CTA */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onOpenCart}
              className="kril-btn-primary inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 min-h-[38px] text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.nav.cartButton}</span>
              <AnimatePresence mode="popLayout">
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.7, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                    className="font-mono text-xs font-bold tabular-nums bg-[#102c40] text-[#dbff00] px-1.5 py-0.5 rounded-[6px]"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-[14px] border border-[#102c40]/15 dark:border-white/15 text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/8 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden overflow-hidden"
            >
              <div className="mt-3 pt-3 border-t border-[#102c40]/12 dark:border-white/12 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {navItems.map((item) => {
                    const isActive = activeNavKey === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleNav(item.view, item.anchor)}
                        className={`w-full text-start px-3 py-2.5 rounded-[14px] text-sm font-medium transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#dbff00] text-[#102c40] font-bold'
                            : 'text-[#102c40]/85 dark:text-[#f7fafc]/85 hover:bg-[#102c40]/8 dark:hover:bg-white/8'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}

                  {staffItems.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleNav(item.view)}
                      className={`w-full text-start px-3 py-2.5 rounded-[14px] text-sm font-medium transition-colors cursor-pointer ${
                        activeNavKey === item.key
                          ? 'bg-[#dbff00] text-[#102c40] font-bold'
                          : 'text-[#102c40]/85 dark:text-[#f7fafc]/85 hover:bg-[#102c40]/8 dark:hover:bg-white/8'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenListGear();
                    }}
                    className="w-full text-start px-3 py-2.5 rounded-[14px] text-sm font-bold text-[#14907f] dark:text-[#dbff00] hover:bg-[#102c40]/8 dark:hover:bg-white/8 transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.nav.listGear}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNav('favorites')}
                    className={`w-full text-start px-3 py-2.5 rounded-[14px] text-sm font-medium transition-colors inline-flex items-center justify-between gap-2 cursor-pointer ${
                      activeView === 'favorites'
                        ? 'bg-[#dbff00] text-[#102c40] font-bold'
                        : 'text-[#102c40]/85 dark:text-[#f7fafc]/85 hover:bg-[#102c40]/8 dark:hover:bg-white/8'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.nav.favorites}</span>
                    </span>
                    {favoriteCount > 0 && (
                      <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded-[6px] bg-[#102c40]/10 dark:bg-white/10">
                        {favoriteCount}
                      </span>
                    )}
                  </button>

                  {userProfile && (
                    <button
                      type="button"
                      onClick={() => handleNav('owner-dashboard')}
                      className={`w-full text-start px-3 py-2.5 rounded-[14px] text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer ${
                        activeView === 'owner-dashboard'
                          ? 'bg-[#dbff00] text-[#102c40] font-bold'
                          : 'text-[#102c40]/85 dark:text-[#f7fafc]/85 hover:bg-[#102c40]/8 dark:hover:bg-white/8'
                      }`}
                    >
                      <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.nav.ownerDashboard}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (userProfile) {
                        handleNav('account');
                      } else {
                        onOpenAuth();
                      }
                    }}
                    className={`w-full text-start px-3 py-2.5 rounded-[14px] text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'account'
                        ? 'bg-[#dbff00] text-[#102c40] font-bold'
                        : 'text-[#102c40]/85 dark:text-[#f7fafc]/85 hover:bg-[#102c40]/8 dark:hover:bg-white/8'
                    }`}
                  >
                    {userProfile ? `${t.nav.account} (${firstName})` : t.nav.signIn}
                  </button>

                  {userProfile && onSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full text-start px-3 py-2.5 rounded-[14px] text-sm font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                    >
                      {language === 'darija' ? 'خروج' : language === 'en' ? 'Sign out' : 'Déconnexion'}
                    </button>
                  )}

                  <PWAInstallButton language={language} variant="drawer" />
                </div>

                <div className="pt-3 border-t border-[#102c40]/12 dark:border-white/12 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center p-1 bg-[#102c40]/8 dark:bg-white/10 rounded-[14px]">
                    <button
                      type="button"
                      onClick={() => onToggleLanguage('fr')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                      className={`px-3 py-1.5 text-xs font-bold rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                      className={`px-3 py-1.5 text-xs font-bold rounded-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        language === 'darija'
                          ? 'bg-[#dbff00] text-[#102c40]'
                          : 'text-[#102c40]/80 dark:text-[#f7fafc]/80'
                      }`}
                    >
                      الدارجة / Darija
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-[14px] bg-[#102c40]/8 dark:bg-white/10 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] cursor-pointer"
                  >
                    {isDark ? (
                      <>
                        <Sun className="w-4 h-4 text-[#dbff00]" aria-hidden="true" />
                        <span>{t.theme.nightLabel}</span>
                      </>
                    ) : (
                      <>
                        <Moon className="w-4 h-4 text-[#102c40]" aria-hidden="true" />
                        <span>{t.theme.dayLabel}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
