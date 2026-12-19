import { describe, expect, it } from 'vitest';
import { buildDemoSeedPlan } from '../src/data/demoSeed';
import { buildWeeklyReport, detectAnomalies, detectLowStock } from '../src/lib/automations';

const NOW = new Date('2026-12-17T10:00:00Z');
const plan = buildDemoSeedPlan({ now: NOW });

describe('automations', () => {
  it('detects low stock under the threshold', () => {
    const eq = [{ ...plan.equipment[0], availableUnits: 1 }, { ...plan.equipment[1], availableUnits: 4 }];
    expect(detectLowStock(eq, 1).map((x) => x.equipmentId)).toEqual([eq[0].id]);
  });

  it('flags high amounts and stale pending requests', () => {
    const base = plan.bookings.find((b) => b.status === 'En attente')!;
    const high = { ...base, id: 'x1', rentalSubtotalMad: 6000, totalCautionMad: 500 };
    const stale = { ...base, id: 'x2', createdAt: '2026-12-10T10:00:00Z' };
    const res = detectAnomalies([high, stale], NOW);
    expect(res.find((a) => a.bookingId === 'x1')?.reasons).toContain('high_amount');
    expect(res.find((a) => a.bookingId === 'x2')?.reasons).toContain('stale_pending');
  });

  it('builds a weekly report with the expected sections', () => {
    const report = buildWeeklyReport(plan.bookings, plan.equipment, NOW);
    expect(report).toContain('Rapport hebdomadaire KriL');
    expect(report).toContain('Top 3 matériels');
  });
});
