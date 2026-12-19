import { getAppUrl } from '../src/lib/appUrl';

export interface KvNamespaceLike {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl?: number }
  ): Promise<void>;
}

export interface ApiBindings {
  FIREBASE_WEB_API_KEY?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GEMINI_FALLBACK_MODEL?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  APP_URL?: string;
  ALLOWED_ORIGINS?: string;
  VITE_FIREBASE_PROJECT_ID?: string;
  VITE_AGENT_SCOPE?: string;
  RATE_LIMIT_KV?: KvNamespaceLike;
}

export interface ResolvedApiEnv {
  firebaseWebApiKey: string;
  geminiApiKey: string;
  geminiModel: string;
  geminiFallbackModel: string;
  resendApiKey: string;
  resendFromEmail: string;
  appUrl: string;
  allowedOrigins: string[];
  hasExplicitAllowlist: boolean;
  firebaseProjectId: string;
  agentScope: 'kril' | 'general';
  hasExplicitAgentScope: boolean;
  rateLimitKv?: KvNamespaceLike;
  runtime: 'cloudflare-workers' | 'node';
}

function readVar(
  bindings: Partial<ApiBindings> | undefined,
  key: keyof Omit<ApiBindings, 'RATE_LIMIT_KV'>
): string {
  if (bindings && key in bindings && typeof bindings[key] === 'string') {
    return bindings[key]!.trim();
  }
  const procEnv =
    typeof globalThis !== 'undefined' &&
    'process' in globalThis &&
    typeof (globalThis as { process?: { env?: Record<string, string | undefined> } })
      .process?.env === 'object'
      ? (globalThis as { process?: { env?: Record<string, string | undefined> } })
          .process?.env
      : undefined;
  const fromProcess = procEnv?.[key];
  return typeof fromProcess === 'string' ? fromProcess.trim() : '';
}

function isUsableSecret(value: string): boolean {
  if (!value) return false;
  const upper = value.toUpperCase();
  return (
    !upper.startsWith('MY_') &&
    !upper.startsWith('YOUR_') &&
    !upper.startsWith('REPLACE_') &&
    !upper.includes('PLACEHOLDER')
  );
}

export function resolveApiEnv(
  bindings?: Partial<ApiBindings>
): ResolvedApiEnv {
  const rawFirebaseWebKey = readVar(bindings, 'FIREBASE_WEB_API_KEY');
  const rawGeminiKey = readVar(bindings, 'GEMINI_API_KEY');
  const rawResendKey = readVar(bindings, 'RESEND_API_KEY');
  const allowedRaw = readVar(bindings, 'ALLOWED_ORIGINS');
  const rawAppUrl = readVar(bindings, 'APP_URL');
  const appUrl = getAppUrl(rawAppUrl);

  const explicitList = allowedRaw
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const allowedOrigins = [
    ...explicitList,
    ...(isUsableSecret(rawAppUrl) ? [rawAppUrl.replace(/\/+$/, '')] : []),
  ];

  const hasProcessVersions =
    typeof globalThis !== 'undefined' &&
    'process' in globalThis &&
    Boolean(
      (globalThis as { process?: { versions?: { node?: string } } }).process
        ?.versions?.node
    );

  const rawAgentScope = readVar(bindings, 'VITE_AGENT_SCOPE').toLowerCase();
  const hasExplicitAgentScope =
    rawAgentScope === 'kril' || rawAgentScope === 'general';
  const agentScope: 'kril' | 'general' =
    rawAgentScope === 'general' ? 'general' : 'kril';

  return {
    firebaseWebApiKey: isUsableSecret(rawFirebaseWebKey)
      ? rawFirebaseWebKey
      : '',
    geminiApiKey: isUsableSecret(rawGeminiKey) ? rawGeminiKey : '',
    geminiModel: readVar(bindings, 'GEMINI_MODEL') || 'gemini-3.8-flash',
    geminiFallbackModel:
      readVar(bindings, 'GEMINI_FALLBACK_MODEL') || 'gemini-3.5-flash-lite',
    resendApiKey: isUsableSecret(rawResendKey) ? rawResendKey : '',
    resendFromEmail:
      readVar(bindings, 'RESEND_FROM_EMAIL') || 'KriL <onboarding@resend.dev>',
    appUrl,
    allowedOrigins: Array.from(new Set(allowedOrigins)),
    hasExplicitAllowlist: explicitList.length > 0,
    firebaseProjectId: readVar(bindings, 'VITE_FIREBASE_PROJECT_ID'),
    agentScope,
    hasExplicitAgentScope,
    rateLimitKv: bindings?.RATE_LIMIT_KV,
    runtime: hasProcessVersions ? 'node' : 'cloudflare-workers',
  };
}
