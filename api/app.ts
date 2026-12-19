import { Hono } from 'hono';
import {
  createAgentChatSseStream,
  validateAgentChatPayload,
} from './agent';
import {
  sendTransactionalEmail,
  validateNotifyEmailPayload,
  verifyFirebaseBearerToken,
} from './notify';
import { resolveApiEnv, type ApiBindings } from './env';
import { checkIpRateLimit } from './rateLimit';

function isOriginAllowed(
  origin: string,
  requestHost: string | undefined,
  allowedOrigins: string[],
  hasExplicitAllowlist: boolean
): boolean {
  if (!origin) return true;
  const normalizedOrigin = origin.replace(/\/+$/, '');

  try {
    const parsed = new URL(normalizedOrigin);
    if (requestHost && parsed.host === requestHost) {
      return true;
    }
    if (allowedOrigins.includes(normalizedOrigin)) {
      return true;
    }
    if (hasExplicitAllowlist) {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.endsWith('.run.app') ||
      hostname.endsWith('.pages.dev') ||
      hostname.endsWith('.workers.dev')
    );
  } catch {
    return false;
  }
}

function getClientIp(headers: Headers): string {
  const cfIp = headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'unknown';
}

export const apiApp = new Hono<{ Bindings: ApiBindings }>().basePath('/api');

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

apiApp.use('*', async (c, next) => {
  c.header('X-Content-Type-Options', 'nosniff');
  const env = resolveApiEnv(c.env);
  const origin = c.req.header('origin') ?? '';
  const host = c.req.header('x-forwarded-host') ?? c.req.header('host');
  const allowed = isOriginAllowed(
    origin,
    host,
    env.allowedOrigins,
    env.hasExplicitAllowlist
  );

  if (origin && !allowed) {
    return c.json({ ok: false, error: 'ORIGIN_NOT_ALLOWED' }, 403);
  }

  if (origin && allowed) {
    c.header('Access-Control-Allow-Origin', origin);
    c.header('Vary', 'Origin');
    c.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    c.header(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With'
    );
  }

  if (c.req.method === 'OPTIONS') {
    return c.body(null, 204);
  }

  await next();
});

apiApp.use('/agent/*', async (c, next) => {
  if (c.req.method === 'GET') {
    await next();
    return;
  }
  const env = resolveApiEnv(c.env);
  const ip = getClientIp(c.req.raw.headers);
  const rl = await checkIpRateLimit({
    ip,
    bucketKey: 'agent',
    maxRequests: 20,
    windowSeconds: 60,
    kv: env.rateLimitKv,
  });

  c.header('X-RateLimit-Limit', String(rl.limit));
  c.header('X-RateLimit-Remaining', String(rl.remaining));
  c.header('X-RateLimit-Reset', String(rl.resetEpochSeconds));

  if (!rl.allowed) {
    return c.json(
      {
        ok: false,
        error: 'RATE_LIMITED',
        message: 'Trop de requêtes. Réessayez dans une minute.',
      },
      429
    );
  }

  await next();
});

apiApp.use('/notify/*', async (c, next) => {
  const env = resolveApiEnv(c.env);
  const ip = getClientIp(c.req.raw.headers);
  const rl = await checkIpRateLimit({
    ip,
    bucketKey: 'notify',
    maxRequests: 20,
    windowSeconds: 60,
    kv: env.rateLimitKv,
  });

  c.header('X-RateLimit-Limit', String(rl.limit));
  c.header('X-RateLimit-Remaining', String(rl.remaining));
  c.header('X-RateLimit-Reset', String(rl.resetEpochSeconds));

  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED' }, 429);
  }

  await next();
});

apiApp.get('/health', (c) => {
  const env = resolveApiEnv(c.env);
  return c.json({
    ok: true,
    service: 'kril-api',
    runtime: env.runtime,
    appUrl: env.appUrl,
    timestamp: new Date().toISOString(),
    firebaseAuthConfigured: Boolean(env.firebaseWebApiKey),
    geminiConfigured: Boolean(env.geminiApiKey),
    geminiModel: env.geminiModel,
    geminiFallbackModel: env.geminiFallbackModel,
    resendConfigured: Boolean(env.resendApiKey),
    firebaseProjectId: env.firebaseProjectId || null,
  });
});

apiApp.get('/sitemap.xml', (c) => {
  const env = resolveApiEnv(c.env);
  let safeBase = 'https://kril.ma';
  try {
    const parsed = new URL(env.appUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      safeBase = parsed.origin;
    }
  } catch {
    safeBase = 'https://kril.ma';
  }
  const base = escapeXml(safeBase);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${base}/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${base}/#catalog</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${base}/#how-it-works</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${base}/#faq</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${base}/?view=contact</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${base}/?view=cgu</loc>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
  </url>
  <url>
    <loc>${base}/?view=privacy</loc>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
  </url>
  <url>
    <loc>${base}/?view=legal</loc>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
  </url>
</urlset>`;
  return c.text(xml, 200, {
    'Content-Type': 'application/xml; charset=utf-8',
  });
});

apiApp.get('/agent/ping', (c) => {
  const env = resolveApiEnv(c.env);
  return c.json({
    ok: true,
    geminiConfigured: Boolean(env.geminiApiKey),
    model: env.geminiModel,
    fallbackModel: env.geminiFallbackModel,
    mode: env.geminiApiKey ? 'gemini' : 'search_fallback',
  });
});

apiApp.post('/agent/chat', async (c) => {
  const env = resolveApiEnv(c.env);
  let rawBody: unknown;
  try {
    rawBody = await c.req.json();
  } catch {
    return c.json({ ok: false, error: 'INVALID_JSON' }, 400);
  }

  const parsed = validateAgentChatPayload(rawBody);
  if (!parsed.ok) {
    return c.json({ ok: false, error: parsed.error }, 400);
  }

  const stream = createAgentChatSseStream(parsed.value, env);
  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
});

apiApp.post('/notify/email', async (c) => {
  const env = resolveApiEnv(c.env);
  let rawBody: unknown;
  try {
    rawBody = await c.req.json();
  } catch {
    return c.json({ ok: false, error: 'INVALID_JSON' }, 400);
  }

  const parsed = validateNotifyEmailPayload(rawBody);
  if (!parsed.ok) {
    return c.json({ ok: false, error: parsed.error }, 400);
  }

  if (parsed.value.kind !== 'contact_message' && env.firebaseWebApiKey) {
    const verified = await verifyFirebaseBearerToken(
      c.req.header('authorization'),
      env.firebaseWebApiKey
    );
    if (!verified.ok) {
      return c.json({ ok: false, error: verified.error }, 401);
    }
  }

  const result = await sendTransactionalEmail(parsed.value, env);
  return c.json(
    {
      ok: result.ok,
      sent: result.sent,
      ...(result.skipped ? { skipped: true } : {}),
      ...(result.reason ? { reason: result.reason } : {}),
      ...(result.id ? { id: result.id } : {}),
      ...(result.error ? { error: result.error } : {}),
    },
    result.status as 200 | 400 | 401 | 502
  );
});

export default apiApp;
