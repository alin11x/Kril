import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Lock, Mail, MapPin, User, X } from 'lucide-react';
import { COPY } from '../i18n/translations';
import type { Language } from '../types';
import { KrilWordmark } from './brand/KrilWordmark';
import type { DemoAccountKind } from '../data/demoAccounts';

export type AuthGateContext = 'default' | 'booking' | 'listing';

interface AuthModalProps {
  isOpen: boolean;
  language: Language;
  cities: string[];
  gateContext: AuthGateContext;
  isFirebaseConfigured: boolean;
  onClose: () => void;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (payload: {
    displayName: string;
    email: string;
    password: string;
    city: string;
  }) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  /** Shown only when provided (demo mode). */
  onDemoLogin?: (kind: DemoAccountKind) => Promise<void>;
}

function mapAuthErrorMessage(err: unknown, fallback: string, language: Language): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return language === 'darija'
      ? 'الإيميل ولا كلمة السر ماشي صحاح.'
      : language === 'en' ? 'Incorrect e-mail or password.' : 'E-mail ou mot de passe incorrect.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return language === 'darija'
      ? 'هاد الإيميل مستعمل ديجا فحساب آخر.'
      : language === 'en' ? 'This e-mail address is already in use.' : 'Cette adresse e-mail est déjà utilisée.';
  }
  if (raw.includes('auth/weak-password')) {
    return language === 'darija'
      ? 'كلمة السر ضعيفة بزاف (6 حروف على الأقل).'
      : language === 'en' ? 'Password too short (6 characters minimum).' : 'Mot de passe trop court (6 caractères minimum).';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return language === 'darija'
      ? 'تسدّات نافذة Google قبل ما يكمل الدخول.'
      : language === 'en' ? 'The Google window was closed before sign-in finished.' : 'La fenêtre Google a été fermée avant la fin de la connexion.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return language === 'darija'
      ? 'خاص تفعل هاد الطريقة فـ Firebase Authentication.'
      : language === 'en' ? 'Enable this sign-in method in Firebase Authentication.' : 'Activez cette méthode de connexion dans Firebase Authentication.';
  }
  return fallback;
}

