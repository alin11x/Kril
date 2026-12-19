import type { Language } from '../src/types';
import type { ResolvedApiEnv } from './env';

export type NotifyEmailKind =
  | 'booking_created'
  | 'booking_status'
  | 'dispute_opened'
  | 'dispute_resolved'
  | 'verification_decision'
  | 'contact_message';

export interface NotifyEmailPayload {
  kind: NotifyEmailKind;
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

export interface NotifyEmailResult {
  ok: boolean;
  sent: boolean;
  skipped?: boolean;
  reason?: string;
  id?: string;
  error?: string;
  status: number;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ALLOWED_KINDS = new Set<NotifyEmailKind>([
  'booking_created',
  'booking_status',
  'dispute_opened',
  'dispute_resolved',
  'verification_decision',
  'contact_message',
]);

function cleanString(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : undefined;
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateNotifyEmailPayload(raw: unknown):
  | { ok: true; value: NotifyEmailPayload }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'INVALID_BODY' };
  }
  const obj = raw as Record<string, unknown>;
  const rawKind = typeof obj.kind === 'string' ? obj.kind.trim() : '';
  if (!ALLOWED_KINDS.has(rawKind as NotifyEmailKind)) {
    return { ok: false, error: 'INVALID_KIND' };
  }
  const kind = rawKind as NotifyEmailKind;
  const language: Language = obj.language === 'darija' ? 'darija' : 'fr';

  const toEmail = cleanString(obj.toEmail, 160);
  if (toEmail && !EMAIL_REGEX.test(toEmail)) {
    return { ok: false, error: 'INVALID_TO_EMAIL' };
  }

  const senderEmail = cleanString(obj.senderEmail, 160);
  if (senderEmail && !EMAIL_REGEX.test(senderEmail)) {
    return { ok: false, error: 'INVALID_SENDER_EMAIL' };
  }

  if (kind === 'contact_message') {
    const subject = cleanString(obj.subject, 200);
    const message = cleanString(obj.message, 3000);
    const actorName = cleanString(obj.actorName, 120);
    if (!actorName || !senderEmail || !subject || !message) {
      return { ok: false, error: 'CONTACT_FIELDS_REQUIRED' };
    }
    return {
      ok: true,
      value: {
        kind,
        language,
        toEmail,
        actorName,
        senderEmail,
        subject,
        message,
      },
    };
  }

  if (!toEmail) {
    return { ok: false, error: 'TO_EMAIL_REQUIRED' };
  }

  return {
    ok: true,
    value: {
      kind,
      language,
      toEmail,
      recipientName: cleanString(obj.recipientName, 120),
      actorName: cleanString(obj.actorName, 120),
      bookingId: cleanString(obj.bookingId, 128),
      referenceCode: cleanString(obj.referenceCode, 64),
      statusLabel: cleanString(obj.statusLabel, 120),
      itemTitle: cleanString(obj.itemTitle, 180),
      startDate: cleanString(obj.startDate, 32),
      rentalDays:
        typeof obj.rentalDays === 'number' && Number.isFinite(obj.rentalDays)
          ? Math.max(1, Math.min(90, Math.round(obj.rentalDays)))
          : undefined,
      totalMad:
        typeof obj.totalMad === 'number' && Number.isFinite(obj.totalMad)
          ? Math.max(0, Math.round(obj.totalMad))
          : undefined,
      cautionMad:
        typeof obj.cautionMad === 'number' && Number.isFinite(obj.cautionMad)
          ? Math.max(0, Math.round(obj.cautionMad))
          : undefined,
      decision:
        obj.decision === 'verified' || obj.decision === 'rejected'
          ? obj.decision
          : undefined,
      note: cleanString(obj.note, 600),
    },
  };
}

export async function verifyFirebaseBearerToken(
  authHeader: string | undefined,
  firebaseWebApiKey: string,
  fetchFn: typeof fetch = fetch
): Promise<{ ok: true; uid: string; email?: string } | { ok: false; error: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, error: 'MISSING_BEARER_TOKEN' };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    return { ok: false, error: 'MISSING_BEARER_TOKEN' };
  }

  try {
    const res = await fetchFn(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        firebaseWebApiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) {
      return { ok: false, error: 'INVALID_ID_TOKEN' };
    }
    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) {
      return { ok: false, error: 'INVALID_ID_TOKEN' };
    }
    return { ok: true, uid: user.localId, email: user.email };
  } catch {
    return { ok: false, error: 'AUTH_LOOKUP_FAILED' };
  }
}

