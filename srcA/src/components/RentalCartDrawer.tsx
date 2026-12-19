import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, AlertCircle, CheckCircle2, CreditCard, FileText, Trash2, X } from 'lucide-react';
import {
  COPY,
  PAYMENT_STATUS_LABELS,
  STATUS_LABELS,
  formatMad,
  getEquipmentTitle,
  getPersonName,
} from '../i18n/translations';
import {
  computeEndDate,
  getTodayDateString,
  isDateRangeAvailable,
  MAX_RENTAL_DAYS,
} from '../lib/availability';
import {
  buildAgencyPaymentCode,
  detectCardBrand,
  formatCardExpiry,
  formatCardNumber,
  getPaymentProvider,
  getPaymentProviderDescription,
  getPaymentProviderLabel,
  isCardCvcValid,
  isCardExpiryValid,
  KRIL_BANK_DETAILS,
  luhnValid,
  PAYMENT_PROVIDERS,
  PAYMENT_SIMULATION_NOTICE,
} from '../lib/payment';
import { calculateBookingPricing, clampRentalDays, SERVICE_FEE_PERCENT, splitPayment } from '../lib/pricing';
import type {
  Booking,
  CartItem,
  EquipmentItem,
  Language,
  MoroccanCity,
  PaymentMethod,
  UserProfile,
} from '../types';

export interface BookingSubmitPayload {
  fullName: string;
  phone: string;
  city: MoroccanCity;
  startDate: string;
  rentalDays: number;
  paymentMethod: PaymentMethod;
  paymentLast4?: string;
}

interface RentalCartDrawerProps {
  isOpen: boolean;
  language: Language;
  cities: string[];
  cart: CartItem[];
  equipment: EquipmentItem[];
  bookings: Booking[];
  rentalDays: number;
  preferredStartDate?: string;
  userProfile: UserProfile | null;
  bookingSubmitting: boolean;
  bookingError: string | null;
  lastConfirmedBooking: Booking | null;
  canOpenAdmin: boolean;
  onClose: () => void;
  onUpdateCartQuantity: (equipmentId: string, quantity: number) => void;
  onRemoveFromCart: (equipmentId: string) => void;
  onRentalDaysChange: (days: number) => void;
  onSubmitBooking: (payload: BookingSubmitPayload) => Promise<boolean>;
  onClearConfirmation: () => void;
  onOpenContract?: (booking: Booking) => void;
  onOpenAdmin: () => void;
  onOpenAccount: () => void;
}

export function isValidMoroccanPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s.-]/g, '');
  return /^(?:(?:\+|00)212|0)[5-7]\d{8}$/.test(cleaned);
}

interface FormErrors {
  cart?: string;
  fullName?: string;
  phone?: string;
  city?: string;
  startDate?: string;
  rentalDays?: string;
  demoCard?: string;
}

