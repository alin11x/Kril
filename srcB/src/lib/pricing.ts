import type { BookingItemLine, Language } from '../types';

export interface PricingLineInput {
  equipmentId?: string;
  title?: string;
  quantity: number;
  dailyPriceMad: number;
  cautionMad: number;
}

/** KriL commission, charged to the renter on the rental subtotal (caution excluded). */
export const SERVICE_FEE_PERCENT = 10;
export const SERVICE_FEE_MIN_MAD = 10;

export function calculateServiceFee(rentalSubtotalMad: number): number {
  if (!Number.isFinite(rentalSubtotalMad) || rentalSubtotalMad <= 0) return 0;
  return Math.max(
    SERVICE_FEE_MIN_MAD,
    Math.round((rentalSubtotalMad * SERVICE_FEE_PERCENT) / 100)
  );
}

export interface PaymentSplit {
  /** Amount the renter pays now, online or via an agency/transfer. */
  dueNowMad: number;
  /** Amount the renter hands to the owner in cash at handover. */
  dueAtHandoffMad: number;
  /** Caution handled as a card hold or collected at handover. */
  cautionMode: 'card_hold' | 'at_handoff';
}

/**
 * card / bank_transfer / cash_agency: rental + service fee are paid now.
 * cash_on_handoff: only the service fee is paid now (card), rental + caution in cash to the owner.
 */
export function splitPayment(
  rentalSubtotalMad: number,
  cautionMad: number,
  method: string
): PaymentSplit {
  const fee = calculateServiceFee(rentalSubtotalMad);
  if (method === 'cash_on_handoff' || method === 'cash') {
    return {
      dueNowMad: fee,
      dueAtHandoffMad: rentalSubtotalMad + cautionMad,
      cautionMode: 'at_handoff',
    };
  }
  if (method === 'card' || method === 'demo_card' || method === 'cmi' || method === 'payzone') {
    return {
      dueNowMad: rentalSubtotalMad + fee,
      dueAtHandoffMad: 0,
      cautionMode: 'card_hold',
    };
  }
  return {
    dueNowMad: rentalSubtotalMad + fee,
    dueAtHandoffMad: cautionMad,
    cautionMode: 'at_handoff',
  };
}

export interface BookingPricingBreakdown {
  serviceFeeMad: number;
  rentalDays: number;
  rawSubtotalMad: number;
  discountPercent: number;
  discountMad: number;
  rentalSubtotalMad: number;
  netSubtotalMad: number;
  totalCautionMad: number;
  grandTotalWithCautionMad: number;
  grandTotalMad: number;
  lines: BookingItemLine[];
}

export function clampRentalDays(days: number): number {
  if (!Number.isFinite(days)) return 1;
  return Math.max(1, Math.min(90, Math.round(days)));
}

/**
 * Tiered duration discount:
 * - 7 to 29 days: -10%
 * - 30+ days: -20%
 */
export function calculateDurationDiscountPercent(rentalDays: number): number {
  const days = clampRentalDays(rentalDays);
  if (days >= 30) return 20;
  if (days >= 7) return 10;
  return 0;
}

export function calculateBookingPricing(
  items: PricingLineInput[],
  rentalDays: number
): BookingPricingBreakdown {
  const safeDays = clampRentalDays(rentalDays);
  const normalizedLines: BookingItemLine[] = items
    .filter((item) => item.quantity > 0)
    .map((item) => ({
      equipmentId: item.equipmentId ?? '',
      title: item.title ?? '',
      quantity: Math.max(1, Math.round(item.quantity)),
      dailyPriceMad: Math.max(0, Number(item.dailyPriceMad) || 0),
      cautionMad: Math.max(0, Number(item.cautionMad) || 0),
    }));

  const rawSubtotalMad = normalizedLines.reduce(
    (sum, line) => sum + Math.round(line.dailyPriceMad * line.quantity * safeDays),
    0
  );
  const discountPercent = calculateDurationDiscountPercent(safeDays);
  const discountMad = Math.round((rawSubtotalMad * discountPercent) / 100);
  const rentalSubtotalMad = Math.max(0, rawSubtotalMad - discountMad);
  const totalCautionMad = normalizedLines.reduce(
    (sum, line) => sum + Math.round(line.cautionMad * line.quantity),
    0
  );
  const grandTotalWithCautionMad = rentalSubtotalMad + totalCautionMad;

  return {
    serviceFeeMad: calculateServiceFee(rentalSubtotalMad),
    rentalDays: safeDays,
    rawSubtotalMad,
    discountPercent,
    discountMad,
    rentalSubtotalMad,
    netSubtotalMad: rentalSubtotalMad,
    totalCautionMad,
    grandTotalWithCautionMad,
    grandTotalMad: grandTotalWithCautionMad,
    lines: normalizedLines,
  };
}

export function formatMad(amount: number, language: Language = 'fr'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = safe.toLocaleString('fr-MA');
  return language === 'darija' ? `${formatted} درهم` : `${formatted} MAD`;
}

const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateBookingReference(date: Date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(Math.random() * REF_ALPHABET.length);
    suffix += REF_ALPHABET[idx];
  }
  return `KRL-${yy}${mm}-${suffix}`;
}
