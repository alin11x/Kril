import type {
  Booking,
  BookingStatus,
  PaymentStatus,
  Review,
  StatusHistoryEntry,
} from '../types';

export const REVIEW_EDIT_WINDOW_MS = 24 * 60 * 60 * 1000;

export function isTerminalBookingStatus(status: BookingStatus): boolean {
  return status === 'Terminée' || status === 'Refusée' || status === 'Annulée';
}

export function canRenterCancelBooking(status: BookingStatus): boolean {
  return status === 'En attente' || status === 'Confirmée';
}

export function canOpenBookingDispute(status: BookingStatus): boolean {
  return (
    status === 'Confirmée' ||
    status === 'En cours (remise faite)' ||
    status === 'Remise' ||
    status === 'À vérifier' ||
    status === 'Terminée'
  );
}

export function isWhatsAppUnlockedForStatus(status: BookingStatus): boolean {
  return (
    status === 'Confirmée' ||
    status === 'En cours (remise faite)' ||
    status === 'Remise' ||
    status === 'À vérifier' ||
    status === 'Terminée'
  );
}

export function canEditReviewWithin24h(
  review: Pick<Review, 'createdAt'>,
  nowMs: number = Date.now()
): boolean {
  const createdMs = Date.parse(review.createdAt);
  if (!Number.isFinite(createdMs)) return false;
  return nowMs - createdMs <= REVIEW_EDIT_WINDOW_MS && nowMs >= createdMs - 60_000;
}

export function appendStatusHistory(
  existingHistory: StatusHistoryEntry[] | undefined,
  nextStatus: BookingStatus,
  options?: { byUid?: string; note?: string; at?: string }
): StatusHistoryEntry[] {
  const base = Array.isArray(existingHistory) ? existingHistory : [];
  return [
    ...base,
    {
      status: nextStatus,
      at: options?.at ?? new Date().toISOString(),
      ...(options?.byUid ? { byUid: options.byUid } : {}),
      ...(options?.note?.trim() ? { note: options.note.trim().slice(0, 300) } : {}),
    },
  ];
}

export function resolveRefundPaymentStatus(
  current?: PaymentStatus
): PaymentStatus | undefined {
  if (current === 'paid_demo') return 'refunded_demo';
  if (current === 'paid' || current === 'authorized') return 'refunded';
  return undefined;
}

export function computeEquipmentRatingAggregate(
  equipmentId: string,
  reviews: Pick<Review, 'equipmentId' | 'itemRating'>[]
): { averageRating: number; reviewCount: number } {
  const matching = reviews.filter((r) => r.equipmentId === equipmentId);
  if (matching.length === 0) {
    return { averageRating: 0, reviewCount: 0 };
  }
  const sum = matching.reduce((acc, r) => acc + r.itemRating, 0);
  return {
    averageRating: Math.round((sum / matching.length) * 10) / 10,
    reviewCount: matching.length,
  };
}

export function getBookingOtherParticipantUid(
  booking: Pick<Booking, 'customerUid' | 'userId' | 'ownerIds'>,
  currentUid: string
): string | null {
  const renterUid = booking.customerUid || booking.userId;
  if (renterUid && renterUid !== currentUid) {
    return renterUid;
  }
  const otherOwner = (booking.ownerIds ?? []).find((id) => id && id !== currentUid);
  return otherOwner ?? null;
}
