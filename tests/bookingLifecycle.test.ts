import { describe, expect, it } from 'vitest';
import {
  appendStatusHistory,
  canEditReviewWithin24h,
  canOpenBookingDispute,
  canRenterCancelBooking,
  computeEquipmentRatingAggregate,
  getBookingOtherParticipantUid,
  isTerminalBookingStatus,
  isWhatsAppUnlockedForStatus,
  resolveRefundPaymentStatus,
  REVIEW_EDIT_WINDOW_MS,
} from '../src/lib/bookingLifecycle';
import { getPaymentProvider } from '../src/lib/payment';

describe('bookingLifecycle domain helpers', () => {
  it('identifies terminal statuses including Terminée, Refusée, and Annulée', () => {
    expect(isTerminalBookingStatus('Terminée')).toBe(true);
    expect(isTerminalBookingStatus('Refusée')).toBe(true);
    expect(isTerminalBookingStatus('Annulée')).toBe(true);
    expect(isTerminalBookingStatus('En attente')).toBe(false);
    expect(isTerminalBookingStatus('Confirmée')).toBe(false);
    expect(isTerminalBookingStatus('En cours (remise faite)')).toBe(false);
    expect(isTerminalBookingStatus('À vérifier')).toBe(false);
  });

  it('allows renter cancellation only for En attente and Confirmée', () => {
    expect(canRenterCancelBooking('En attente')).toBe(true);
    expect(canRenterCancelBooking('Confirmée')).toBe(true);
    expect(canRenterCancelBooking('En cours (remise faite)')).toBe(false);
    expect(canRenterCancelBooking('Terminée')).toBe(false);
    expect(canRenterCancelBooking('Annulée')).toBe(false);
  });

  it('allows opening disputes and unlocking WhatsApp for active/completed bookings', () => {
    expect(canOpenBookingDispute('En attente')).toBe(false);
    expect(canOpenBookingDispute('Refusée')).toBe(false);
    expect(canOpenBookingDispute('Annulée')).toBe(false);
    expect(canOpenBookingDispute('Confirmée')).toBe(true);
    expect(canOpenBookingDispute('En cours (remise faite)')).toBe(true);
    expect(canOpenBookingDispute('À vérifier')).toBe(true);
    expect(canOpenBookingDispute('Terminée')).toBe(true);

    expect(isWhatsAppUnlockedForStatus('En attente')).toBe(false);
    expect(isWhatsAppUnlockedForStatus('Confirmée')).toBe(true);
    expect(isWhatsAppUnlockedForStatus('En cours (remise faite)')).toBe(true);
  });

  it('enforces 24h edit window on reviews', () => {
    const baseMs = Date.parse('2026-12-10T10:00:00.000Z');
    const review = { createdAt: '2026-12-10T10:00:00.000Z' };

    expect(canEditReviewWithin24h(review, baseMs + 1000)).toBe(true);
    expect(canEditReviewWithin24h(review, baseMs + REVIEW_EDIT_WINDOW_MS)).toBe(
      true
    );
    expect(
      canEditReviewWithin24h(review, baseMs + REVIEW_EDIT_WINDOW_MS + 1)
    ).toBe(false);
    expect(canEditReviewWithin24h({ createdAt: 'not-a-date' }, baseMs)).toBe(
      false
    );
  });

  it('appends statusHistory entries immutably with trimmed note', () => {
    const initial = [
      {
        status: 'En attente' as const,
        at: '2026-12-10T09:00:00.000Z',
        byUid: 'u1',
      },
    ];
    const next = appendStatusHistory(initial, 'Annulée', {
      byUid: 'u1',
      note: '  Changement de dates  ',
      at: '2026-12-10T10:00:00.000Z',
    });

    expect(initial).toHaveLength(1);
    expect(next).toHaveLength(2);
    expect(next[1]).toEqual({
      status: 'Annulée',
      at: '2026-12-10T10:00:00.000Z',
      byUid: 'u1',
      note: 'Changement de dates',
    });
  });

  it('maps refundable payment statuses properly (including paid_demo -> refunded_demo)', () => {
    expect(resolveRefundPaymentStatus('paid_demo')).toBe('refunded_demo');
    expect(resolveRefundPaymentStatus('paid')).toBe('refunded');
    expect(resolveRefundPaymentStatus('authorized')).toBe('refunded');
    expect(resolveRefundPaymentStatus('pending')).toBeUndefined();
    expect(resolveRefundPaymentStatus(undefined)).toBeUndefined();
  });

  it('computes equipment rating aggregates accurately', () => {
    const agg = computeEquipmentRatingAggregate('eq-1', [
      { equipmentId: 'eq-1', itemRating: 5 },
      { equipmentId: 'eq-1', itemRating: 4 },
      { equipmentId: 'eq-2', itemRating: 1 },
    ]);
    expect(agg).toEqual({ averageRating: 4.5, reviewCount: 2 });
    expect(computeEquipmentRatingAggregate('eq-missing', [])).toEqual({
      averageRating: 0,
      reviewCount: 0,
    });
  });

  it('resolves the other participant UID for booking chat and disputes', () => {
    const booking = {
      customerUid: 'renter-1',
      ownerIds: ['owner-1'],
    };
    expect(getBookingOtherParticipantUid(booking, 'renter-1')).toBe('owner-1');
    expect(getBookingOtherParticipantUid(booking, 'owner-1')).toBe('renter-1');
  });

  it('authorizes card payments with paid status and last 4 digits', async () => {
    const provider = getPaymentProvider('card');
    expect(provider.isGatewayPlaceholder).toBe(true);
    expect(provider.requiresCardDetails).toBe(true);

    const res = await provider.authorize({
      amountMad: 450,
      cautionMad: 1500,
      bookingRef: 'KRL-2612-ABCD',
      cardLast4: '4242 4242 4242 9876',
    });

    expect(res.method).toBe('card');
    expect(res.status).toBe('paid');
    expect(res.paymentProvider).toBe('card');
    expect(res.paymentLast4).toBe('9876');
  });
});
