import type { PaymentMethod, PaymentStatus } from '../types';

export interface PaymentAuthorizationResult {
  method: PaymentMethod;
  status: PaymentStatus;
  transactionRef: string;
  paymentProvider: string;
  paymentLast4?: string;
  providerNoticeFr: string;
  providerNoticeDarija: string;
}

export interface PaymentProvider {
  id: PaymentMethod;
  isGatewayPlaceholder: boolean;
  requiresCardDetails?: boolean;
  labelFr: string;
  labelDarija: string;
  labelEn: string;
  descriptionFr: string;
  descriptionDarija: string;
  descriptionEn: string;
  authorize(params: {
    amountMad: number;
    cautionMad: number;
    bookingRef: string;
    cardLast4?: string;
  }): Promise<PaymentAuthorizationResult>;
  markPaid(transactionRef: string): Promise<PaymentStatus>;
  refund(transactionRef: string): Promise<PaymentStatus>;
}

class CashOnHandoffProvider implements PaymentProvider {
  id: PaymentMethod = 'cash_on_handoff';
  isGatewayPlaceholder = false;
  requiresCardDetails = true;
  labelFr = 'Cash à la remise (frais de service par carte)';
  labelDarija = 'كاش عند الاستلام + واجبات الخدمة بالبطاقة';
  labelEn = 'Cash at handover (service fee by card)';
  descriptionFr =
    'Vous payez maintenant les frais de service KriL par carte. La location et la caution sont remises en espèces au propriétaire lors de l’inspection.';
  descriptionDarija =
    'كتخلص دابا واجبات الخدمة ديال KriL بالبطاقة. الكراء والضمانة كاش لصاحب السلعة عند المعاينة.';
  descriptionEn =
    'You pay the KriL service fee now by card. Rental and deposit go to the owner in cash at inspection.';

  async authorize(params: {
    amountMad: number;
    cautionMad: number;
    bookingRef: string;
    cardLast4?: string;
  }): Promise<PaymentAuthorizationResult> {
    const last4 = (params.cardLast4 ?? '').replace(/\D/g, '').slice(-4);
    return {
      method: this.id,
      status: 'pending',
      transactionRef: `CASH-${params.bookingRef}`,
      paymentProvider: 'cash_on_handoff',
      ...(last4 ? { paymentLast4: last4 } : {}),
      providerNoticeFr: 'Frais de service réglés par carte. Location et caution en espèces à la remise.',
      providerNoticeDarija: 'واجبات الخدمة تخلصو بالبطاقة. الكراء والضمانة كاش عند الاستلام.',
    };
  }

  async markPaid(): Promise<PaymentStatus> {
    return 'paid';
  }

  async refund(): Promise<PaymentStatus> {
    return 'refunded';
  }
}

class DemoCardGatewayProvider implements PaymentProvider {
  id: PaymentMethod = 'demo_card';
  isGatewayPlaceholder = true;
  requiresCardDetails = true;
  labelFr = 'Carte bancaire (Passerelle de démonstration — projet académique)';
  labelEn = 'Card (legacy)';
  descriptionEn = 'Legacy card payment.';
  labelDarija = 'بطاقة بنكية (بوابة أداء تجريبية — مشروع أكاديمي)';
  descriptionFr =
    'Simulation de paiement sécurisé par carte (aucun débit réel — mode démonstration académique).';
  descriptionDarija =
    'محاكاة للأداء بالبطاقة البنكية (بلا اقتطاع حقيقي — وضع تجريبي للمشروع الأكاديمي).';

