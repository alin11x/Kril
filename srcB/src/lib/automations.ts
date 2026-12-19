import type { Booking, EquipmentItem } from '../types';
import { computeKpis } from './kpi';

/**
 * Pure functions behind the "Automatisations" panel (Admin > Indicateurs).
 * They run client-side on already-loaded data, so they work on the free plan
 * (no Cloud Functions). The same functions can be reused in an n8n / Make /
 * GitHub Actions job (see docs/AUTOMATISATIONS.md).
 */

export const HIGH_AMOUNT_MAD = 5000;
export const LOW_STOCK_THRESHOLD = 1;
export const PENDING_ALERT_HOURS = 24;

export interface LowStockAlert {
  equipmentId: string;
  title: string;
  city: string;
  availableUnits: number;
}

/** Automation 1 — stock alert: listings whose available units fall to the threshold. */
export function detectLowStock(
  equipment: EquipmentItem[],
  threshold: number = LOW_STOCK_THRESHOLD
): LowStockAlert[] {
  return equipment
    .filter((e) => !e.isPaused && e.availableUnits <= threshold)
    .map((e) => ({
      equipmentId: e.id,
      title: e.title,
      city: e.city,
      availableUnits: e.availableUnits,
    }))
    .sort((a, b) => a.availableUnits - b.availableUnits || a.title.localeCompare(b.title));
}

export type AnomalyReason = 'high_amount' | 'night_booking' | 'burst' | 'stale_pending';

export interface BookingAnomaly {
  bookingId: string;
  referenceCode?: string;
  reasons: AnomalyReason[];
  amountMad: number;
  fullName: string;
}

/**
 * Automation 3 — anomaly detection ("À vérifier" candidates):
 *  - high amount (rental + deposit above HIGH_AMOUNT_MAD)
 *  - request created at night (00:00–05:00 UTC) with a high amount
 *  - burst: same renter created 3+ bookings within 24 h
 *  - stale: still "En attente" after PENDING_ALERT_HOURS
 */
export function detectAnomalies(bookings: Booking[], now: Date = new Date()): BookingAnomaly[] {
  const byRenter = new Map<string, number[]>();
  for (const b of bookings) {
    const key = b.customerUid || b.userId || b.fullName;
    const list = byRenter.get(key) ?? [];
    list.push(new Date(b.createdAt).getTime());
    byRenter.set(key, list);
  }
  const out: BookingAnomaly[] = [];
  for (const b of bookings) {
    if (b.status === 'Annulée' || b.status === 'Refusée' || b.status === 'Terminée') continue;
    const reasons: AnomalyReason[] = [];
    const amount = (b.rentalSubtotalMad || 0) + (b.totalCautionMad || 0);
    const created = new Date(b.createdAt);
    if (amount >= HIGH_AMOUNT_MAD) reasons.push('high_amount');
    if (amount >= HIGH_AMOUNT_MAD / 2 && created.getUTCHours() < 5) reasons.push('night_booking');
    const key = b.customerUid || b.userId || b.fullName;
    const t = created.getTime();
    const near = (byRenter.get(key) ?? []).filter((x) => Math.abs(x - t) <= 24 * 3600 * 1000);
    if (near.length >= 3) reasons.push('burst');
    if (
      b.status === 'En attente' &&
      now.getTime() - t >= PENDING_ALERT_HOURS * 3600 * 1000
    ) {
      reasons.push('stale_pending');
    }
    if (reasons.length > 0) {
      out.push({
        bookingId: b.id,
        referenceCode: b.referenceCode,
        reasons,
        amountMad: amount,
        fullName: b.fullName,
      });
    }
  }
  return out.sort((a, b) => b.reasons.length - a.reasons.length || b.amountMad - a.amountMad);
}

/** Automation 5 — weekly report text (last 7 days), ready to email or paste. */
export function buildWeeklyReport(
  bookings: Booking[],
  equipment: EquipmentItem[],
  now: Date = new Date()
): string {
  const since = now.getTime() - 7 * 24 * 3600 * 1000;
  const week = bookings.filter((b) => new Date(b.createdAt).getTime() >= since);
  const k = computeKpis(week, equipment, now, 7);
  const counts = new Map<string, number>();
  for (const b of week) {
    for (const line of b.items) counts.set(line.title, (counts.get(line.title) ?? 0) + 1);
  }
  const top3 = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3);
  const day = (d: Date) => d.toISOString().slice(0, 10);
  return [
    `Rapport hebdomadaire KriL — ${day(new Date(since))} → ${day(now)}`,
    '',
    `Réservations créées : ${k.totalBookings}`,
    `Terminées : ${k.completedBookings} (${k.completionRatePct}%)`,
    `Annulées / refusées : ${k.cancelledOrRefused} (${k.cancellationRatePct}%)`,
    `Volume de location : ${k.gmvMad} MAD`,
    `Panier moyen : ${k.avgBasketMad} MAD`,
    '',
    'Top 3 matériels :',
    ...(top3.length ? top3.map(([t, n], i) => `${i + 1}. ${t} (${n})`) : ['Aucune réservation cette semaine.']),
    '',
    `Stock faible : ${detectLowStock(equipment).length} annonce(s)`,
    `Anomalies à vérifier : ${detectAnomalies(week, now).length}`,
  ].join('\n');
}