export function AuthModal({
  isOpen,
  language,
  cities,
  gateContext,
  isFirebaseConfigured,
  onClose,
  onEmailSignIn,
  onEmailSignUp,
  onGoogleSignIn,
  onDemoLogin,
}: AuthModalProps) {
  const t = COPY[language];
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedCity, setSelectedCity] = useState(cities[0] ?? 'Casablanca');
  const [useCustomCity, setUseCustomCity] = useState(false);
  const [customCity, setCustomCity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (!cities.includes(selectedCity) && cities.length > 0) {
      setSelectedCity(cities[0]);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, cities, selectedCity, submitting, onClose]);

  const subtitle =
    gateContext === 'booking'
      ? t.auth.subtitleBookingGate
      : gateContext === 'listing'
        ? t.auth.subtitleListingGate
        : t.auth.subtitleDefault;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg(t.auth.errors.emailInvalid);
      return;
    }
    if (password.length < 6) {
      setErrorMsg(t.auth.errors.passwordLength);
      return;
    }

    if (mode === 'signup') {
      if (displayName.trim().length < 3) {
        setErrorMsg(t.auth.errors.fullNameRequired);
        return;
      }
      const chosenCity = (useCustomCity ? customCity : selectedCity).trim();
      if (chosenCity.length < 2) {
        setErrorMsg(t.auth.errors.cityRequired);
        return;
      }

      setSubmitting(true);
      try {
        await onEmailSignUp({
          displayName: displayName.trim(),
          email: trimmedEmail,
          password,
          city: chosenCity,
        });
        setPassword('');
      } catch (err) {
        setErrorMsg(mapAuthErrorMessage(err, t.auth.errors.genericAuth, language));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      await onEmailSignIn(trimmedEmail, password);
      setPassword('');
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err, t.auth.errors.genericAuth, language));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (kind: DemoAccountKind) => {
    if (!onDemoLogin) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onDemoLogin(kind);
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err, t.auth.errors.genericAuth, language));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err, t.auth.errors.genericAuth, language));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="auth-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071520]/65 dark:bg-[#071520]/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          onClick={() => {
            if (!submitting) onClose();
          }}
        >
          <motion.div
            key="auth-modal-card"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="w-full max-w-md bg-white/95 dark:bg-[#0b1f2e]/95 backdrop-blur-xl border border-[#102c40]/15 dark:border-white/16 rounded-[24px] kril-shadow-3 overflow-hidden max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#102c40] dark:bg-[#071520] text-[#f7fafc] flex items-start justify-between gap-4 border-b border-white/12 shrink-0">
              <div className="flex items-start gap-3">
                <div className="mt-1 shrink-0">
                  <KrilWordmark tone="on-dark" size="sm" />
                </div>
                <div>
                  <h2
                    id="auth-modal-title"
                    className="font-display text-lg font-bold text-[#f7fafc]"
                  >
                    {mode === 'signin' ? t.auth.titleSignIn : t.auth.titleSignUp}
                  </h2>
                  <p className="text-xs text-[#f7fafc]/75 mt-1 leading-relaxed">
                    {subtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                aria-label={t.modal.close}
                className="w-9 h-9 inline-flex items-center justify-center rounded-[14px] text-[#f7fafc]/80 hover:text-[#102c40] hover:bg-[#dbff00] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {!isFirebaseConfigured && (
                <div className="text-xs rounded-[14px] px-3.5 py-2.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-500/40 text-amber-950 dark:text-amber-200">
                  {t.auth.previewNotice}
                </div>
              )}

              {/* Sign In / Sign Up Switcher */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/12 dark:border-white/12 rounded-[14px]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                  }}
                  className={`py-2 px-3 text-xs font-bold rounded-[10px] transition-colors cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#102c40]'
                      : 'text-[#102c40]/75 dark:text-[#f7fafc]/75 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
                  }`}
                >
                  {t.auth.signInTab}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg(null);
                  }}
                  className={`py-2 px-3 text-xs font-bold rounded-[10px] transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#102c40]'
                      : 'text-[#102c40]/75 dark:text-[#f7fafc]/75 hover:text-[#102c40] dark:hover:text-[#f7fafc]'
                  }`}
                >
                  {t.auth.signUpTab}
                </button>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 rounded-[14px] px-3.5 py-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-fullname"
                      className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                    >
                      {t.auth.fullNameLabel}
                    </label>
                    <div className="relative">
                      <User
                        className="w-4 h-4 text-[#102c40]/45 dark:text-[#f7fafc]/45 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-fullname"
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={t.auth.fullNamePlaceholder}
                        className="w-full ps-10 pe-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                  >
                    {t.auth.emailLabel}
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-[#102c40]/45 dark:text-[#f7fafc]/45 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.auth.emailPlaceholder}
                      className="w-full ps-10 pe-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                  >
                    {t.auth.passwordLabel}
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-[#102c40]/45 dark:text-[#f7fafc]/45 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-password"
                      type="password"
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.auth.passwordPlaceholder}
                      className="w-full ps-10 pe-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                    />
                  </div>
                </div>

                {mode === 'signup' && (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="auth-city"
                        className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc]"
                      >
                        {t.auth.cityLabel}
                      </label>
                      <button
                        type="button"
                        onClick={() => setUseCustomCity((prev) => !prev)}
                        className="text-[11px] font-bold text-[#14907f] dark:text-[#dbff00] hover:underline cursor-pointer"
                      >
                        {useCustomCity
                          ? t.listing.useExistingCityBtn
                          : t.auth.addNewCityToggle}
                      </button>
                    </div>
                    <div className="relative">
                      <MapPin
                        className="w-4 h-4 text-[#102c40]/45 dark:text-[#f7fafc]/45 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      {useCustomCity ? (
                        <input
                          id="auth-city"
                          type="text"
                          value={customCity}
                          onChange={(e) => setCustomCity(e.target.value)}
                          placeholder={t.auth.newCityPlaceholder}
                          className="w-full ps-10 pe-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                        />
                      ) : (
                        <select
                          id="auth-city"
                          value={selectedCity}
                          onChange={(e) => setSelectedCity(e.target.value)}
                          className="w-full ps-10 pe-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                        >
                          {cities.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                )}

                {mode === 'signup' && isFirebaseConfigured && (
                  <p className="text-[11px] leading-relaxed text-[#102c40]/75 dark:text-[#f7fafc]/75 bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/12 dark:border-white/12 rounded-[12px] px-3 py-2">
                    {t.auth.emailVerificationSignupHint}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="kril-btn-primary w-full py-3 px-4 min-h-[46px] text-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting
                    ? t.auth.submitting
                    : mode === 'signin'
                      ? t.auth.submitSignIn
                      : t.auth.submitSignUp}
                </button>
              </form>

              {onDemoLogin && (
                <div className="rounded-[14px] border border-dashed border-[#102c40]/25 dark:border-white/25 p-3 space-y-2">
                  <p className="kril-mono-label text-[11px] text-[#102c40]/70 dark:text-[#f7fafc]/70">
                    {language === 'darija' ? 'دخول تجريبي (للعرض)' : language === 'en' ? 'Demo login' : 'Connexion démo'}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      ['renter', language === 'darija' ? 'مكتري' : language === 'en' ? 'Renter' : 'Locataire'],
                      ['owner', language === 'darija' ? 'مالك' : language === 'en' ? 'Owner' : 'Propriétaire'],
                      ['admin', 'Admin'],
                    ] as Array<[DemoAccountKind, string]>).map(([kind, label]) => (
                      <button
                        key={kind}
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleDemo(kind)}
                        data-testid={`demo-login-${kind}`}
                        className="kril-btn py-2 px-2 min-h-[40px] text-xs font-bold text-[#102c40] dark:text-[#f7fafc] bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/18 dark:border-white/18 hover:bg-[#102c40]/6 dark:hover:bg-white/10 rounded-[12px] cursor-pointer disabled:opacity-60"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isFirebaseConfigured && (
                <>
                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-[#102c40]/12 dark:border-white/12" />
                    <span className="shrink mx-3 kril-mono-label text-[11px] text-[#102c40]/55 dark:text-[#f7fafc]/55">
                      {t.auth.orDivider}
                    </span>
                    <div className="flex-grow border-t border-[#102c40]/12 dark:border-white/12" />
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleGoogle}
                    className="kril-btn w-full py-2.5 px-4 min-h-[44px] inline-flex items-center justify-center gap-2.5 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/18 dark:border-white/18 hover:bg-[#102c40]/6 dark:hover:bg-white/10 rounded-[14px] cursor-pointer disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.91 6.72-4.91Z"
                      />
                    </svg>
                    <span>{t.auth.googleBtn}</span>
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