  async authorize(params: {
    amountMad: number;
    cautionMad: number;
    bookingRef: string;
    cardLast4?: string;
  }): Promise<PaymentAuthorizationResult> {
    const cleanLast4 = (params.cardLast4 ?? '4242').replace(/\D/g, '').slice(-4) || '4242';
    return {
      method: this.id,
      status: 'paid_demo',
      transactionRef: `DEMO-CARD-${params.bookingRef}`,
      paymentProvider: 'demo_card',
      paymentLast4: cleanLast4,
      providerNoticeFr: `Paiement simulé validé sur carte •••• ${cleanLast4} (Passerelle de démonstration — projet académique).`,
      providerNoticeDarija: `تم تأكيد الأداء التجريبي بالبطاقة •••• ${cleanLast4} (بوابة تجريبية — مشروع أكاديمي).`,
    };
  }

  async markPaid(): Promise<PaymentStatus> {
    return 'paid_demo';
  }

  async refund(): Promise<PaymentStatus> {
    return 'refunded_demo';
  }
}

class CmiPlaceholderProvider implements PaymentProvider {
  id: PaymentMethod = 'cmi';
  isGatewayPlaceholder = true;
  requiresCardDetails = true;
  labelFr = 'CMI Maroc (Passerelle de démonstration — projet académique)';
  labelEn = 'Card (legacy)';
  descriptionEn = 'Legacy card payment.';
  labelDarija = 'CMI المغرب (بوابة تجريبية — مشروع أكاديمي)';
  descriptionFr =
    'Pré-autorisation par carte CMI (mode démonstration académique — aucun débit bancaire réel).';
  descriptionDarija =
    'حجز مبدئي بالبطاقة البنكية CMI (وضع تجريبي أكاديمي — بلا اقتطاع بنكي حقيقي).';

  async authorize(params: {
    amountMad: number;
    cautionMad: number;
    bookingRef: string;
    cardLast4?: string;
  }): Promise<PaymentAuthorizationResult> {
    const cleanLast4 = (params.cardLast4 ?? '4242').replace(/\D/g, '').slice(-4) || '4242';
    return {
      method: this.id,
      status: 'authorized',
      transactionRef: `CMI-SIM-${params.bookingRef}`,
      paymentProvider: 'cmi',
      paymentLast4: cleanLast4,
      providerNoticeFr:
        `Pré-autorisation enregistrée via l’adaptateur CMI •••• ${cleanLast4} (mode démonstration sans débit réel).`,
      providerNoticeDarija:
        `تم تسجيل الطلب عبر واجهة CMI التجريبية •••• ${cleanLast4} (بلا اقتطاع بنكي دابا).`,
    };
  }

  async markPaid(): Promise<PaymentStatus> {
    return 'paid';
  }

  async refund(): Promise<PaymentStatus> {
    return 'refunded';
  }
}

class PayzonePlaceholderProvider implements PaymentProvider {
  id: PaymentMethod = 'payzone';
  isGatewayPlaceholder = true;
  requiresCardDetails = true;
  labelFr = 'Payzone Maroc (Passerelle de démonstration — projet académique)';
  labelEn = 'Card (legacy)';
  descriptionEn = 'Legacy card payment.';
  labelDarija = 'Payzone المغرب (بوابة تجريبية — مشروع أكاديمي)';
  descriptionFr =
    'Passerelle Payzone (mode démonstration académique — aucun débit sans clés marchand).';
  descriptionDarija =
    'بوابة Payzone (وضع تجريبي أكاديمي — بلا اقتطاع إلكتروني حتى يتفعل حساب التاجر).';

  async authorize(params: {
    amountMad: number;
    cautionMad: number;
    bookingRef: string;
    cardLast4?: string;
  }): Promise<PaymentAuthorizationResult> {
    const cleanLast4 = (params.cardLast4 ?? '4242').replace(/\D/g, '').slice(-4) || '4242';
    return {
      method: this.id,
      status: 'authorized',
      transactionRef: `PZ-SIM-${params.bookingRef}`,
      paymentProvider: 'payzone',
      paymentLast4: cleanLast4,
      providerNoticeFr:
        `Session Payzone préparée localement •••• ${cleanLast4} (mode démonstration sans débit réel).`,
      providerNoticeDarija:
        `تم تحضير عملية Payzone تجريبياً •••• ${cleanLast4} (بلا اقتطاع حقيقي دابا).`,
    };
  }

