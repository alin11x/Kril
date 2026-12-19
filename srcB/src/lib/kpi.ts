import type { Booking, EquipmentItem } from '../types';

export interface KpiSummary {
  totalBookings: number;
  completedBookings: number;
  activeBookings: number;
  cancelledOrRefused: number;
  gmvMad: number;
  avgBasketMad: number;
  completionRatePct: number;
  cancellationRatePct: number;
  perDay: Array<{ date: string; count: number }>;
  topCities: Array<{ label: string; count: number }>;
  topCategories: Array<{ label: string; count: number }>;
}

const REVENUE_STATUSES = new Set(['Confirmée', 'En cours (remise faite)', 'À vérifier', 'Terminée']);
const ACTIVE_STATUSES = new Set(['En attente', 'Confirmée', 'En cours (remise faite)', 'À vérifier']);

function top(map: Map<string, number>, n: number) {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([label, count]) => ({ label, count }));
}

export function computeKpis(
  bookings: Booking[],
  equipment: EquipmentItem[],
  now: Date = new Date(),
  days = 14
): KpiSummary {
  const eqById = new Map(equipment.map((e) => [e.id, e]));
  const cities = new Map<string, number>();
  const cats = new Map<string, number>();
  let gmv = 0;
  let revenueCount = 0;
  let completed = 0;
  let active = 0;
  let lost = 0;

  const perDayMap = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    perDayMap.set(d.toISOString().slice(0, 10), 0);
  }

  for (const b of bookings) {
    if (REVENUE_STATUSES.has(b.status)) {
      gmv += b.rentalSubtotalMad || 0;
      revenueCount += 1;
    }
    if (b.status === 'Terminée') completed += 1;
    if (ACTIVE_STATUSES.has(b.status)) active += 1;
    if (b.status === 'Refusée' || b.status === 'Annulée') lost += 1;
    if (b.city) cities.set(b.city, (cities.get(b.city) ?? 0) + 1);
    for (const line of b.items) {
      const cat = eqById.get(line.equipmentId)?.category;
      if (cat) cats.set(cat, (cats.get(cat) ?? 0) + 1);
    }
    const day = (b.createdAt || '').slice(0, 10);
    if (perDayMap.has(day)) perDayMap.set(day, (perDayMap.get(day) ?? 0) + 1);
  }

  const total = bookings.length;
  const pct = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 1000) / 10);
  return {
    totalBookings: total,
    completedBookings: completed,
    activeBookings: active,
    cancelledOrRefused: lost,
    gmvMad: Math.round(gmv),
    avgBasketMad: revenueCount === 0 ? 0 : Math.round(gmv / revenueCount),
    completionRatePct: pct(completed),
    cancellationRatePct: pct(lost),
    perDay: [...perDayMap.entries()].map(([date, count]) => ({ date, count })),
    topCities: top(cities, 5),
    topCategories: top(cats, 5),
  };
}