export function RentalCartDrawer({
  isOpen,
  language,
  cities,
  cart,
  equipment,
  bookings,
  rentalDays,
  preferredStartDate,
  userProfile,
  bookingSubmitting,
  bookingError,
  lastConfirmedBooking,
  canOpenAdmin,
  onClose,
  onUpdateCartQuantity,
  onRemoveFromCart,
  onRentalDaysChange,
  onSubmitBooking,
  onClearConfirmation,
  onOpenContract,
  onOpenAdmin,
  onOpenAccount,
}: RentalCartDrawerProps) {
  const t = COPY[language];
  const L = (fr: string, en: string, dj: string) =>
    language === 'darija' ? dj : language === 'en' ? en : fr;
  const isIdentityVerified =
    !userProfile ||
    userProfile.isVerified === true ||
    userProfile.verificationStatus === 'verified' ||
    userProfile.role === 'admin' ||
    userProfile.role === 'founder';
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState<MoroccanCity>(cities[0] ?? 'Casablanca');
  const [startDate, setStartDate] = useState(
    preferredStartDate || getTodayDateString()
  );
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('cash_on_handoff');
  const [demoCardNumber, setDemoCardNumber] = useState('');
  const [demoCardExpiry, setDemoCardExpiry] = useState('');
  const [demoCardCvc, setDemoCardCvc] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (preferredStartDate) {
      setStartDate(preferredStartDate);
    }
  }, [preferredStartDate]);

  useEffect(() => {
    if (userProfile?.displayName && !fullName.trim()) {
      setFullName(userProfile.displayName);
    }
    if (userProfile?.phone && !phone.trim()) {
      setPhone(userProfile.phone);
    }
    if (userProfile?.city && cities.includes(userProfile.city)) {
      setCity(userProfile.city);
    } else if (!cities.includes(city) && cities.length > 0) {
      setCity(cities[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userProfile, cities]);

  useEffect(() => {
    if (!lastConfirmedBooking) return;
    setErrors({});
  }, [lastConfirmedBooking]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !bookingSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, bookingSubmitting, onClose]);

  const resolvedItems = cart
    .map((entry) => {
      const item = equipment.find((eq) => eq.id === entry.equipmentId);
      if (!item) return null;
      return { ...entry, item };
    })
    .filter(
      (x): x is { equipmentId: string; quantity: number; item: EquipmentItem } =>
        x !== null
    );

  const safeDays = clampRentalDays(Number.isFinite(rentalDays) ? rentalDays : 1);
  const computedEndDate = startDate
    ? computeEndDate(startDate, safeDays)
    : '';
  const cartPricing = calculateBookingPricing(
    resolvedItems.map(({ item, quantity }) => ({
      dailyPriceMad: item.dailyPriceMad,
      cautionMad: item.cautionMad,
      quantity,
    })),
    safeDays
  );
  const subtotalMad = cartPricing.netSubtotalMad;
  const totalCautionMad = cartPricing.totalCautionMad;
  const grandTotalMad = cartPricing.grandTotalMad;
  const serviceFeeMad = cartPricing.serviceFeeMad;
  const paymentSplit = splitPayment(subtotalMad, totalCautionMad, paymentMethod);

  const overlappingTitles = resolvedItems
    .filter(
      ({ item, quantity }) =>
        startDate &&
        !isDateRangeAvailable(item, quantity, startDate, safeDays, bookings)
    )
    .map(({ item }) => getEquipmentTitle(item));

  const slideOutX = language === 'darija' ? '-100%' : '100%';

  const handleValidateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    if (resolvedItems.length === 0) {
      nextErrors.cart = t.cart.errors.emptyCart;
    }
    if (fullName.trim().length < 3) {
      nextErrors.fullName = t.cart.errors.fullNameRequired;
    }
    if (!isValidMoroccanPhone(phone)) {
      nextErrors.phone = t.cart.errors.phoneInvalid;
    }
    if (!city) {
      nextErrors.city = t.cart.errors.cityRequired;
    }
    const today = getTodayDateString();
    if (!startDate) {
      nextErrors.startDate = t.cart.errors.dateRequired;
    } else if (startDate < today) {
      nextErrors.startDate = t.cart.errors.datePast;
    }
    if (
      !Number.isInteger(rentalDays) ||
      rentalDays < 1 ||
      rentalDays > MAX_RENTAL_DAYS
    ) {
      nextErrors.rentalDays = t.cart.errors.daysRange;
    }
    if (overlappingTitles.length > 0 && !nextErrors.startDate) {
      nextErrors.startDate = t.cart.errors.dateOverlap(
        overlappingTitles.join(', ')
      );
    }

    const selectedProvider = getPaymentProvider(paymentMethod);
    const cardDigits = demoCardNumber.replace(/\D/g, '');
    if (selectedProvider.requiresCardDetails) {
      const brand = detectCardBrand(cardDigits);
      if (
        !luhnValid(cardDigits) ||
        !isCardExpiryValid(demoCardExpiry) ||
        !isCardCvcValid(demoCardCvc, brand) ||
        cardHolder.trim().length < 3
      ) {
        nextErrors.demoCard = L(
          'Vérifiez les informations de la carte (numéro, expiration, CVC, titulaire).',
          'Check the card details (number, expiry, CVC, holder).',
          'تأكد من معلومات البطاقة (الرقم، تاريخ الانتهاء، CVC، الإسم).'
        );
      }
    }
    if (!isIdentityVerified) {
      nextErrors.cart = L(
        'Vérification d’identité obligatoire avant de louer.',
        'Identity verification is required before renting.',
        'التحقق من الهوية إجباري قبل الكراء.'
      );
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const completed = await onSubmitBooking({
      fullName: fullName.trim(),
      phone: phone.replace(/[\s.-]/g, ''),
      city,
      startDate,
      rentalDays,
      paymentMethod,
      ...(selectedProvider.requiresCardDetails
        ? { paymentLast4: cardDigits.slice(-4) }
        : {}),
    });

    if (completed) {
      setErrors({});
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="cart-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#071520]/60 dark:bg-[#071520]/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-cart-title"
          onClick={() => {
            if (!bookingSubmitting) onClose();
          }}
        >
          <motion.div
            key="cart-drawer-panel"
            initial={{ x: slideOutX }}
            animate={{ x: 0 }}
            exit={{ x: slideOutX }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="w-full max-w-lg bg-[#f7fafc]/95 dark:bg-[#071520]/95 backdrop-blur-xl h-full flex flex-col border-s border-[#102c40]/15 dark:border-white/16 rounded-s-[24px] kril-shadow-3 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-white/12 bg-[#102c40] dark:bg-[#0b1f2e] text-[#f7fafc] flex items-center justify-between gap-4 shrink-0">
              <div>
                <h2
                  id="drawer-cart-title"
                  className="font-display text-lg font-bold text-[#f7fafc]"
                >
                  {t.cart.title}
                </h2>
                <p className="text-xs text-[#f7fafc]/75 mt-0.5">
                  {t.cart.subtitle}
                </p>
              </div>
              <button
                type="button"
                disabled={bookingSubmitting}
                onClick={onClose}
                aria-label={t.modal.close}
                className="w-9 h-9 inline-flex items-center justify-center rounded-[14px] text-[#f7fafc]/80 hover:text-[#102c40] hover:bg-[#dbff00] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {lastConfirmedBooking ? (
                <div className="bg-white dark:bg-[#0c2030] border border-[#102c40]/15 dark:border-white/15 rounded-[24px] p-5 space-y-4 kril-shadow-1">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-[12px] bg-[#dbff00] text-[#102c40] flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
                          {t.cart.confirmationTitle}
                        </h3>
                        <span className="kril-mono-label font-bold text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-500/40 px-2 py-0.5 rounded-[6px]">
                          {STATUS_LABELS[lastConfirmedBooking.status][language]}
                        </span>
                      </div>
                      <p className="text-sm text-[#102c40]/75 dark:text-[#f7fafc]/75">
                        {t.cart.confirmationBody}
                      </p>
                    </div>
                  </div>

                  <div className="bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/12 dark:border-white/12 rounded-[16px] p-4 space-y-2.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#102c40]/65 dark:text-[#f7fafc]/65">
                        {t.cart.referenceLabel}
                      </span>
                      <span className="font-mono font-bold text-[#14907f] dark:text-[#dbff00]">
                        {lastConfirmedBooking.referenceCode || lastConfirmedBooking.id}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#102c40]/65 dark:text-[#f7fafc]/65">
                        {t.cart.fullName}
                      </span>
                      <span className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                        {getPersonName(lastConfirmedBooking.fullName)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#102c40]/65 dark:text-[#f7fafc]/65">
                        {t.cart.city}
                      </span>
                      <span className="font-bold text-[#102c40] dark:text-[#f7fafc]">
                        {lastConfirmedBooking.city}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#102c40]/65 dark:text-[#f7fafc]/65">
                        {t.cart.startDate}
                      </span>
                      <span className="font-mono text-[#102c40] dark:text-[#f7fafc] tabular-nums">
                        {lastConfirmedBooking.startDate} →{' '}
                        {lastConfirmedBooking.endDate ||
                          computeEndDate(
                            lastConfirmedBooking.startDate,
                            lastConfirmedBooking.rentalDays
                          )}{' '}
                        ({t.cart.daysUnit(lastConfirmedBooking.rentalDays)})
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#102c40]/65 dark:text-[#f7fafc]/65">
                        {t.cart.paymentMethodLabel}
                      </span>
                      <span className="font-bold text-[#102c40] dark:text-[#f7fafc] text-end">
                        {(() => {
                          const prov = getPaymentProvider(
                            lastConfirmedBooking.paymentMethod
                          );
                          const label = getPaymentProviderLabel(prov, language);
                          return lastConfirmedBooking.paymentLast4
                            ? `${label} (•••• ${lastConfirmedBooking.paymentLast4})`
                            : label;
                        })()}
                      </span>
                    </div>
                    {lastConfirmedBooking.paymentStatus && (
                      <div className="flex justify-between gap-2">
                        <span className="text-[#102c40]/65 dark:text-[#f7fafc]/65">
                          {t.cart.paymentStatusLabel}
                        </span>
                        <span className="font-mono font-bold text-[#14907f] dark:text-[#dbff00]">
                          {PAYMENT_STATUS_LABELS[lastConfirmedBooking.paymentStatus][language]}
                        </span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-[#102c40]/10 dark:border-white/10 space-y-1">
                      {lastConfirmedBooking.items.map((line) => (
                        <div
                          key={line.equipmentId}
                          className="flex justify-between gap-2 text-[#102c40]/85 dark:text-[#f7fafc]/85"
                        >
                          <span className="truncate">
                            {line.quantity}× {line.title}
                          </span>
                          <span className="font-mono font-semibold shrink-0 tabular-nums">
                            {formatMad(
                              line.dailyPriceMad *
                                line.quantity *
                                lastConfirmedBooking.rentalDays
                            )}
                          </span>
                        </div>
                      ))}
                    </div>

                    {typeof lastConfirmedBooking.discountPercent === 'number' &&
                      lastConfirmedBooking.discountPercent > 0 && (
                        <div className="flex justify-between gap-2 text-xs text-[#14907f] dark:text-[#dbff00] font-semibold">
                          <span>
                            {t.cart.discountLabel(lastConfirmedBooking.discountPercent)}
                          </span>
                          <span className="font-mono tabular-nums">
                            -{formatMad(lastConfirmedBooking.discountMad ?? 0)}
                          </span>
                        </div>
                      )}

                    <div className="pt-2 border-t border-[#102c40]/15 dark:border-white/15 flex justify-between gap-2 text-sm font-bold text-[#102c40] dark:text-[#f7fafc]">
                      <span>{t.cart.subtotalLabel}</span>
                      <span className="font-mono tabular-nums text-[#14907f] dark:text-[#dbff00]">
                        {formatMad(lastConfirmedBooking.rentalSubtotalMad)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 text-xs text-[#102c40]/70 dark:text-[#f7fafc]/70">
                      <span>{t.cart.cautionLabel}</span>
                      <span className="font-mono tabular-nums">
                        {formatMad(lastConfirmedBooking.totalCautionMad)}
                      </span>
                    </div>
                  </div>

                  {(() => {
                    const bk = lastConfirmedBooking;
                    const fee = bk.serviceFeeMad ?? 0;
                    const split = splitPayment(bk.rentalSubtotalMad, bk.totalCautionMad, bk.paymentMethod ?? 'cash_on_handoff');
                    const ref = bk.referenceCode ?? bk.id;
                    const rows: [string, string][] = [];
                    if (bk.paymentMethod === 'bank_transfer') {
                      rows.push(
                        [L('Bénéficiaire', 'Beneficiary', 'المستفيد'), KRIL_BANK_DETAILS.holder],
                        [L('Banque', 'Bank', 'البنك'), KRIL_BANK_DETAILS.bank],
                        ['RIB', KRIL_BANK_DETAILS.rib],
                        [L('Montant', 'Amount', 'المبلغ'), formatMad(split.dueNowMad)],
                        [L('Motif / référence', 'Reference', 'المرجع'), ref]
                      );
                    } else if (bk.paymentMethod === 'cash_agency') {
                      rows.push(
                        [L('Code de paiement', 'Payment code', 'كود الأداء'), buildAgencyPaymentCode(ref)],
                        [L('Montant à déposer', 'Amount to deposit', 'المبلغ'), formatMad(split.dueNowMad)],
                        [L('Où', 'Where', 'فين'), 'Wafacash · Cash Plus']
                      );
                    } else if (bk.paymentMethod === 'cash_on_handoff' || bk.paymentMethod === 'cash') {
                      rows.push(
                        [L('Frais de service réglés', 'Service fee paid', 'واجبات الخدمة المخلصة'), formatMad(fee || split.dueNowMad)],
                        [L('Cash à remettre au propriétaire', 'Cash to hand to the owner', 'كاش لصاحب السلعة'), formatMad(split.dueAtHandoffMad)]
                      );
                    } else {
                      rows.push(
                        [L('Montant payé', 'Amount paid', 'المبلغ المخلص'), formatMad(split.dueNowMad)],
                        [L('Caution (pré-autorisation)', 'Deposit (hold)', 'الضمانة (محجوزة)'), formatMad(bk.totalCautionMad)]
                      );
                    }
                    return (
                      <div className="p-3.5 rounded-[14px] border border-[#14907f]/35 dark:border-[#dbff00]/35 bg-[#14907f]/6 dark:bg-[#dbff00]/8 text-xs space-y-1.5">
                        <div className="font-bold text-[#14907f] dark:text-[#dbff00]">
                          {L('Instructions de paiement', 'Payment instructions', 'تعليمات الأداء')}
                        </div>
                        {rows.map(([k, v]) => (
                          <div key={k} className="flex justify-between gap-2">
                            <span className="text-[#102c40]/65 dark:text-[#f7fafc]/65">{k}</span>
                            <span className="font-mono font-bold text-[#102c40] dark:text-[#f7fafc] text-end break-all">{v}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  {onOpenContract && (
                    <button
                      type="button"
                      onClick={() => onOpenContract(lastConfirmedBooking)}
                      className="w-full kril-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-bold text-[#102c40] dark:text-[#dbff00] bg-[#102c40]/6 dark:bg-white/8 border border-[#102c40]/15 dark:border-[#dbff00]/35 hover:bg-[#102c40]/12 dark:hover:bg-white/14 rounded-[14px] cursor-pointer"
                    >
                      <FileText className="w-4 h-4" aria-hidden="true" />
                      <span>{t.cart.printContractBtn}</span>
                    </button>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClearConfirmation();
                        onClose();
                        if (canOpenAdmin) {
                          onOpenAdmin();
                        } else {
                          onOpenAccount();
                        }
                      }}
                      className="kril-btn-primary px-4 py-2.5 min-h-[44px] text-xs cursor-pointer"
                    >
                      {canOpenAdmin
                        ? t.cart.viewInManagerBtn
                        : t.cart.viewMyBookingsBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearConfirmation();
                        onClose();
                      }}
                      className="kril-btn px-4 py-2.5 min-h-[44px] text-xs font-bold text-[#102c40] dark:text-[#f7fafc] bg-[#f7fafc] dark:bg-[#071520] border border-[#102c40]/15 dark:border-white/15 hover:bg-[#102c40]/8 dark:hover:bg-white/10 cursor-pointer"
                    >
                      {t.cart.continueBtn}
                    </button>
                  </div>
                </div>
              ) : resolvedItems.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <h3 className="font-display text-lg font-bold text-[#102c40] dark:text-[#f7fafc]">
                    {t.cart.emptyTitle}
                  </h3>
                  <p className="text-sm text-[#102c40]/70 dark:text-[#f7fafc]/70 max-w-sm mx-auto">
                    {t.cart.emptyBody}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="kril-btn-primary mt-2 inline-flex items-center px-5 py-2.5 min-h-[44px] text-sm cursor-pointer"
                  >
                    {t.cart.browseBtn}
                  </button>
                </div>
              ) : (
                <>
                  {/* Selected Items List */}
                  <div className="space-y-3">
                    <h3 className="kril-mono-label font-bold text-[#102c40]/80 dark:text-[#f7fafc]/80">
                      {t.cart.selectedItems} ({resolvedItems.length})
                    </h3>
                    <ul className="divide-y divide-[#102c40]/10 dark:divide-white/10 border border-[#102c40]/12 dark:border-white/12 rounded-[20px] bg-white dark:bg-[#0c2030]">
                      {resolvedItems.map(({ item, quantity }) => {
                        const itemTitle = getEquipmentTitle(item);
                        return (
                          <li
                            key={item.id}
                            className="p-4 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="text-sm font-bold text-[#102c40] dark:text-[#f7fafc] leading-snug">
                                {itemTitle}
                              </div>
                              <div className="text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65 font-mono tabular-nums">
                                {formatMad(item.dailyPriceMad)}{' '}
                                {t.catalog.perDay} · {t.catalog.caution}{' '}
                                {formatMad(item.cautionMad)}
                              </div>
                              <div className="flex items-center gap-3 pt-1">
                                <div className="inline-flex items-center border border-[#102c40]/15 dark:border-white/15 rounded-[10px] bg-[#f7fafc] dark:bg-[#071520]">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateCartQuantity(
                                        item.id,
                                        quantity - 1
                                      )
                                    }
                                    aria-label={t.cart.decreaseQty}
                                    className="w-8 h-8 text-xs font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/8 dark:hover:bg-white/10 rounded-s-[10px] cursor-pointer"
                                  >
                                    −
                                  </button>
                                  <span className="w-8 text-center font-mono text-xs font-bold tabular-nums text-[#102c40] dark:text-[#f7fafc]">
                                    {quantity}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={quantity >= item.availableUnits}
                                    onClick={() =>
                                      onUpdateCartQuantity(
                                        item.id,
                                        quantity + 1
                                      )
                                    }
                                    aria-label={t.cart.increaseQty}
                                    className={`w-8 h-8 text-xs font-bold rounded-e-[10px] ${
                                      quantity >= item.availableUnits
                                        ? 'text-[#102c40]/30 dark:text-[#f7fafc]/30 cursor-not-allowed'
                                        : 'text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/8 dark:hover:bg-white/10 cursor-pointer'
                                    }`}
                                  >
                                    +
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onRemoveFromCart(item.id)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:text-rose-800 dark:hover:text-rose-200 cursor-pointer"
                                >
                                  <Trash2
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>{t.cart.remove}</span>
                                </button>
                              </div>
                            </div>

                            <div className="text-end shrink-0">
                              <div className="font-mono text-sm font-bold text-[#14907f] dark:text-[#dbff00] tabular-nums">
                                {formatMad(
                                  item.dailyPriceMad * quantity * safeDays
                                )}
                              </div>
                              <div className="text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60">
                                {t.cart.daysUnit(safeDays)}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  {/* Rental Days & Cost Summary */}
                  <div className="bg-white dark:bg-[#0c2030] border border-[#102c40]/12 dark:border-white/12 rounded-[20px] p-4 space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <label
                        htmlFor="cart-rental-days"
                        className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc]"
                      >
                        {t.cart.rentalDays}
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onRentalDaysChange(Math.max(1, rentalDays - 1))
                          }
                          aria-label={t.cart.decreaseQty}
                          className="w-9 h-9 border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] rounded-[12px] text-sm font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/8 dark:hover:bg-white/10 cursor-pointer"
                        >
                          −
                        </button>
                        <input
                          id="cart-rental-days"
                          type="number"
                          min={1}
                          max={MAX_RENTAL_DAYS}
                          value={rentalDays}
                          onChange={(e) => {
                            const parsed = parseInt(e.target.value, 10);
                            onRentalDaysChange(
                              Number.isNaN(parsed) ? 1 : parsed
                            );
                          }}
                          className="w-16 h-9 text-center font-mono text-sm font-bold tabular-nums bg-white dark:bg-[#071520] border border-[#102c40]/20 dark:border-white/20 rounded-[12px] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:border-[#102c40] dark:focus:border-[#dbff00]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onRentalDaysChange(
                              Math.min(MAX_RENTAL_DAYS, rentalDays + 1)
                            )
                          }
                          aria-label={t.cart.increaseQty}
                          className="w-9 h-9 border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] rounded-[12px] text-sm font-bold text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/8 dark:hover:bg-white/10 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    {errors.rentalDays && (
                      <p className="text-xs text-rose-700 dark:text-rose-300">
                        {errors.rentalDays}
                      </p>
                    )}

                    <div className="pt-3 border-t border-[#102c40]/10 dark:border-white/10 space-y-2 text-sm">
                      {computedEndDate && (
                        <div className="flex justify-between gap-2 text-xs text-[#102c40]/75 dark:text-[#f7fafc]/75">
                          <span>{t.cart.endDateLabel}</span>
                          <span className="font-mono font-bold tabular-nums">
                            {computedEndDate}
                          </span>
                        </div>
                      )}
                      {cartPricing.discountPercent > 0 && (
                        <>
                          <div className="flex justify-between gap-2 text-xs text-[#102c40]/65 dark:text-[#f7fafc]/65">
                            <span>{t.cart.rawSubtotalLabel}</span>
                            <span className="font-mono line-through tabular-nums">
                              {formatMad(cartPricing.rawSubtotalMad)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2 text-xs font-bold text-[#14907f] dark:text-[#dbff00]">
                            <span>{t.cart.discountLabel(cartPricing.discountPercent)}</span>
                            <span className="font-mono tabular-nums">
                              -{formatMad(cartPricing.discountMad)}
                            </span>
                          </div>
                        </>
                      )}
                      <div className="flex justify-between gap-2 text-[#102c40]/80 dark:text-[#f7fafc]/80">
                        <span>
                          {t.cart.subtotalLabel} ({t.cart.daysUnit(safeDays)})
                        </span>
                        <span className="font-mono font-bold text-[#102c40] dark:text-[#f7fafc] tabular-nums">
                          {formatMad(subtotalMad)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 text-[#102c40]/80 dark:text-[#f7fafc]/80">
                        <div>
                          <div>{t.cart.cautionLabel}</div>
                          <div className="text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60">
                            {t.cart.cautionHint}
                          </div>
                        </div>
                        <span className="font-mono font-bold text-[#102c40] dark:text-[#f7fafc] tabular-nums shrink-0">
                          {formatMad(totalCautionMad)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 text-[#102c40]/80 dark:text-[#f7fafc]/80">
                        <span>{L('Frais de service KriL', 'KriL service fee', 'واجبات خدمة KriL')} ({SERVICE_FEE_PERCENT} %)</span>
                        <span className="font-mono font-bold text-[#102c40] dark:text-[#f7fafc] tabular-nums shrink-0">
                          {formatMad(serviceFeeMad)}
                        </span>
                      </div>
                      <div className="mt-2 p-3.5 rounded-[14px] bg-[#102c40] dark:bg-[#071520] border border-[#102c40] dark:border-[#dbff00]/35 text-[#f7fafc] flex justify-between items-center gap-2 font-bold">
                        <span className="text-xs sm:text-sm">
                          {t.cart.totalLabel}
                        </span>
                        <span className="font-mono text-base tabular-nums text-[#dbff00]">
                          {formatMad(grandTotalMad + serviceFeeMad)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Booking Form */}
                  <form
                    onSubmit={handleValidateAndSubmit}
                    noValidate
                    className="bg-white dark:bg-[#0c2030] border border-[#102c40]/12 dark:border-white/12 rounded-[20px] p-4 space-y-4"
                  >
                    <h3 className="font-display text-base font-bold text-[#102c40] dark:text-[#f7fafc]">
                      {t.cart.formTitle}
                    </h3>

                    {errors.cart && (
                      <p className="text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 rounded-[14px] px-3 py-2">
                        {errors.cart}
                      </p>
                    )}

                    {overlappingTitles.length > 0 && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 rounded-[14px] px-3.5 py-2.5"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          {t.cart.errors.dateOverlap(overlappingTitles.join(', '))}
                        </span>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="booking-fullname"
                        className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                      >
                        {t.cart.fullName}
                      </label>
                      <input
                        id="booking-fullname"
                        type="text"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (errors.fullName)
                            setErrors((er) => ({ ...er, fullName: undefined }));
                        }}
                        placeholder={t.cart.fullNamePlaceholder}
                        className={`w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:bg-white dark:focus:bg-[#091b2a] focus:ring-2 ${
                          errors.fullName
                            ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-300'
                            : 'border-[#102c40]/15 dark:border-white/15 focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-[#dbff00]'
                        }`}
                      />
                      {errors.fullName && (
                        <p className="text-xs text-rose-700 dark:text-rose-300 mt-1">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="booking-phone"
                        className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                      >
                        {t.cart.phone}
                      </label>
                      <input
                        id="booking-phone"
                        type="tel"
                        dir="ltr"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone)
                            setErrors((er) => ({ ...er, phone: undefined }));
                        }}
                        placeholder={t.cart.phonePlaceholder}
                        className={`w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-[14px] border bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:bg-white dark:focus:bg-[#091b2a] focus:ring-2 ${
                          errors.phone
                            ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-300'
                            : 'border-[#102c40]/15 dark:border-white/15 focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-[#dbff00]'
                        }`}
                      />
                      <p className="text-[11px] text-[#102c40]/60 dark:text-[#f7fafc]/60 mt-1">
                        {t.cart.phoneHint}
                      </p>
                      {errors.phone && (
                        <p className="text-xs text-rose-700 dark:text-rose-300 mt-1">
                          {errors.phone}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="booking-city"
                          className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                        >
                          {t.cart.city}
                        </label>
                        <select
                          id="booking-city"
                          value={city}
                          onChange={(e) =>
                            setCity(e.target.value as MoroccanCity)
                          }
                          className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-[14px] border border-[#102c40]/15 dark:border-white/15 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:bg-white dark:focus:bg-[#091b2a] focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-2 focus:ring-[#dbff00]"
                        >
                          {cities.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="booking-date"
                          className="block text-xs font-bold text-[#102c40] dark:text-[#f7fafc] mb-1.5"
                        >
                          {t.cart.startDate}
                        </label>
                        <input
                          id="booking-date"
                          type="date"
                          min={getTodayDateString()}
                          value={startDate}
                          onChange={(e) => {
                            setStartDate(e.target.value);
                            if (errors.startDate) {
                              setErrors((er) => ({
                                ...er,
                                startDate: undefined,
                              }));
                            }
                          }}
                          className={`w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono rounded-[14px] border bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] focus:outline-none focus:bg-white dark:focus:bg-[#091b2a] focus:ring-2 ${
                            errors.startDate
                              ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-300'
                              : 'border-[#102c40]/15 dark:border-white/15 focus:border-[#102c40] dark:focus:border-[#dbff00] focus:ring-[#dbff00]'
                          }`}
                        />
                        {errors.startDate && (
                          <p className="text-xs text-rose-700 dark:text-rose-300 mt-1">
                            {errors.startDate}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* KYC gate */}
                    {!isIdentityVerified && (
                      <div className="p-3.5 rounded-[14px] border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/50 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                        <div className="font-bold">
                          {L('Vérification d’identité requise', 'Identity verification required', 'التحقق من الهوية مطلوب')}
                        </div>
                        <p>
                          {L(
                            'Pour protéger les propriétaires, scannez votre CIN, permis ou carte étudiante avant de réserver. La validation est faite par notre équipe.',
                            'To protect owners, upload your ID card, driving licence or student card before booking. Our team reviews it.',
                            'باش نحميو أصحاب السلعة، صوّر CIN ولا رخصة السياقة ولا بطاقة الطالب قبل الحجز. الفريق ديالنا كيراجعها.'
                          )}
                        </p>
                        <button
                          type="button"
                          onClick={onOpenAccount}
                          className="px-3 py-1.5 rounded-[10px] bg-[#102c40] text-[#f7fafc] font-bold cursor-pointer"
                        >
                          {L('Vérifier mon identité', 'Verify my identity', 'تحقق من هويتي')}
                        </button>
                      </div>
                    )}

                    {/* Payment method selector */}
                    <div className="space-y-2 pt-1">
                      <div className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc] flex items-center gap-1.5">
                        <CreditCard
                          className="w-3.5 h-3.5 text-[#14907f] dark:text-[#dbff00]"
                          aria-hidden="true"
                        />
                        <span>{t.cart.paymentMethodLabel}</span>
                      </div>

                      <div className="space-y-2">
                        {PAYMENT_PROVIDERS.map((provider) => {
                          const selected = paymentMethod === provider.id;
                          return (
                            <label
                              key={provider.id}
                              className={`block p-3 rounded-[14px] border cursor-pointer transition-colors ${
                                selected
                                  ? 'border-[#14907f] dark:border-[#dbff00] bg-[#dbff00]/15 dark:bg-[#dbff00]/10'
                                  : 'border-[#102c40]/12 dark:border-white/12 bg-[#f7fafc] dark:bg-[#071520]'
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                <input
                                  type="radio"
                                  name="kril-payment-method"
                                  checked={selected}
                                  onChange={() => {
                                    setPaymentMethod(provider.id);
                                    if (errors.demoCard) {
                                      setErrors((er) => ({ ...er, demoCard: undefined }));
                                    }
                                  }}
                                  className="mt-1 accent-[#14907f] dark:accent-[#dbff00]"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc]">
                                    {getPaymentProviderLabel(provider, language)}
                                  </div>
                                  <div className="text-[11px] text-[#102c40]/70 dark:text-[#f7fafc]/70 mt-0.5">
                                    {getPaymentProviderDescription(provider, language)}
                                  </div>
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>

                      {/* Split: due now vs at handover */}
                      <div className="p-3 rounded-[14px] bg-[#102c40]/5 dark:bg-white/6 border border-[#102c40]/10 dark:border-white/10 text-xs space-y-1.5">
                        <div className="flex justify-between gap-2 text-[#102c40]/75 dark:text-[#f7fafc]/75">
                          <span>
                            {L('Frais de service KriL', 'KriL service fee', 'واجبات خدمة KriL')} ({SERVICE_FEE_PERCENT} %)
                          </span>
                          <span className="font-mono tabular-nums">{formatMad(serviceFeeMad)}</span>
                        </div>
                        <div className="flex justify-between gap-2 font-bold text-[#102c40] dark:text-[#f7fafc]">
                          <span>{L('À payer maintenant', 'Pay now', 'تخلص دابا')}</span>
                          <span className="font-mono tabular-nums text-[#14907f] dark:text-[#dbff00]">
                            {formatMad(paymentSplit.dueNowMad)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 text-[#102c40]/80 dark:text-[#f7fafc]/80">
                          <span>
                            {paymentSplit.cautionMode === 'card_hold'
                              ? L('Caution (pré-autorisation, libérée au retour)', 'Deposit (card hold, released on return)', 'الضمانة (محجوزة وكتتحرر فالرجوع)')
                              : L('À remettre au propriétaire en espèces', 'Cash to the owner at handover', 'كاش لصاحب السلعة عند الاستلام')}
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatMad(
                              paymentSplit.cautionMode === 'card_hold'
                                ? totalCautionMad
                                : paymentSplit.dueAtHandoffMad
                            )}
                          </span>
                        </div>
                      </div>

                      {getPaymentProvider(paymentMethod).requiresCardDetails && (
                        <div className="p-3.5 rounded-[14px] border border-[#102c40]/12 dark:border-white/14 bg-white dark:bg-[#0c2030] space-y-3">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#102c40] dark:text-[#f7fafc]">
                            <span className="inline-flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5 text-[#14907f] dark:text-[#dbff00]" aria-hidden="true" />
                              {L('Paiement sécurisé par carte', 'Secure card payment', 'أداء مؤمّن بالبطاقة')}
                            </span>
                            <span className="uppercase tracking-wide text-[10px] text-[#102c40]/60 dark:text-[#f7fafc]/60">
                              {(() => {
                                const br = detectCardBrand(demoCardNumber);
                                return br === 'unknown' ? 'VISA · MASTERCARD' : br.toUpperCase();
                              })()}
                            </span>
                          </div>
                          <div>
                            <label htmlFor="card-holder" className="block text-[11px] font-bold text-[#102c40] dark:text-[#f7fafc] mb-1">
                              {L('Titulaire de la carte', 'Cardholder name', 'إسم صاحب البطاقة')}
                            </label>
                            <input
                              id="card-holder"
                              type="text"
                              autoComplete="cc-name"
                              value={cardHolder}
                              onChange={(e) => setCardHolder(e.target.value)}
                              className="w-full px-3 py-2 min-h-[38px] text-xs uppercase rounded-[10px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                            />
                          </div>
                          <div>
                            <label htmlFor="demo-card-number" className="block text-[11px] font-bold text-[#102c40] dark:text-[#f7fafc] mb-1">
                              {L('Numéro de carte', 'Card number', 'رقم البطاقة')}
                            </label>
                            <input
                              id="demo-card-number"
                              type="text"
                              dir="ltr"
                              inputMode="numeric"
                              autoComplete="cc-number"
                              maxLength={23}
                              value={demoCardNumber}
                              onChange={(e) => {
                                setDemoCardNumber(formatCardNumber(e.target.value));
                                if (errors.demoCard) setErrors((er) => ({ ...er, demoCard: undefined }));
                              }}
                              placeholder="0000 0000 0000 0000"
                              className="w-full px-3 py-2 min-h-[38px] text-xs font-mono rounded-[10px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label htmlFor="demo-card-expiry" className="block text-[11px] font-bold text-[#102c40] dark:text-[#f7fafc] mb-1">
                                {L('Expiration', 'Expiry', 'تاريخ الانتهاء')}
                              </label>
                              <input
                                id="demo-card-expiry"
                                type="text"
                                dir="ltr"
                                inputMode="numeric"
                                autoComplete="cc-exp"
                                maxLength={5}
                                placeholder="MM/AA"
                                value={demoCardExpiry}
                                onChange={(e) => setDemoCardExpiry(formatCardExpiry(e.target.value))}
                                className="w-full px-3 py-2 min-h-[38px] text-xs font-mono rounded-[10px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                              />
                            </div>
                            <div>
                              <label htmlFor="demo-card-cvc" className="block text-[11px] font-bold text-[#102c40] dark:text-[#f7fafc] mb-1">
                                CVC
                              </label>
                              <input
                                id="demo-card-cvc"
                                type="password"
                                dir="ltr"
                                inputMode="numeric"
                                autoComplete="cc-csc"
                                maxLength={4}
                                value={demoCardCvc}
                                onChange={(e) => setDemoCardCvc(e.target.value.replace(/\D/g, ''))}
                                className="w-full px-3 py-2 min-h-[38px] text-xs font-mono rounded-[10px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]"
                              />
                            </div>
                          </div>
                          {errors.demoCard && (
                            <p className="text-xs text-rose-700 dark:text-rose-300">{errors.demoCard}</p>
                          )}
                          <p className="text-[10px] text-[#102c40]/55 dark:text-[#f7fafc]/55">
                            {L(
                              'Vos données de carte ne sont ni envoyées ni conservées ; seuls les 4 derniers chiffres sont enregistrés.',
                              'Your card data is neither sent nor stored; only the last 4 digits are recorded.',
                              'معلومات البطاقة ما كتتصيفطش وما كتتخزنش؛ كنحتافظو غير بآخر 4 أرقام.'
                            )}
                            {PAYMENT_SIMULATION_NOTICE &&
                              ' ' +
                                L(
                                  'Mode test : aucun débit réel.',
                                  'Test mode: no real charge.',
                                  'وضع تجريبي: ما كاين حتى اقتطاع حقيقي.'
                                )}
                          </p>
                        </div>
                      )}

                      {paymentMethod === 'bank_transfer' && (
                        <div className="p-3 rounded-[14px] border border-[#102c40]/12 dark:border-white/14 text-[11px] text-[#102c40]/80 dark:text-[#f7fafc]/80">
                          {L(
                            'Les coordonnées bancaires et votre référence s’affichent après la réservation.',
                            'Bank details and your reference are shown after booking.',
                            'المعلومات البنكية والمرجع كيبانو من بعد الحجز.'
                          )}
                        </div>
                      )}
                      {paymentMethod === 'cash_agency' && (
                        <div className="p-3 rounded-[14px] border border-[#102c40]/12 dark:border-white/14 text-[11px] text-[#102c40]/80 dark:text-[#f7fafc]/80">
                          {L(
                            'Votre code de paiement Wafacash / Cash Plus s’affiche après la réservation.',
                            'Your Wafacash / Cash Plus payment code is shown after booking.',
                            'كود الأداء ديال Wafacash / Cash Plus كيبان من بعد الحجز.'
                          )}
                        </div>
                      )}
                    </div>

                    {bookingError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 rounded-[14px] px-3.5 py-2.5"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{bookingError}</span>
                      </div>
                    )}

                    <motion.button
                      type="submit"
                      disabled={bookingSubmitting}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      className="kril-btn-primary w-full py-3 px-5 min-h-[46px] text-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {bookingSubmitting ? t.auth.submitting : t.cart.submitBtn}
                    </motion.button>
                  </form>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
