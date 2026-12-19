import { describe, expect, it } from 'vitest';
import { calculateBookingPricing, calculateServiceFee, splitPayment } from '../src/lib/pricing';
import {
  buildAgencyPaymentCode,
  detectCardBrand,
  formatCardNumber,
  isCardExpiryValid,
  luhnValid,
} from '../src/lib/payment';

describe('service fee and payment split', () => {
  it('charges 10% with a 10 MAD minimum', () => {
    expect(calculateServiceFee(500)).toBe(50);
    expect(calculateServiceFee(40)).toBe(10);
    expect(calculateServiceFee(0)).toBe(0);
  });

  it('exposes the fee in the booking breakdown', () => {
    const p = calculateBookingPricing(
      [{ quantity: 1, dailyPriceMad: 100, cautionMad: 300 }],
      3
    );
    expect(p.serviceFeeMad).toBe(30);
  });

  it('splits what is due now vs at handover', () => {
    expect(splitPayment(300, 500, 'card')).toEqual({ dueNowMad: 330, dueAtHandoffMad: 0, cautionMode: 'card_hold' });
    expect(splitPayment(300, 500, 'bank_transfer')).toEqual({ dueNowMad: 330, dueAtHandoffMad: 500, cautionMode: 'at_handoff' });
    expect(splitPayment(300, 500, 'cash_on_handoff')).toEqual({ dueNowMad: 30, dueAtHandoffMad: 800, cautionMode: 'at_handoff' });
  });
});

describe('card helpers', () => {
  it('validates with Luhn and detects brand', () => {
    expect(luhnValid('4242 4242 4242 4242')).toBe(true);
    expect(luhnValid('4242 4242 4242 4241')).toBe(false);
    expect(detectCardBrand('5555555555554444')).toBe('mastercard');
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
  });

  it('rejects expired cards', () => {
    const now = new Date('2026-12-19');
    expect(isCardExpiryValid('12/26', now)).toBe(true);
    expect(isCardExpiryValid('11/26', now)).toBe(false);
    expect(isCardExpiryValid('13/30', now)).toBe(false);
  });

  it('builds a stable 8-digit agency code', () => {
    expect(buildAgencyPaymentCode('KRL-2612-ABCD')).toMatch(/^\d{8}$/);
    expect(buildAgencyPaymentCode('KRL-2612-ABCD')).toBe(buildAgencyPaymentCode('KRL-2612-ABCD'));
  });
});
