import type { Booking, EquipmentItem, Language } from '../types';

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDateParts(dateStr: string): {
  year: number;
  month: number;
  day: number;
} | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function toIsoDateString(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function addDaysToIsoDate(startDate: string, days: number): string {
  const parts = parseIsoDateParts(startDate);
  if (!parts) return startDate;
  const utc = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  return toIsoDateString(
    utc.getUTCFullYear(),
    utc.getUTCMonth() + 1,
    utc.getUTCDate()
  );
}

/**
 * Computes booking endDate = startDate + rentalDays (half-open interval [startDate, endDate)).
 */
export function computeEndDate(startDate: string, rentalDays: number): string {
  const safeDays = Math.max(1, Math.min(90, Math.round(rentalDays || 1)));
  return addDaysToIsoDate(startDate, safeDays);
}

export function diffDaysBetween(startDate: string, endDate: string): number {
  const p1 = parseIsoDateParts(startDate);
  const p2 = parseIsoDateParts(endDate);
  if (!p1 || !p2) return 1;
  const t1 = Date.UTC(p1.year, p1.month - 1, p1.day);
  const t2 = Date.UTC(p2.year, p2.month - 1, p2.day);
  return Math.round((t2 - t1) / 86_400_000);
}

/**
 * Checks if two half-open date ranges [startA, endA) and [startB, endB) overlap.
 */
export function dateRangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA < endB && startB < endA;
}

const ACTIVE_CALENDAR_STATUSES = new Set(['Confirmée', 'Remise']);

/**
 * Computes effective capacity pool for an item across calendar dates:
 * remaining availableUnits + currently held units in active Confirmée/Remise bookings
 * so dates outside active bookings remain selectable even when all units are reserved on specific dates.
 */
export function getEquipmentCalendarCapacity(
  item: Pick<EquipmentItem, 'id' | 'availableUnits'>,
  bookings: Booking[]
): number {
  const activeReservedUnits = bookings.reduce((sum, booking) => {
    if (!ACTIVE_CALENDAR_STATUSES.has(booking.status)) return sum;
    const line = booking.items.find((l) => l.equipmentId === item.id);
    return sum + (line?.quantity ?? 0);
  }, 0);
  return Math.max(0, item.availableUnits + activeReservedUnits);
}

export function getBookedUnitsOnDate(
  equipmentId: string,
  dateStr: string,
  bookings: Booking[]
): number {
  let total = 0;
  for (const booking of bookings) {
    if (!ACTIVE_CALENDAR_STATUSES.has(booking.status)) continue;
    const line = booking.items.find((l) => l.equipmentId === equipmentId);
    if (!line) continue;
    const start = booking.startDate;
    const end = booking.endDate || computeEndDate(start, booking.rentalDays);
    if (dateStr >= start && dateStr < end) {
      total += line.quantity;
    }
  }
  return total;
}

export function getMaxBookedUnitsInRange(
  equipmentId: string,
  startDate: string,
  rentalDays: number,
  bookings: Booking[]
): number {
  const endDate = computeEndDate(startDate, rentalDays);
  let maxBooked = 0;
  for (let d = 0; d < Math.max(1, rentalDays); d++) {
    const dayStr = addDaysToIsoDate(startDate, d);
    const count = getBookedUnitsOnDate(equipmentId, dayStr, bookings);
    if (count > maxBooked) maxBooked = count;
  }
  // Double-check half-open overlap for any edge booking
  let overlapSum = 0;
  for (const booking of bookings) {
    if (!ACTIVE_CALENDAR_STATUSES.has(booking.status)) continue;
    const line = booking.items.find((l) => l.equipmentId === equipmentId);
    if (!line) continue;
    const bEnd = booking.endDate || computeEndDate(booking.startDate, booking.rentalDays);
    if (dateRangesOverlap(startDate, endDate, booking.startDate, bEnd)) {
      overlapSum = Math.max(overlapSum, maxBooked);
    }
  }
  return Math.max(maxBooked, overlapSum);
}

export function isDateRangeAvailable(
  item: Pick<EquipmentItem, 'id' | 'availableUnits'>,
  requestedQuantity: number,
  startDate: string,
  rentalDays: number,
  bookings: Booking[]
): boolean {
  if (!startDate || rentalDays < 1 || requestedQuantity < 1) return false;
  const capacity = getEquipmentCalendarCapacity(item, bookings);
  if (capacity < requestedQuantity) return false;
  const maxBooked = getMaxBookedUnitsInRange(
    item.id,
    startDate,
    rentalDays,
    bookings
  );
  return maxBooked + requestedQuantity <= capacity;
}

/**
 * Formats Moroccan or international phone numbers cleanly into E.164 digits for wa.me links.
 * Never rendered raw in UI; strictly used to construct the wa.me target URL.
 */
export function normalizePhoneToWaDigits(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) {
    return cleaned.slice(1);
  }
  if (cleaned.startsWith('00')) {
    return cleaned.slice(2);
  }
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    return `212${cleaned.slice(1)}`;
  }
  return cleaned;
}

export function buildWhatsAppContactUrl(params: {
  phone: string;
  language: Language;
  itemTitle: string;
  startDate: string;
  endDate: string;
  bookingId?: string;
}): string | null {
  const digits = normalizePhoneToWaDigits(params.phone);
  if (!digits || digits.length < 9) return null;

  const msg =
    params.language === 'darija'
      ? `السلام عليكم، كنتواصل معاك بخصوص كراء "${params.itemTitle}" عبر KriL من ${params.startDate} حتى لـ ${params.endDate}${params.bookingId ? ` (الطلب ${params.bookingId})` : ''}.`
      : `Bonjour, je vous contacte sur KriL au sujet de la location « ${params.itemTitle} » du ${params.startDate} au ${params.endDate}${params.bookingId ? ` (Réf. ${params.bookingId})` : ''}.`;

  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}