  async markPaid(): Promise<PaymentStatus> {
    return 'paid';
  }

  async refund(): Promise<PaymentStatus> {
    return 'refunded';
  }
}


class CardProvider implements PaymentProvider {
  id: PaymentMethod = 'card';
  isGatewayPlaceholder = true;
  requiresCardDetails = true;
  labelFr = 'Carte bancaire (Visa, Mastercard, CMI)';
  labelDarija = 'بطاقة بنكية (Visa, Mastercard, CMI)';
  labelEn = 'Bank card (Visa, Mastercard, CMI)';
  descriptionFr =
    'Paiement immédiat et sécurisé : location + frais de service. La caution est une pré-autorisation libérée au retour.';
  descriptionDarija =
    'أداء فوري ومؤمّن: الكراء + واجبات الخدمة. الضمانة كتبقى محجوزة وكتتحرر مللي ترجع السلعة.';
  descriptionEn =
    'Instant secure payment of rental + service fee. The deposit is a card hold released on return.';

  async authorize(params: {
    amountMad: number;
    cautionMad: number;
    bookingRef: string;
    cardLast4?: string;
  }): Promise<PaymentAuthorizationResult> {
    const last4 = (params.cardLast4 ?? '').replace(/\D/g, '').slice(-4) || '0000';
    await simulateGatewayLatency();
    return {
      method: this.id,
      status: 'paid',
      transactionRef: `CARD-${params.bookingRef}`,
      paymentProvider: 'card',
      paymentLast4: last4,
      providerNoticeFr: `Paiement accepté sur la carte •••• ${last4}.`,
      providerNoticeDarija: `الأداء تقبل بالبطاقة •••• ${last4}.`,
    };
  }

  async markPaid(): Promise<PaymentStatus> {
    return 'paid';
  }

  async refund(): Promise<PaymentStatus> {
    return 'refunded';
  }
}

class BankTransferProvider implements PaymentProvider {
  id: PaymentMethod = 'bank_transfer';
  isGatewayPlaceholder = false;
  requiresCardDetails = false;
  labelFr = 'Virement bancaire';
  labelDarija = 'تحويل بنكي';
  labelEn = 'Bank transfer';
  descriptionFr =
    'Virement du montant (location + frais de service) avec votre référence. Réservation confirmée à réception.';
  descriptionDarija =
    'تحويل المبلغ (الكراء + واجبات الخدمة) مع المرجع ديالك. الحجز كيتأكد مللي كيوصل التحويل.';
  descriptionEn =
    'Transfer rental + service fee quoting your reference. Booking is confirmed on receipt.';

  async authorize(params: { bookingRef: string }): Promise<PaymentAuthorizationResult> {
    return {
      method: this.id,
      status: 'pending',
      transactionRef: `VIR-${params.bookingRef}`,
      paymentProvider: 'bank_transfer',
      providerNoticeFr: 'En attente du virement bancaire.',
      providerNoticeDarija: 'كنتسناو التحويل البنكي.',
    };
  }

  async markPaid(): Promise<PaymentStatus> {
    return 'paid';
  }

  async refund(): Promise<PaymentStatus> {
    return 'refunded';
  }
}

class CashAgencyProvider implements PaymentProvider {
  id: PaymentMethod = 'cash_agency';
  isGatewayPlaceholder = false;
  requiresCardDetails = false;
  labelFr = 'Cash en agence (Wafacash, Cash Plus)';
  labelDarija = 'كاش فالوكالة (Wafacash, Cash Plus)';
  labelEn = 'Cash at an agency (Wafacash, Cash Plus)';
  descriptionFr =
    'Sans carte : déposez le montant en espèces dans une agence avec votre code de paiement.';
  descriptionDarija =
    'بلا بطاقة: كتخلص كاش فأي وكالة بالكود ديال الأداء.';
  descriptionEn =
    'No card needed: pay cash at any agency using your payment code.';

