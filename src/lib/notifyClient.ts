import { buildApiUrl } from './env';
import { auth } from './firebase';
import type { Language } from '../types';

export type ClientNotifyEmailKind =
  | 'booking_created'
  | 'booking_status'
  | 'dispute_opened'
  | 'dispute_resolved'
  | 'verification_decision'
  | 'contact_message';

export interface ClientNotifyEmailInput {
  kind: ClientNotifyEmailKind;
  language: Language;
  toEmail?: string;
  recipientName?: string;
  actorName?: string;
  bookingId?: string;
  referenceCode?: string;
  statusLabel?: string;
  itemTitle?: string;
  startDate?: string;
  rentalDays?: number;
  totalMad?: number;
  cautionMad?: number;
  decision?: 'verified' | 'rejected';
  note?: string;
  subject?: string;
  message?: string;
  senderEmail?: string;
}

export async function dispatchTransactionalEmail(
  input: ClientNotifyEmailInput
): Promise<boolean> {
  try {
    let idToken: string | undefined;
    if (input.kind !== 'contact_message' && auth?.currentUser) {
      idToken = await auth.currentUser.getIdToken();
    }

    const res = await fetch(buildApiUrl('/api/notify/email'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
      },
      body: JSON.stringify(input),
    });

    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}
