import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { COPY, formatMad } from '../i18n/translations';
import {
  addDaysToIsoDate,
  computeEndDate,
  diffDaysBetween,
  getBookedUnitsOnDate,
  getEquipmentCalendarCapacity,
  getTodayDateString,
  isDateRangeAvailable,
  MAX_RENTAL_DAYS,
  toIsoDateString,
} from '../lib/availability';
import { calculateBookingPricing, clampRentalDays } from '../lib/pricing';
import type { Booking, EquipmentItem, Language } from '../types';

interface AvailabilityCalendarProps {
  item: EquipmentItem;
  bookings: Booking[];
  language: Language;
  startDate: string;
  rentalDays: number;
  requestedQuantity: number;
  onSelectRange: (startDate: string, rentalDays: number) => void;
}

export function AvailabilityCalendar({
  item,
  bookings,
  language,
  startDate,
  rentalDays,
  requestedQuantity,
  onSelectRange,
}: AvailabilityCalendarProps) {
  const t = COPY[language];
  const today = getTodayDateString();
  const safeStartDate = startDate && startDate >= today ? startDate : today;
  const safeDays = clampRentalDays(rentalDays || 1);
  const endDate = computeEndDate(safeStartDate, safeDays);
  const inclusiveLastDay = addDaysToIsoDate(safeStartDate, safeDays - 1);

  const initialYear = Number(safeStartDate.slice(0, 4)) || new Date().getFullYear();
  const initialMonth = (Number(safeStartDate.slice(5, 7)) || new Date().getMonth() + 1) - 1;

  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(initialMonth);
  const [pickingEnd, setPickingEnd] = useState(false);
  const [rangeError, setRangeError] = useState<string | null>(null);

  const capacity = useMemo(
    () => getEquipmentCalendarCapacity(item, bookings),
    [item, bookings]
  );

  const rangeAvailable = useMemo(
    () =>
      isDateRangeAvailable(
        item,
        Math.max(1, requestedQuantity),
        safeStartDate,
        safeDays,
        bookings
      ),
    [item, requestedQuantity, safeStartDate, safeDays, bookings]
  );

  const monthCells = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const leadingBlanks = (firstOfMonth.getUTCDay() + 6) % 7;

    const cells: (string | null)[] = [];
    for (let i = 0; i < leadingBlanks; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(toIsoDateString(viewYear, viewMonth + 1, day));
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (dateStr: string) => {
    setRangeError(null);
    if (!pickingEnd || dateStr < safeStartDate) {
      if (!isDateRangeAvailable(item, Math.max(1, requestedQuantity), dateStr, 1, bookings)) {
        setRangeError(t.calendar.unavailableRangeError);
        return;
      }
      onSelectRange(dateStr, 1);
      setPickingEnd(true);
      return;
    }

    const spanDays = Math.max(
      1,
      Math.min(MAX_RENTAL_DAYS, diffDaysBetween(safeStartDate, dateStr) + 1)
    );
    if (!isDateRangeAvailable(item, Math.max(1, requestedQuantity), safeStartDate, spanDays, bookings)) {
      setRangeError(t.calendar.unavailableRangeError);
      return;
    }
    onSelectRange(safeStartDate, spanDays);
    setPickingEnd(false);
  };

  const pricing = calculateBookingPricing(
    [
      {
        dailyPriceMad: item.dailyPriceMad,
        cautionMad: item.cautionMad,
        quantity: Math.max(1, requestedQuantity),
      },
    ],
    safeDays
  );

  return (
    <div className="p-4 rounded-[18px] bg-[#f7fafc] dark:bg-[#071520]/85 border border-[#102c40]/12 dark:border-white/12 space-y-3">
      {/* Calendar Header */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#102c40] dark:text-[#f7fafc] flex items-center gap-1.5">
          <CalendarDays
            className="w-3.5 h-3.5 text-[#14907f] dark:text-[#dbff00]"
            aria-hidden="true"
          />
          {t.calendar.title}
        </span>

        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label={t.calendar.previousMonth}
            className="w-7 h-7 rounded-[8px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#0c2030] inline-flex items-center justify-center text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
          <span className="min-w-[7.5rem] text-center font-display text-xs font-bold text-[#102c40] dark:text-[#f7fafc]">
            {t.calendar.months[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label={t.calendar.nextMonth}
            className="w-7 h-7 rounded-[8px] border border-[#102c40]/15 dark:border-white/15 bg-white dark:bg-[#0c2030] inline-flex items-center justify-center text-[#102c40] dark:text-[#f7fafc] hover:bg-[#102c40]/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* Hint + Selected summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="text-[#102c40]/70 dark:text-[#f7fafc]/70">
          {pickingEnd ? t.calendar.selectEndHint : t.calendar.selectStartHint}
        </span>
        <span className="font-mono font-bold px-2 py-0.5 rounded-[6px] bg-[#102c40]/8 dark:bg-white/10 text-[#14907f] dark:text-[#dbff00] tabular-nums">
          {t.calendar.selectedRangeSummary(safeStartDate, endDate, safeDays)}
        </span>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {t.calendar.weekdaysShort.map((wd) => (
          <div
            key={wd}
            className="text-[10px] font-mono font-bold text-[#102c40]/55 dark:text-[#f7fafc]/55 py-1"
          >
            {wd}
          </div>
        ))}

        {/* Month Grid Days */}
        {monthCells.map((dateStr, idx) => {
          if (!dateStr) {
            return <div key={`blank-${idx}`} aria-hidden="true" className="h-8" />;
          }

          const isPast = dateStr < today;
          const bookedUnits = getBookedUnitsOnDate(item.id, dateStr, bookings);
          const isBookedOut =
            capacity <= 0 || bookedUnits + Math.max(1, requestedQuantity) > capacity;
          const disabled = isPast || isBookedOut;

          const isSelectedStart = dateStr === safeStartDate;
          const isInRange =
            dateStr >= safeStartDate && dateStr <= inclusiveLastDay;
          const dayNum = Number(dateStr.slice(8, 10));

          return (
            <button
              key={dateStr}
              type="button"
              disabled={disabled}
              onClick={() => handleDayClick(dateStr)}
              aria-label={dateStr}
              aria-pressed={isInRange}
              className={`h-8 rounded-[8px] text-xs font-mono tabular-nums transition-colors relative ${
                disabled
                  ? isBookedOut && !isPast
                    ? 'bg-rose-500/15 text-rose-700/65 dark:text-rose-300/55 line-through cursor-not-allowed'
                    : 'text-[#102c40]/25 dark:text-[#f7fafc]/20 cursor-not-allowed'
                  : isSelectedStart
                    ? 'bg-[#102c40] text-[#dbff00] dark:bg-[#dbff00] dark:text-[#071520] font-bold cursor-pointer'
                    : isInRange
                      ? 'bg-[#dbff00]/55 dark:bg-[#dbff00]/25 text-[#102c40] dark:text-[#f7fafc] font-bold cursor-pointer'
                      : 'bg-white/80 dark:bg-[#0c2030] text-[#102c40] dark:text-[#f7fafc] hover:border hover:border-[#14907f] dark:hover:border-[#dbff00] cursor-pointer'
              }`}
            >
              {dayNum}
            </button>
          );
        })}
      </div>

      {/* Legend + Live Pricing Breakdown */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-[#102c40]/70 dark:text-[#f7fafc]/70">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-rose-500/35 border border-rose-500/40" />
            {t.calendar.bookedLabel}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#102c40]/70 dark:text-[#f7fafc]/70">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#dbff00]" />
            {t.modal.estimatorDays(safeDays)}
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono font-bold tabular-nums">
          {pricing.discountPercent > 0 && (
            <span className="px-1.5 py-0.5 rounded-[5px] bg-[#dbff00] text-[#102c40] text-[10px]">
              -{pricing.discountPercent}%
            </span>
          )}
          <span className="text-[#14907f] dark:text-[#dbff00]">
            {formatMad(pricing.netSubtotalMad)} + {formatMad(pricing.totalCautionMad)} ={' '}
            {formatMad(pricing.grandTotalMad)}
          </span>
        </div>
      </div>

      {/* Duration Discount Tier Hints */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#102c40]/65 dark:text-[#f7fafc]/65 border-t border-[#102c40]/8 dark:border-white/8 pt-2">
        <span>{t.calendar.discountHint7}</span>
        <span>{t.calendar.discountHint30}</span>
      </div>

      {(rangeError || !rangeAvailable) && (
        <p
          role="alert"
          className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 rounded-[10px] px-3 py-2"
        >
          {rangeError || t.calendar.unavailableRangeError}
        </p>
      )}
    </div>
  );
}