  async authorize(params: { bookingRef: string }): Promise<PaymentAuthorizationResult> {
    return {
      method: this.id,
      status: 'pending',
      transactionRef: `AGENCE-${params.bookingRef}`,
      paymentProvider: 'cash_agency',
      providerNoticeFr: 'En attente du dépôt en agence.',
      providerNoticeDarija: 'كنتسناو الأداء فالوكالة.',
    };
  }

  async markPaid(): Promise<PaymentStatus> {
    return 'paid';
  }

  async refund(): Promise<PaymentStatus> {
    return 'refunded';
  }
}

function simulateGatewayLatency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 900));
}

/**
 * No card data is ever sent or stored: only the last 4 digits are kept on the booking.
 * Set to false once a real gateway (CMI / Payzone) replaces the simulated card provider.
 */
export const PAYMENT_SIMULATION_NOTICE = true;

/** Placeholder bank details — replace with the real KriL account before going live. */
export const KRIL_BANK_DETAILS = {
  holder: 'KriL',
  bank: 'Banque partenaire',
  rib: '000 000 0000000000000000 00',
};

/** Short numeric code to present at a Wafacash / Cash Plus agency, derived from the booking reference. */
export function buildAgencyPaymentCode(bookingRef: string): string {
  let h = 7;
  for (const ch of bookingRef) h = (h * 31 + ch.charCodeAt(0)) % 100000000;
  return String(h).padStart(8, '0');
}

export function luhnValid(digits: string): boolean {
  const d = digits.replace(/\D/g, '');
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = d.charCodeAt(i) - 48;
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function detectCardBrand(digits: string): 'visa' | 'mastercard' | 'amex' | 'unknown' {
  const d = digits.replace(/\D/g, '');
  if (/^4/.test(d)) return 'visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'mastercard';
  if (/^3[47]/.test(d)) return 'amex';
  return 'unknown';
}

export function formatCardNumber(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 19);
  return d.replace(/(.{4})/g, '$1 ').trim();
}

export function formatCardExpiry(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

export function isCardExpiryValid(expiry: string, now: Date = new Date()): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(expiry.trim());
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

export function isCardCvcValid(cvc: string, brand: string): boolean {
  return new RegExp(brand === 'amex' ? '^\\d{4}$' : '^\\d{3}$').test(cvc.trim());
}

export const PAYMENT_PROVIDERS: PaymentProvider[] = [
  new CardProvider(),
  new BankTransferProvider(),
  new CashAgencyProvider(),
  new CashOnHandoffProvider(),
];

const LEGACY_PROVIDERS: PaymentProvider[] = [
  new DemoCardGatewayProvider(),
  new CmiPlaceholderProvider(),
  new PayzonePlaceholderProvider(),
];

export function getPaymentProvider(method?: PaymentMethod): PaymentProvider {
  if (method === 'cash') return PAYMENT_PROVIDERS[3];
  return (
    PAYMENT_PROVIDERS.find((p) => p.id === method) ??
    LEGACY_PROVIDERS.find((p) => p.id === method) ??
    PAYMENT_PROVIDERS[3]
  );
}

export function getPaymentProviderLabel(
  provider: PaymentProvider,
  language: 'fr' | 'en' | 'darija'
): string {
  return language === 'darija' ? provider.labelDarija : language === 'en' ? provider.labelEn : provider.labelFr;
}

export function getPaymentProviderDescription(
  provider: PaymentProvider,
  language: 'fr' | 'en' | 'darija'
): string {
  return language === 'darija'
    ? provider.descriptionDarija
    : language === 'en'
      ? provider.descriptionEn
      : provider.descriptionFr;
}
