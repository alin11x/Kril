import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { apiApp } from '../api/app';
import type { KvNamespaceLike } from '../api/env';
import { resetMemoryRateLimiter } from '../api/rateLimit';

const ROOT = process.cwd();

describe('Phase 7 — Production Hardening, Headers & Cloudflare Deployment Readiness', () => {
  beforeEach(() => {
    resetMemoryRateLimiter();
  });

  it('sets X-Content-Type-Options: nosniff and serves XML-escaped sitemap routes', async () => {
    const res = await apiApp.request('/api/sitemap.xml', {}, {
      APP_URL: 'https://kril.ma',
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('content-type')).toContain('application/xml');

    const xml = await res.text();
    expect(xml).toContain('https://kril.ma/');
    expect(xml).toContain('https://kril.ma/?view=contact');
    expect(xml).toContain('https://kril.ma/?view=cgu');

    // Rejects injection when APP_URL contains unsafe characters
    const injectedRes = await apiApp.request('/api/sitemap.xml', {}, {
      APP_URL: 'https://evil.ma/<script>alert(1)</script>',
    });
    const injectedXml = await injectedRes.text();
    expect(injectedXml).not.toContain('<script>');
  });

  it('enforces distributed KV rate limiting when RATE_LIMIT_KV binding is provided', async () => {
    const store = new Map<string, string>();
    const fakeKv: KvNamespaceLike = {
      async get(key) {
        return store.get(key) ?? null;
      },
      async put(key, value) {
        store.set(key, value);
      },
    };

    const makeReq = () =>
      apiApp.request(
        '/api/notify/email',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'CF-Connecting-IP': '203.0.113.42',
          },
          body: JSON.stringify({ kind: 'bad' }),
        },
        { RATE_LIMIT_KV: fakeKv }
      );

    for (let i = 0; i < 20; i++) {
      const res = await makeReq();
      expect(res.status).toBe(400);
    }

    const throttled = await makeReq();
    expect(throttled.status).toBe(429);
    const body = await throttled.json();
    expect(body.error).toBe('RATE_LIMITED');
  });

  it('has valid Cloudflare Pages Functions, headers, redirects, and Node start script', () => {
    expect(fs.existsSync(path.join(ROOT, 'functions/api/[[route]].ts'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, '.node-version'))).toBe(true);

    const routes = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public/_routes.json'), 'utf8')
    ) as { include: string[] };
    expect(routes.include).toContain('/api/*');

    const headersText = fs.readFileSync(
      path.join(ROOT, 'public/_headers'),
      'utf8'
    );
    expect(headersText).toContain('X-Content-Type-Options: nosniff');
    expect(headersText).toContain('Cache-Control: no-cache, no-store, must-revalidate');

    const redirectsText = fs.readFileSync(
      path.join(ROOT, 'public/_redirects'),
      'utf8'
    );
    expect(redirectsText).toContain('/* /index.html 200');

    const pkg = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')
    ) as { scripts: Record<string, string> };
    expect(pkg.scripts.build).toBe('vite build');
    expect(pkg.scripts.start).toContain('server.ts');
  });
});
