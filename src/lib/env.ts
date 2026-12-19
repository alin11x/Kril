function stripSurroundingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function sanitizeEnvValue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = stripSurroundingQuotes(value);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function isValidEnvValue(value: unknown): value is string {
  const cleaned = sanitizeEnvValue(value);
  if (!cleaned) return false;
  const upper = cleaned.toUpperCase();
  if (
    upper.startsWith('MY_') ||
    upper.startsWith('YOUR_') ||
    upper.startsWith('REPLACE_') ||
    upper.includes('PLACEHOLDER') ||
    (cleaned.startsWith('<') && cleaned.endsWith('>'))
  ) {
    return false;
  }
  return true;
}

function parseBooleanFlag(value: unknown, defaultValue: boolean): boolean {
  const cleaned = sanitizeEnvValue(value);
  if (!cleaned) return defaultValue;
  const normalized = cleaned.toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
    return true;
  }
  if (normalized === 'false' || normalized === '0' || normalized === 'no') {
    return false;
  }
  return defaultValue;
}

const metaEnv: Record<string, unknown> =
  typeof import.meta !== 'undefined' &&
  typeof import.meta.env === 'object' &&
  import.meta.env !== null
    ? (import.meta.env as Record<string, unknown>)
    : {};

export const clientEnv = {
  apiBase: isValidEnvValue(metaEnv.VITE_API_BASE)
    ? sanitizeEnvValue(metaEnv.VITE_API_BASE)!.replace(/\/+$/, '')
    : '/api',
  demoMode: parseBooleanFlag(metaEnv.VITE_DEMO_MODE, true),
  supportWhatsapp: isValidEnvValue(metaEnv.VITE_SUPPORT_WHATSAPP)
    ? sanitizeEnvValue(metaEnv.VITE_SUPPORT_WHATSAPP)!
    : '',
  agentScope:
    sanitizeEnvValue(metaEnv.VITE_AGENT_SCOPE)?.toLowerCase() === 'general'
      ? ('general' as const)
      : ('kril' as const),
  firebase: {
    apiKey: sanitizeEnvValue(metaEnv.VITE_FIREBASE_API_KEY),
    authDomain: sanitizeEnvValue(metaEnv.VITE_FIREBASE_AUTH_DOMAIN),
    projectId: sanitizeEnvValue(metaEnv.VITE_FIREBASE_PROJECT_ID),
    databaseId: sanitizeEnvValue(metaEnv.VITE_FIREBASE_DATABASE_ID),
    storageBucket: sanitizeEnvValue(metaEnv.VITE_FIREBASE_STORAGE_BUCKET),
    messagingSenderId: sanitizeEnvValue(
      metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID
    ),
    appId: sanitizeEnvValue(metaEnv.VITE_FIREBASE_APP_ID),
  },
  founderEmails: sanitizeEnvValue(metaEnv.VITE_FOUNDER_EMAILS),
  adminEmails: sanitizeEnvValue(metaEnv.VITE_ADMIN_EMAILS),
} as const;

export function buildApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const base = clientEnv.apiBase;
  if (!base) return cleanPath;
  if (
    base.endsWith('/api') &&
    (cleanPath === '/api' || cleanPath.startsWith('/api/'))
  ) {
    return `${base}${cleanPath.slice(4)}`;
  }
  return `${base}${cleanPath}`;
}
