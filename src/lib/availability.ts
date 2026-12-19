import type { Booking, EquipmentItem } from '../types';
import {
  addDaysToIsoDate,
  dateRangesOverlap,
  diffDaysBetween,
  getTodayDateString,
  parseIsoDateParts,
  toIsoDateString,
} from './dates';

export {
  addDaysToIsoDate,
  dateRangesOverlap,
  diffDaysBetween,
  getTodayDateString,
  parseIsoDateParts,
  toIsoDateString,
};

export const MAX_RENTAL_DAYS = 90;

export const ACTIVE_RESERVATION_STATUSES = new Set<string>([
  'Confirmée',
  'En cours (remise faite)',
  'Remise',
  'À vérifier',
]);

export function computeEndDate(startDate: string, rentalDays: number): string {
  const safeDays = Math.max(
    1,
    Math.min(MAX_RENTAL_DAYS, Math.round(rentalDays || 1))
  );
  return addDaysToIsoDate(startDate, safeDays);
}

export function getEquipmentCalendarCapacity(
  item: Pick<EquipmentItem, 'id' | 'availableUnits'>,
  bookings: Booking[]
): number {
  const activeReservedUnits = bookings.reduce((sum, booking) => {
    if (!ACTIVE_RESERVATION_STATUSES.has(booking.status)) return sum;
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
    if (!ACTIVE_RESERVATION_STATUSES.has(booking.status)) continue;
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
  const safeDays = Math.max(
    1,
    Math.min(MAX_RENTAL_DAYS, Math.round(rentalDays || 1))
  );
  let maxBooked = 0;
  for (let d = 0; d < safeDays; d++) {
    const dayStr = addDaysToIsoDate(startDate, d);
    const count = getBookedUnitsOnDate(equipmentId, dayStr, bookings);
    if (count > maxBooked) maxBooked = count;
  }
  return maxBooked;
}

export function findConflictingBookings(
  equipmentId: string,
  startDate: string,
  rentalDays: number,
  bookings: Booking[]
): Booking[] {
  const endDate = computeEndDate(startDate, rentalDays);
  return bookings.filter((booking) => {
    if (!ACTIVE_RESERVATION_STATUSES.has(booking.status)) return false;
    const hasItem = booking.items.some((l) => l.equipmentId === equipmentId);
    if (!hasItem) return false;
    const bEnd = booking.endDate || computeEndDate(booking.startDate, booking.rentalDays);
    return dateRangesOverlap(startDate, endDate, booking.startDate, bEnd);
  });
}

export function isDateRangeAvailable(
  item: Pick<EquipmentItem, 'id' | 'availableUnits' | 'isPaused'>,
  requestedQuantity: number,
  startDate: string,
  rentalDays: number,
  bookings: Booking[]
): boolean {
  if (item.isPaused) return false;
  if (!startDate || !parseIsoDateParts(startDate)) return false;
  if (rentalDays < 1 || requestedQuantity < 1) return false;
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

export interface DayAvailabilityCell {
  date: string;
  bookedUnits: number;
  remainingUnits: number;
  available: boolean;
}

export function getMonthAvailabilityMap(
  item: Pick<EquipmentItem, 'id' | 'availableUnits' | 'isPaused'>,
  year: number,
  month1Indexed: number,
  bookings: Booking[]
): Record<string, DayAvailabilityCell> {
  const daysInMonth = new Date(Date.UTC(year, month1Indexed, 0)).getUTCDate();
  const capacity = getEquipmentCalendarCapacity(item, bookings);
  const result: Record<string, DayAvailabilityCell> = {};

  for (let day = 1; day <= daysInMonth; day++) {
    const date = toIsoDateString(year, month1Indexed, day);
    const bookedUnits = getBookedUnitsOnDate(item.id, date, bookings);
    const remainingUnits = Math.max(0, capacity - bookedUnits);
    result[date] = {
      date,
      bookedUnits,
      remainingUnits,
      available: !item.isPaused && remainingUnits > 0,
    };
  }
  return result;
}
