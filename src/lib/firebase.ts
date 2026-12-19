import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  type Auth,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import { clientEnv, isValidEnvValue } from './env';

export { isValidEnvValue };

const envConfig = clientEnv.firebase;

export const isFirebaseConfigured: boolean =
  isValidEnvValue(envConfig.apiKey) &&
  isValidEnvValue(envConfig.authDomain) &&
  isValidEnvValue(envConfig.projectId) &&
  isValidEnvValue(envConfig.appId);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  try {
    app =
      getApps().length > 0
        ? getApp()
        : initializeApp({
            apiKey: envConfig.apiKey,
            authDomain: envConfig.authDomain,
            projectId: envConfig.projectId,
            messagingSenderId: isValidEnvValue(envConfig.messagingSenderId)
              ? envConfig.messagingSenderId
              : undefined,
            appId: envConfig.appId,
          });
    auth = getAuth(app);

    const databaseId = isValidEnvValue(envConfig.databaseId)
      ? envConfig.databaseId
      : undefined;

    try {
      db = databaseId
        ? initializeFirestore(
            app,
            { experimentalAutoDetectLongPolling: true },
            databaseId
          )
        : initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
    } catch {
      db = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
    }

    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
  } catch (err) {
    console.warn('Firebase initialization failed:', err);
    app = null;
    auth = null;
    db = null;
    googleProvider = null;
  }
}

export { app, auth, db, googleProvider };

function parseEmailAllowlist(raw: unknown): Set<string> {
  if (typeof raw !== 'string') return new Set();
  return new Set(
    raw
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter((entry) => entry.length > 0)
  );
}

const FOUNDER_EMAIL_ALLOWLIST = parseEmailAllowlist(clientEnv.founderEmails);
const ADMIN_EMAIL_ALLOWLIST = parseEmailAllowlist(clientEnv.adminEmails);

/**
 * UI hint only — never grants Firestore permissions.
 * Real authorization is enforced in firestore.rules via isBootstrapFounder() and users/{uid}.role.
 */
export function isEmailInFounderAllowlist(email?: string | null): boolean {
  const normalized = (email ?? '').trim().toLowerCase();
  return normalized.length > 0 && FOUNDER_EMAIL_ALLOWLIST.has(normalized);
}

/**
 * UI hint only — admins must be promoted in Firestore by a founder via updateUserRoleInFirestore.
 */
export function isEmailInAdminAllowlist(email?: string | null): boolean {
  const normalized = (email ?? '').trim().toLowerCase();
  return normalized.length > 0 && ADMIN_EMAIL_ALLOWLIST.has(normalized);
}

