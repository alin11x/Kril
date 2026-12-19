export type DemoAccountKind = 'renter' | 'owner' | 'admin';

export interface DemoAccount {
  kind: DemoAccountKind;
  email: string;
  password: string;
  displayName: string;
  city: string;
}

/**
 * Fixed credentials for the "Connexion démo" buttons (academic demo only).
 * These accounts hold no real data. Passwords are intentionally public.
 */
export const DEMO_ACCOUNTS: Record<DemoAccountKind, DemoAccount> = {
  renter: {
    kind: 'renter',
    email: 'demo.renter@kril.demo',
    password: 'KrilDemo#2026',
    displayName: 'Demo Locataire',
    city: 'Casablanca',
  },
  owner: {
    kind: 'owner',
    email: 'demo.owner@kril.demo',
    password: 'KrilDemo#2026',
    displayName: 'Demo Propriétaire',
    city: 'Rabat',
  },
  admin: {
    kind: 'admin',
    email: 'demo.admin@kril.demo',
    password: 'KrilDemo#2026',
    displayName: 'Demo Admin',
    city: 'Casablanca',
  },
};

export function isFirebaseCredentialNotFoundCode(code: string | undefined): boolean {
  return (
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-credential' ||
    code === 'auth/invalid-login-credentials'
  );
}
