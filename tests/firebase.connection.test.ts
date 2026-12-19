import { afterEach, describe, expect, it, vi } from 'vitest';
import { probeFirestoreRestEndpoint } from '../src/lib/firebase';

const originalFetch = globalThis.fetch;

describe('probeFirestoreRestEndpoint', () => {
  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('reports service_disabled on 403 ACCESS_DENIED for firestore.googleapis.com', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 403,
            message: 'Permission denied on the service.',
            status: 'PERMISSION_DENIED',
            details: [
              {
                reason: 'ACCESS_DENIED',
                domain: 'googleapis.com',
                metadata: { service: 'firestore.googleapis.com' },
              },
            ],
          },
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      )
    ) as unknown as typeof fetch;

    const result = await probeFirestoreRestEndpoint({
      projectId: 'kril-de686',
      apiKey: 'AIzaTestKey',
    });

    expect(result).toEqual({
      ok: false,
      offlineError: true,
      reason: 'service_disabled',
      detail: 'Permission denied on the service.',
    });
  });

  it('treats 403 Firestore security rule denial as reachable backend', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 403,
            message: 'Missing or insufficient permissions.',
            status: 'PERMISSION_DENIED',
          },
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      )
    ) as unknown as typeof fetch;

    const result = await probeFirestoreRestEndpoint({
      projectId: 'kril-de686',
      apiKey: 'AIzaTestKey',
    });

    expect(result).toEqual({ ok: true, reason: 'ok' });
  });

  it('distinguishes 404 database missing from 404 document missing', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 404,
            message: 'Database (default) does not exist for project kril-de686.',
          },
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    ) as unknown as typeof fetch;

    const dbMissing = await probeFirestoreRestEndpoint({
      projectId: 'kril-de686',
      apiKey: 'AIzaTestKey',
    });
    expect(dbMissing?.ok).toBe(false);
    expect(dbMissing?.reason).toBe('database_not_found');

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 404,
            message: 'Document "projects/kril-de686/databases/(default)/documents/test/connection" not found.',
          },
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    ) as unknown as typeof fetch;

    const docMissing = await probeFirestoreRestEndpoint({
      projectId: 'kril-de686',
      apiKey: 'AIzaTestKey',
    });
    expect(docMissing).toEqual({ ok: true, reason: 'ok' });
  });

  it('reports offline cleanly when fetch fails', async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error('Network error')) as unknown as typeof fetch;

    const result = await probeFirestoreRestEndpoint({
      projectId: 'kril-de686',
      apiKey: 'AIzaTestKey',
    });

    expect(result).toEqual({
      ok: false,
      offlineError: true,
      reason: 'offline',
      detail: 'Network error',
    });
  });
});