export function resolveEffectiveRole(
  profile:
    | { role?: string; email?: string | null; uid?: string }
    | null
    | undefined,
  options?: { emailVerified?: boolean | null }
): 'founder' | 'admin' | 'user' | 'guest' {
  if (!profile) return 'guest';

  if (profile.role === 'founder') {
    return 'founder';
  }
  if (profile.role === 'admin') {
    return 'admin';
  }

  // In live Firebase mode, Firestore users/{uid}.role takes strict precedence.
  // Demo/preview profiles or unverified accounts must never self-elevate from VITE_* hints.
  if (isFirebaseConfigured) {
    return 'user';
  }

  if (profile.uid?.startsWith('preview-') || options?.emailVerified === false) {
    return 'user';
  }

  if (isEmailInFounderAllowlist(profile.email)) {
    return 'founder';
  }
  if (isEmailInAdminAllowlist(profile.email)) {
    return 'admin';
  }
  return 'user';
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export type FirestoreConnectivityReason =
  | 'ok'
  | 'not_configured'
  | 'service_disabled'
  | 'database_not_found'
  | 'invalid_config'
  | 'offline';

export interface FirestoreConnectionResult {
  ok: boolean;
  offlineError?: boolean;
  reason?: FirestoreConnectivityReason;
  detail?: string;
}

export async function probeFirestoreRestEndpoint(params: {
  projectId: string;
  apiKey: string;
  databaseId?: string;
}): Promise<FirestoreConnectionResult | null> {
  if (typeof fetch !== 'function') {
    return null;
  }

  const dbId = params.databaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    params.projectId
  )}/databases/${encodeURIComponent(dbId)}/documents/test/connection`;

  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId =
    controller !== null
      ? setTimeout(() => controller.abort(), 5000)
      : null;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Goog-Api-Key': params.apiKey,
      },
      signal: controller?.signal,
    });

    if (res.ok) {
      return { ok: true, reason: 'ok' };
    }

    let message = '';
    let accessDeniedService = false;
    try {
      const body = (await res.json()) as {
        error?: {
          message?: string;
          details?: Array<{ reason?: string; domain?: string }>;
        };
      };
      message = body?.error?.message ?? '';
      accessDeniedService = Boolean(
        body?.error?.details?.some(
          (d) =>
            d.reason === 'ACCESS_DENIED' ||
            d.reason === 'SERVICE_DISABLED' ||
            d.reason === 'API_KEY_SERVICE_BLOCKED'
        )
      );
    } catch {
      // Non-JSON response
    }

    if (res.status === 404) {
      const lower = message.toLowerCase();
      if (lower.includes('database') && lower.includes('does not exist')) {
        return {
          ok: false,
          offlineError: true,
          reason: 'database_not_found',
          detail: message,
        };
      }
      // Document not found means the Firestore database itself exists and responded
      return { ok: true, reason: 'ok' };
    }

    if (res.status === 403) {
      const lower = message.toLowerCase();
      if (
        accessDeniedService ||
        lower.includes('permission denied on the service') ||
        lower.includes('has not been used') ||
        lower.includes('is disabled') ||
        lower.includes('requests to this api')
      ) {
        return {
          ok: false,
          offlineError: true,
          reason: 'service_disabled',
          detail:
            message ||
            'Cloud Firestore API is disabled or blocked for this API key.',
        };
      }
      // Firestore Security Rules denial ('Missing or insufficient permissions.') means backend is reachable
      return { ok: true, reason: 'ok' };
    }

    if (res.status === 400 || res.status === 401) {
      return {
        ok: false,
        offlineError: true,
        reason: 'invalid_config',
        detail: message || `HTTP ${res.status}`,
      };
    }

    return null;
  } catch (err) {
    return {
      ok: false,
      offlineError: true,
      reason: 'offline',
      detail: err instanceof Error ? err.message : String(err),
    };
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
  }
}

export async function testFirestoreConnection(): Promise<FirestoreConnectionResult> {
  if (!db || !isFirebaseConfigured || !envConfig.projectId || !envConfig.apiKey) {
    return { ok: false, reason: 'not_configured' };
  }

  const databaseId = isValidEnvValue(envConfig.databaseId)
    ? envConfig.databaseId
    : undefined;

  const restProbe = await probeFirestoreRestEndpoint({
    projectId: envConfig.projectId,
    apiKey: envConfig.apiKey,
    databaseId,
  });

  if (restProbe && !restProbe.ok) {
    console.warn(
      `Firestore preflight failed (${restProbe.reason ?? 'offline'}) for project "${envConfig.projectId}":`,
      restProbe.detail ?? 'unreachable'
    );
    return restProbe;
  }

  const attemptCheck = async () => {
    await getDocFromServer(doc(db!, 'test', 'connection'));
  };

  try {
    await attemptCheck();
    return { ok: true, reason: 'ok' };
  } catch (firstError) {
    const firstMsg =
      firstError instanceof Error ? firstError.message : String(firstError);
    if (!firstMsg.includes('the client is offline')) {
      return { ok: true, reason: 'ok' };
    }

    // Retry once after allowing auto-detected long polling to establish in iframe/proxy contexts
    await new Promise((resolve) => setTimeout(resolve, 750));
    try {
      await attemptCheck();
      return { ok: true, reason: 'ok' };
    } catch (retryError) {
      const retryMsg =
        retryError instanceof Error ? retryError.message : String(retryError);
      if (retryMsg.includes('the client is offline')) {
        console.warn(
          'Firestore connection check reported offline. Ensure Cloud Firestore is enabled for project:',
          envConfig.projectId
        );
        return {
          ok: false,
          offlineError: true,
          reason: 'offline',
          detail: retryMsg,
        };
      }
      return { ok: true, reason: 'ok' };
    }
  }
}
