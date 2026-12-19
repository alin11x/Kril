import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiApp } from '../api/app';
import {
  renderEmailContent,
  validateNotifyEmailPayload,
} from '../api/notify';

describe('Phase 5 — Transactional Email Notifications (/api/notify/email)', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('validates notification payloads strictly', () => {
    expect(validateNotifyEmailPayload(null)).toEqual({
      ok: false,
      error: 'INVALID_BODY',
    });
    expect(
      validateNotifyEmailPayload({ kind: 'unknown_kind', language: 'fr' })
    ).toEqual({
      ok: false,
      error: 'INVALID_KIND',
    });
    expect(
      validateNotifyEmailPayload({
        kind: 'booking_created',
        language: 'fr',
        toEmail: 'not-an-email',
      })
    ).toEqual({
      ok: false,
      error: 'INVALID_TO_EMAIL',
    });
    expect(
      validateNotifyEmailPayload({
        kind: 'booking_created',
        language: 'fr',
      })
    ).toEqual({
      ok: false,
      error: 'TO_EMAIL_REQUIRED',
    });
    expect(
      validateNotifyEmailPayload({
        kind: 'contact_message',
        language: 'darija',
        actorName: 'Youssef',
        senderEmail: 'youssef@example.ma',
        subject: 'Question',
      })
    ).toEqual({
      ok: false,
      error: 'CONTACT_FIELDS_REQUIRED',
    });

    const validBooking = validateNotifyEmailPayload({
      kind: 'booking_created',
      language: 'fr',
      toEmail: 'client@example.ma',
      recipientName: 'Salma',
      referenceCode: 'KRL-42',
      itemTitle: 'Sony A7 IV',
      rentalDays: 3,
      totalMad: 1050,
      cautionMad: 2000,
    });
    expect(validBooking.ok).toBe(true);
  });

  it('escapes HTML entities in rendered emails and supports RTL Darija', () => {
    const rendered = renderEmailContent(
      {
        kind: 'booking_created',
        language: 'darija',
        toEmail: 'owner@example.ma',
        recipientName: '<script>alert(1)</script>كريم',
        referenceCode: 'KRL-101',
        itemTitle: 'كاميرا <b>Pro</b>',
        rentalDays: 2,
        totalMad: 500,
        cautionMad: 1000,
      },
      'https://kril.ma'
    );

    expect(rendered.html).toContain('dir="rtl"');
    expect(rendered.html).toContain('lang="ar"');
    expect(rendered.html).not.toContain('<script>');
    expect(rendered.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(rendered.html).toContain('&lt;b&gt;Pro&lt;/b&gt;');
    expect(rendered.subject).toContain('KRL-101');
  });

  it('gracefully skips dispatch when RESEND_API_KEY is not configured', async () => {
    const res = await apiApp.request(
      '/api/notify/email',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'contact_message',
          language: 'fr',
          actorName: 'Nadia',
          senderEmail: 'nadia@example.ma',
          subject: 'Partenariat',
          message: 'Bonjour équipe KriL !',
        }),
      },
      {
        RESEND_API_KEY: '',
        FIREBASE_WEB_API_KEY: '',
      }
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({
      ok: true,
      sent: false,
      skipped: true,
      reason: 'RESEND_NOT_CONFIGURED',
    });
  });

  it('requires Firebase Bearer token for non-contact emails when FIREBASE_WEB_API_KEY is set', async () => {
    const unauthRes = await apiApp.request(
      '/api/notify/email',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'booking_created',
          language: 'fr',
          toEmail: 'salma@example.ma',
          referenceCode: 'KRL-77',
          itemTitle: 'Perforateur Bosch',
        }),
      },
      {
        RESEND_API_KEY: 're_test_secret_123',
        FIREBASE_WEB_API_KEY: 'AIzaTestFirebaseWebKey',
      }
    );

    expect(unauthRes.status).toBe(401);
    const unauthJson = await unauthRes.json();
    expect(unauthJson.ok).toBe(false);
    expect(unauthJson.error).toBe('MISSING_BEARER_TOKEN');
  });

  it('dispatches via Resend REST API with escaped payload when authorized and configured', async () => {
    const resendSecret = 're_live_server_secret_999';
    const fetchMock = vi
      .fn()
      // 1. Firebase token lookup
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            users: [{ localId: 'uid-admin-1', email: 'admin@kril.ma' }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      // 2. Resend /emails API
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'email_msg_123' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const res = await apiApp.request(
      '/api/notify/email',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-firebase-id-token',
        },
        body: JSON.stringify({
          kind: 'verification_decision',
          language: 'fr',
          toEmail: 'loueur@example.ma',
          recipientName: 'Hassan <img src=x onerror=alert(1)>',
          decision: 'verified',
        }),
      },
      {
        RESEND_API_KEY: resendSecret,
        RESEND_FROM_EMAIL: 'KriL <notifications@kril.ma>',
        FIREBASE_WEB_API_KEY: 'AIzaTestFirebaseWebKey',
        APP_URL: 'https://kril.ma',
      }
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({
      ok: true,
      sent: true,
      id: 'email_msg_123',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const resendCall = fetchMock.mock.calls[1];
    expect(String(resendCall?.[0])).toBe('https://api.resend.com/emails');
    const resendInit = resendCall?.[1] as RequestInit;
    expect((resendInit.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${resendSecret}`
    );
    const sentBody = JSON.parse(String(resendInit.body)) as {
      from: string;
      to: string[];
      html: string;
      subject: string;
    };
    expect(sentBody.from).toBe('KriL <notifications@kril.ma>');
    expect(sentBody.to).toEqual(['loueur@example.ma']);
    expect(sentBody.html).not.toContain('<img src=x');
    expect(sentBody.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
});
