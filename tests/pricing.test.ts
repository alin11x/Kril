import { describe, expect, it } from 'vitest';
import {
  calculateBookingPricing,
  calculateDurationDiscountPercent,
  formatMad,
  generateBookingReference,
} from '../src/lib/pricing';

describe('pricing domain logic', () => {
  it('applies tiered duration discounts (7+ days -10%, 30+ days -20%)', () => {
    expect(calculateDurationDiscountPercent(1)).toBe(0);
    expect(calculateDurationDiscountPercent(6)).toBe(0);
    expect(calculateDurationDiscountPercent(7)).toBe(10);
    expect(calculateDurationDiscountPercent(29)).toBe(10);
    expect(calculateDurationDiscountPercent(30)).toBe(20);
    expect(calculateDurationDiscountPercent(60)).toBe(20);
  });

  it('computes subtotal, discount, caution, and grand total accurately in MAD', () => {
    const breakdown = calculateBookingPricing(
      [
        {
          equipmentId: 'eq-1',
          title: 'Sony A7 IV',
          quantity: 1,
          dailyPriceMad: 300,
          cautionMad: 1500,
        },
        {
          equipmentId: 'eq-2',
          title: 'Trépied Manfrotto',
          quantity: 2,
          dailyPriceMad: 50,
          cautionMad: 200,
        },
      ],
      10
    );

    // (300*1 + 50*2) * 10 = 4000 MAD raw, 10% discount = 400 MAD => 3600 MAD rental
    // Caution = 1500*1 + 200*2 = 1900 MAD
    expect(breakdown.rawSubtotalMad).toBe(4000);
    expect(breakdown.discountPercent).toBe(10);
    expect(breakdown.discountMad).toBe(400);
    expect(breakdown.rentalSubtotalMad).toBe(3600);
    expect(breakdown.totalCautionMad).toBe(1900);
    expect(breakdown.grandTotalWithCautionMad).toBe(5500);
  });

  it('formats MAD amounts for French and Darija', () => {
    expect(formatMad(350, 'fr')).toContain('MAD');
    expect(formatMad(350, 'darija')).toContain('درهم');
  });

  it('generates valid KRL-YYMM-XXXX booking reference codes', () => {
    const ref = generateBookingReference(new Date('2026-12-14T10:00:00Z'));
    expect(ref).toMatch(/^KRL-2612-[A-Z0-9]{4}$/);
  });
});
