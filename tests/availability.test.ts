import { describe, expect, it } from 'vitest';
import {
  computeEndDate,
  dateRangesOverlap,
  findConflictingBookings,
  getBookedUnitsOnDate,
  getEquipmentCalendarCapacity,
  getMonthAvailabilityMap,
  isDateRangeAvailable,
} from '../src/lib/availability';
import type { Booking } from '../src/types';

function makeBooking(overrides: Partial<Booking>): Booking {
  return {
    id: 'KRL-2612-ABCD',
    createdAt: '2026-12-01T10:00:00Z',
    fullName: 'Salma Test',
    phone: '+212600000000',
    city: 'Casablanca',
    startDate: '2027-02-10',
    endDate: '2027-02-13',
    rentalDays: 3,
    items: [
      {
        equipmentId: 'eq-cam-1',
        title: 'Sony FX3',
        quantity: 1,
        dailyPriceMad: 450,
        cautionMad: 2000,
      },
    ],
    rentalSubtotalMad: 1350,
    totalCautionMad: 2000,
    status: 'Confirmée',
    ...overrides,
  };
}

describe('availability and calendar domain logic', () => {
  it('treats booking ranges as half-open [startDate, endDate)', () => {
    expect(computeEndDate('2027-02-10', 3)).toBe('2027-02-13');
    // Touching boundary: [10,13) and [13,15) do NOT overlap
    expect(
      dateRangesOverlap('2027-02-10', '2027-02-13', '2027-02-13', '2027-02-15')
    ).toBe(false);
    // Overlapping by 1 day: [10,13) and [12,15) DO overlap
    expect(
      dateRangesOverlap('2027-02-10', '2027-02-13', '2027-02-12', '2027-02-15')
    ).toBe(true);
  });

  it('blocks overlapping dates for Confirmée and En cours bookings but ignores Refusée/Annulée', () => {
    const item = { id: 'eq-cam-1', availableUnits: 0 }; // 1 total unit currently confirmed
    const bookings: Booking[] = [
      makeBooking({ id: 'b-1', status: 'Confirmée' }),
      makeBooking({
        id: 'b-2',
        startDate: '2027-02-20',
        endDate: '2027-02-23',
        status: 'Annulée',
      }),
    ];

    expect(getEquipmentCalendarCapacity(item, bookings)).toBe(1);
    expect(getBookedUnitsOnDate('eq-cam-1', '2027-02-11', bookings)).toBe(1);
    expect(getBookedUnitsOnDate('eq-cam-1', '2027-02-13', bookings)).toBe(0);

    expect(isDateRangeAvailable(item, 1, '2027-02-11', 2, bookings)).toBe(false);
    expect(isDateRangeAvailable(item, 1, '2027-02-13', 3, bookings)).toBe(true);
    expect(isDateRangeAvailable(item, 1, '2027-02-20', 2, bookings)).toBe(true);
    expect(
      findConflictingBookings('eq-cam-1', '2027-02-11', 2, bookings).map((b) => b.id)
    ).toEqual(['b-1']);
  });

  it('marks paused items unavailable across the entire month map', () => {
    const map = getMonthAvailabilityMap(
      { id: 'eq-cam-1', availableUnits: 2, isPaused: true },
      2027,
      2,
      []
    );
    expect(map['2027-02-01']?.available).toBe(false);
    expect(map['2027-02-28']?.available).toBe(false);
  });
});
