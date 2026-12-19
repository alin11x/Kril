import { isValidEnvValue } from './env';

declare const __KRIL_APP_URL__: string | undefined;

function readConfiguredAppUrl(explicit?: string): string {
  if (isValidEnvValue(explicit)) {
    return explicit.trim();
  }
  if (typeof __KRIL_APP_URL__ === 'string' && isValidEnvValue(__KRIL_APP_URL__)) {
    return __KRIL_APP_URL__.trim();
  }
  const procEnv =
    typeof globalThis !== 'undefined' &&
    'process' in globalThis &&
    typeof (globalThis as { process?: { env?: Record<string, string | undefined> } })
      .process?.env === 'object'
      ? (globalThis as { process?: { env?: Record<string, string | undefined> } })
          .process?.env
      : undefined;

  if (procEnv && isValidEnvValue(procEnv.APP_URL)) {
    return procEnv.APP_URL.trim();
  }
  return '';
}

export function getAppUrl(explicit?: string): string {
  const configured = readConfiguredAppUrl(explicit);
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}
