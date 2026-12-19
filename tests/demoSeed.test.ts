import { describe, expect, it } from 'vitest';
import { buildDemoSeedPlan } from '../src/data/demoSeed';

const NOW = new Date('2026-12-17T10:00:00Z');

describe('demo seed plan', () => {
  const plan = buildDemoSeedPlan({ now: NOW });

  it('is deterministic', () => {
    expect(JSON.stringify(buildDemoSeedPlan({ now: NOW }))).toBe(JSON.stringify(plan));
  });

  it('produces the expected volumes', () => {
    expect(plan.equipment).toHaveLength(40);
    expect(plan.bookings).toHaveLength(90);
    expect(plan.reviews.length).toBeGreaterThanOrEqual(50);
    expect(plan.reports).toHaveLength(8);
    expect(plan.disputes).toHaveLength(7);
    expect(plan.chatMessages.length).toBeGreaterThanOrEqual(40);
  });

  it('marks everything as seed and uses unique ids', () => {
    const all = [...plan.equipment, ...plan.bookings, ...plan.reviews, ...plan.chatMessages, ...plan.reports, ...plan.disputes];
    expect(all.every((r) => (r as { seed?: boolean }).seed === true)).toBe(true);
    for (const list of [plan.equipment, plan.bookings, plan.reviews, plan.chatMessages]) {
      expect(new Set(list.map((r) => r.id)).size).toBe(list.length);
    }
  });

  it('only reviews completed bookings, one per booking', () => {
    const byId = new Map(plan.bookings.map((b) => [b.id, b]));
    for (const r of plan.reviews) {
      expect(byId.get(r.bookingId)?.status).toBe('Terminée');
      expect(r.id).toBe(`${r.bookingId}_${r.authorUid}`);
      expect(r.itemRating).toBeGreaterThanOrEqual(1);
      expect(r.itemRating).toBeLessThanOrEqual(5);
    }
  });

  it('keeps pricing and dates consistent', () => {
    for (const b of plan.bookings) {
      expect(b.rentalDays).toBeGreaterThanOrEqual(1);
      expect((b.endDate ?? '') > b.startDate).toBe(true);
      expect(b.rentalSubtotalMad).toBeGreaterThan(0);
    }
  });

  it('links the demo accounts to their real uids when provided', () => {
    const p = buildDemoSeedPlan({ now: NOW, demoRenterUid: 'R1', demoOwnerUid: 'O1' });
    expect(p.bookings[0].customerUid).toBe('R1');
    expect(p.equipment[0].ownerId).toBe('O1');
  });

  it('does not embed real-looking phone numbers', () => {
    expect(plan.bookings.every((b) => b.phone.startsWith('0500000'))).toBe(true);
  });
});