export function renderEmailContent(
  payload: NotifyEmailPayload,
  appUrl: string
): { subject: string; text: string; html: string } {
  const isDarija = payload.language === 'darija';
  const dir = isDarija ? 'rtl' : 'ltr';
  const ref = payload.referenceCode || payload.bookingId || 'KriL';
  const safeName = escapeHtml(
    payload.recipientName || (isDarija ? 'عضو KriL' : 'Membre KriL')
  );
  const safeRef = escapeHtml(ref);
  const safeAppUrl = escapeHtml(appUrl);

  let subject = '';
  let heading = '';
  let bodyLines: string[] = [];

  switch (payload.kind) {
    case 'booking_created': {
      const itemLabel = payload.itemTitle || (isDarija ? 'معدات' : 'Matériel');
      subject = isDarija
        ? `طلب كراء جديد (${ref}) — KriL`
        : `Nouvelle demande de location (${ref}) — KriL`;
      heading = isDarija ? 'تم تسجيل طلب كراء جديد' : 'Nouvelle demande de location';
      bodyLines = isDarija
        ? [
            `السلام ${payload.recipientName || ''}، تم تسجيل الطلب ${ref} بخصوص: ${itemLabel}.`,
            payload.startDate && payload.rentalDays
              ? `المدة: ${payload.rentalDays} أيام ابتداءً من ${payload.startDate}.`
              : '',
            payload.totalMad !== undefined
              ? `مجموع الكراء: ${payload.totalMad} درهم · الضمانة: ${payload.cautionMad ?? 0} درهم.`
              : '',
          ].filter(Boolean)
        : [
            `Bonjour ${payload.recipientName || ''}, la demande ${ref} a bien été enregistrée pour : ${itemLabel}.`,
            payload.startDate && payload.rentalDays
              ? `Période : ${payload.rentalDays} jour(s) à partir du ${payload.startDate}.`
              : '',
            payload.totalMad !== undefined
              ? `Total location : ${payload.totalMad} MAD · Caution : ${payload.cautionMad ?? 0} MAD.`
              : '',
          ].filter(Boolean);
      break;
    }

    case 'booking_status': {
      const st = payload.statusLabel || (isDarija ? 'تحديث' : 'Mise à jour');
      subject = isDarija
        ? `تحديث الطلب ${ref} : ${st} — KriL`
        : `Mise à jour réservation ${ref} : ${st} — KriL`;
      heading = isDarija ? `حالة الطلب : ${st}` : `Statut mis à jour : ${st}`;
      bodyLines = isDarija
        ? [
            `تغيرات حالة الطلب ${ref} إلى « ${st} ».`,
            payload.itemTitle ? `المعدات: ${payload.itemTitle}` : '',
            payload.note ? `ملاحظة: ${payload.note}` : '',
          ].filter(Boolean)
        : [
            `Votre réservation ${ref} est maintenant au statut « ${st} ».`,
            payload.itemTitle ? `Matériel : ${payload.itemTitle}` : '',
            payload.note ? `Note : ${payload.note}` : '',
          ].filter(Boolean);
      break;
    }

    case 'dispute_opened': {
      subject = isDarija
        ? `فتح نزاع للطلب ${ref} — KriL`
        : `Litige ouvert sur la réservation ${ref} — KriL`;
      heading = isDarija ? 'تم فتح طلب وساطة' : 'Médiation ouverte sur une réservation';
      bodyLines = isDarija
        ? [
            `تم فتح نزاع بخصوص الطلب ${ref}. فريق KriL غادي يراجع الملف.`,
            payload.note ? `السبب: ${payload.note}` : '',
          ].filter(Boolean)
        : [
            `Un litige a été ouvert sur la réservation ${ref}. L'équipe KriL va examiner le dossier.`,
            payload.note ? `Motif : ${payload.note}` : '',
          ].filter(Boolean);
      break;
    }

    case 'dispute_resolved': {
      subject = isDarija
        ? `تم الحسم في النزاع (${ref}) — KriL`
        : `Litige résolu (${ref}) — KriL`;
      heading = isDarija ? 'قرار الوساطة جاهز' : 'Décision de médiation enregistrée';
      bodyLines = isDarija
        ? [
            `تم تحديث ملف النزاع للطلب ${ref} إلى: ${payload.statusLabel || ''}.`,
            payload.note ? `ملاحظة الإدارة: ${payload.note}` : '',
          ].filter(Boolean)
        : [
            `Le litige associé à la réservation ${ref} est passé au statut : ${payload.statusLabel || ''}.`,
            payload.note ? `Note de modération : ${payload.note}` : '',
          ].filter(Boolean);
      break;
    }

    case 'verification_decision': {
      const approved = payload.decision === 'verified';
      subject = isDarija
        ? approved
          ? 'تم تفعيل شارة الحساب الموثق — KriL'
          : 'تحديث طلب التحقق من الهوية (CIN) — KriL'
        : approved
          ? 'Badge Vérifié activé sur votre compte — KriL'
          : 'Mise à jour de votre vérification CIN — KriL';
      heading = isDarija
        ? approved
          ? 'حسابك موثق دابا'
          : 'طلب التحقق مرفوض'
        : approved
          ? 'Votre identité est vérifiée'
          : 'Justificatif CIN à renouveler';
      bodyLines = isDarija
        ? [
            approved
              ? 'تم قبول التحقق من بطاقتك الوطنية وشارة «موثق» ظاهرة دابا على إعلاناتك.'
              : 'ما قدرناش نتحققو من الوثيقة المرسلة. تقدر تعاود ترسل صورة أوضح من حسابك.',
            payload.note ? `ملاحظة: ${payload.note}` : '',
          ].filter(Boolean)
        : [
            approved
              ? 'Votre justificatif CIN a été validé : le badge « Vérifié » apparaît désormais sur vos annonces.'
              : 'Votre justificatif CIN n’a pas pu être validé. Vous pouvez soumettre une photo plus nette depuis Mon compte.',
            payload.note ? `Note : ${payload.note}` : '',
          ].filter(Boolean);
      break;
    }

    case 'contact_message': {
      subject = `[KriL Support] ${payload.subject || 'Nouveau message'}`;
      heading = isDarija ? 'رسالة جديدة من صفحة الاتصال' : 'Nouveau message depuis la page Contact';
      bodyLines = [
        `De / Expéditeur : ${payload.actorName || ''} (${payload.senderEmail || ''})`,
        `Sujet : ${payload.subject || ''}`,
        payload.message || '',
      ];
      break;
    }
  }

  const text = `${heading}\n\n${bodyLines.join('\n')}\n\n${appUrl}`;
  const htmlBody = bodyLines
    .map(
      (line) =>
        `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#102c40;">${escapeHtml(
          line
        )}</p>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="${isDarija ? 'ar' : 'fr'}" dir="${dir}">
<body style="margin:0;padding:24px;background:#f4f7f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid rgba(16,44,64,0.14);border-radius:18px;overflow:hidden;">
    <div style="background:#102c40;color:#f7fafc;padding:20px 24px;">
      <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;">kril <span style="color:#dbff00;font-size:12px;">Li 3andek ynf3 ghirek</span></div>
      <div style="margin-top:6px;font-size:12px;opacity:0.8;">${safeRef}</div>
    </div>
    <div style="padding:24px;">
      <h1 style="margin:0 0 14px;font-size:18px;color:#102c40;">${escapeHtml(heading)}</h1>
      <p style="margin:0 0 14px;font-size:13px;color:#14907f;font-weight:700;">${safeName}</p>
      ${htmlBody}
      <div style="margin-top:20px;">
        <a href="${safeAppUrl}" style="display:inline-block;background:#dbff00;color:#102c40;text-decoration:none;font-weight:700;font-size:13px;padding:10px 18px;border-radius:10px;">${
          isDarija ? 'فتح منصة KriL' : 'Ouvrir KriL'
        }</a>
      </div>
    </div>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

function extractSupportFallbackEmail(fromEmail: string): string | undefined {
  const match = fromEmail.match(/<([^>]+)>/);
  const candidate = (match ? match[1] : fromEmail).trim();
  if (
    EMAIL_REGEX.test(candidate) &&
    !candidate.endsWith('@resend.dev')
  ) {
    return candidate;
  }
  return undefined;
}

export async function sendTransactionalEmail(
  payload: NotifyEmailPayload,
  env: ResolvedApiEnv,
  fetchFn: typeof fetch = fetch
): Promise<NotifyEmailResult> {
  if (!env.resendApiKey) {
    return {
      ok: true,
      sent: false,
      skipped: true,
      reason: 'RESEND_NOT_CONFIGURED',
      status: 200,
    };
  }

  const recipient =
    payload.toEmail ||
    (payload.kind === 'contact_message'
      ? extractSupportFallbackEmail(env.resendFromEmail)
      : undefined);

  if (!recipient) {
    return {
      ok: true,
      sent: false,
      skipped: true,
      reason: 'NO_RECIPIENT_EMAIL',
      status: 200,
    };
  }

  const rendered = renderEmailContent(payload, env.appUrl);

  try {
    const res = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.resendApiKey}`,
      },
      body: JSON.stringify({
        from: env.resendFromEmail,
        to: [recipient],
        ...(payload.senderEmail ? { reply_to: payload.senderEmail } : {}),
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        sent: false,
        error: `RESEND_UPSTREAM_${res.status}`,
        status: 502,
      };
    }

    const body = (await res.json()) as { id?: string };
    return {
      ok: true,
      sent: true,
      id: body.id,
      status: 200,
    };
  } catch {
    return {
      ok: false,
      sent: false,
      error: 'RESEND_NETWORK_ERROR',
      status: 502,
    };
  }
}
