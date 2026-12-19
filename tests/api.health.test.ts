import { beforeEach, describe, expect, it } from 'vitest';
import { apiApp } from '../api/app';
import { resetMemoryRateLimiter } from '../api/rateLimit';
import { buildApiUrl, isValidEnvValue, sanitizeEnvValue } from '../src/lib/env';

describe('Hono /api skeleton', () => {
  beforeEach(() => {
    resetMemoryRateLimiter();
  });

  it('GET /api/health returns service diagnostics JSON', async () => {
    const res = await apiApp.request('/api/health');
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.service).toBe('kril-api');
    expect(typeof data.geminiConfigured).toBe('boolean');
    expect(data.geminiModel).toBe('gemini-3.8-flash');
    expect(data.geminiFallbackModel).toBe('gemini-3.5-flash-lite');
  });

  it('GET /api/agent/ping returns model readiness without leaking secrets', async () => {
    const res = await apiApp.request('/api/agent/ping');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(['gemini', 'search_fallback']).toContain(body.mode);
    expect(JSON.stringify(body)).not.toContain('GEMINI_API_KEY');
  });

  it('enforces CORS allowlist when Origin is disallowed', async () => {
    const res = await apiApp.request('/api/health', {
      headers: {
        Origin: 'https://evil-phishing-domain.example',
      },
    });
    expect(res.status).toBe(403);
  });

  it('allows localhost Origin in dev mode', async () => {
    const res = await apiApp.request('/api/health', {
      headers: {
        Origin: 'http://localhost:3000',
      },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBe(
      'http://localhost:3000'
    );
  });

  it('enforces 20 req/min IP rate limit on POST /api/agent/* routes', async () => {
    const headers = {
      'CF-Connecting-IP': '198.51.100.77',
      'Content-Type': 'application/json',
    };
    for (let i = 0; i < 20; i++) {
      const res = await apiApp.request('/api/agent/chat', {
        method: 'POST',
        headers,
        body: '{}',
      });
      expect(res.status).not.toBe(429);
    }
    const blocked = await apiApp.request('/api/agent/chat', {
      method: 'POST',
      headers,
      body: '{}',
    });
    expect(blocked.status).toBe(429);
  });

  it('serves /api/sitemap.xml using APP_URL helper and degrades gracefully without optional keys', async () => {
    const res = await apiApp.request('/api/sitemap.xml');
    expect(res.status).toBe(200);
    const xml = await res.text();
    expect(xml).toContain('<urlset');
    expect(xml).toContain('<loc>');
  });

  it('exposes firebaseAuthConfigured boolean safely without leaking keys', async () => {
    const res = await apiApp.request('/api/health');
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(typeof data.firebaseAuthConfigured).toBe('boolean');
    expect(JSON.stringify(data)).not.toContain('FIREBASE_WEB_API_KEY');
  });

  it('sanitizes quoted Firebase env values and builds clean API URLs', () => {
    expect(sanitizeEnvValue('  "my-firebase-project"  ')).toBe('my-firebase-project');
    expect(sanitizeEnvValue("'AIzaSyTestKey123'")).toBe('AIzaSyTestKey123');
    expect(sanitizeEnvValue('   ')).toBeUndefined();

    expect(isValidEnvValue('"REPLACE_WITH_KEY"')).toBe(false);
    expect(isValidEnvValue('<project-id>')).toBe(false);
    expect(isValidEnvValue('YOUR_API_KEY')).toBe(false);
    expect(isValidEnvValue('"kril-prod-123"')).toBe(true);

    expect(buildApiUrl('/api/health')).toBe('/api/health');
    expect(buildApiUrl('agent/ping')).toBe('/api/agent/ping');
  });
});
