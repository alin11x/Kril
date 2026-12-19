import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Database,
  RefreshCw,
  Server,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { buildApiUrl, clientEnv } from '../lib/env';
import { isFirebaseConfigured, testFirestoreConnection } from '../lib/firebase';
import { calculateBookingPricing } from '../lib/pricing';
import { isDateRangeAvailable } from '../lib/availability';

interface CheckRow {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail' | 'running';
  detail: string;
}

interface HealthCheckViewProps {
  onBackToApp: () => void;
}

export function HealthCheckView({ onBackToApp }: HealthCheckViewProps) {
  const [checks, setChecks] = useState<CheckRow[]>([]);
  const [running, setRunning] = useState(true);
  const [rawApiHealth, setRawApiHealth] = useState<string>('');

  const runDiagnostics = useCallback(async () => {
    setRunning(true);
    const results: CheckRow[] = [];

    // 1. /api/health
    try {
      const res = await fetch(buildApiUrl('/api/health'));
      const json = await res.json();
      setRawApiHealth(JSON.stringify(json, null, 2));
      results.push({
        id: 'api-health',
        label: 'Hono API (/api/health)',
        status: res.ok && json?.ok ? 'pass' : 'fail',
        detail: res.ok
          ? `runtime=${String(json.runtime)} | gemini=${String(json.geminiConfigured)} (${String(json.geminiModel)}) | resend=${String(json.resendConfigured)}`
          : `HTTP ${res.status}`,
      });
    } catch (err) {
      results.push({
        id: 'api-health',
        label: 'Hono API (/api/health)',
        status: 'fail',
        detail: err instanceof Error ? err.message : 'Request failed',
      });
    }

    // 2. /api/agent/ping
    try {
      const res = await fetch(buildApiUrl('/api/agent/ping'));
      const json = await res.json();
      results.push({
        id: 'agent-ping',
        label: 'Assistant KriL (/api/agent/ping)',
        status: res.ok && json?.ok ? 'pass' : 'fail',
        detail: `mode=${String(json.mode)} | primary=${String(json.model)} | fallback=${String(json.fallbackModel)}`,
      });
    } catch (err) {
      results.push({
        id: 'agent-ping',
        label: 'Assistant KriL (/api/agent/ping)',
        status: 'fail',
        detail: err instanceof Error ? err.message : 'Ping failed',
      });
    }

    // 3. Firebase config & connection
    if (!isFirebaseConfigured) {
      results.push({
        id: 'firebase',
        label: 'Firebase Auth + Firestore',
        status: clientEnv.demoMode ? 'warn' : 'fail',
        detail: clientEnv.demoMode
          ? 'VITE_FIREBASE_* non configuré — mode démo local actif (VITE_DEMO_MODE=true).'
          : 'VITE_FIREBASE_* manquant.',
      });
    } else {
      const conn = await testFirestoreConnection();
      results.push({
        id: 'firebase',
        label: 'Firebase Auth + Firestore',
        status: conn.ok ? 'pass' : 'fail',
        detail: conn.ok
          ? `Connecté au projet ${clientEnv.firebase.projectId ?? 'configuré'} (Spark Auth + Firestore sans Storage).`
          : `Projet ${clientEnv.firebase.projectId ?? 'inconnu'} inaccessible (${conn.reason ?? 'offline'})${conn.detail ? ` : ${conn.detail}` : '.'}`,
      });
    }

    // 4. Domain logic self-check (pricing + availability)
    const pricingCheck = calculateBookingPricing(
      [
        {
          equipmentId: 'health-eq',
          title: 'Sony A7 IV',
          quantity: 1,
          dailyPriceMad: 300,
          cautionMad: 1500,
        },
      ],
      7
    );
    const availCheck = isDateRangeAvailable(
      { id: 'health-eq', availableUnits: 1 },
      1,
      '2027-01-10',
      3,
      []
    );
    const domainOk =
      pricingCheck.discountPercent === 10 &&
      pricingCheck.rentalSubtotalMad === 1890 &&
      availCheck === true;
    results.push({
      id: 'domain',
      label: 'Moteurs Prix & Disponibilité',
      status: domainOk ? 'pass' : 'fail',
      detail: `7j remise=${pricingCheck.discountPercent}% (${pricingCheck.rentalSubtotalMad} MAD) | disponibilité=${String(availCheck)}`,
    });

    // 5. PhotoStore (browser canvas check)
    const canvasAvailable = typeof document !== 'undefined' && Boolean(document.createElement('canvas').getContext('2d'));
    results.push({
      id: 'photostore',
      label: 'PhotoStore (Canvas + Firestore)',
      status: canvasAvailable ? 'pass' : 'warn',
      detail: canvasAvailable
        ? 'Compression client active (1280px <= 250 Ko, miniature 480px <= 40 Ko).'
        : 'Contexte Canvas indisponible.',
    });

    // 6. PWA & Offline Manifest
    try {
      const manifestRes = await fetch('/site.webmanifest');
      const manifestOk = manifestRes.ok;
      const manifestJson = manifestOk
        ? ((await manifestRes.json()) as {
            short_name?: string;
            icons?: Array<{ src: string; purpose?: string }>;
          })
        : null;
      const hasMaskable = Boolean(
        manifestJson?.icons?.some((icon) => icon.purpose === 'maskable')
      );
      const swSupported =
        typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
      results.push({
        id: 'pwa',
        label: 'PWA & Mode Hors Ligne',
        status: manifestOk && hasMaskable && swSupported ? 'pass' : 'warn',
        detail: `manifest=${manifestOk} | maskable=${hasMaskable} | swSupported=${swSupported} | online=${String(
          typeof navigator !== 'undefined' ? navigator.onLine : true
        )}`,
      });
    } catch (err) {
      results.push({
        id: 'pwa',
        label: 'PWA & Mode Hors Ligne',
        status: 'warn',
        detail: err instanceof Error ? err.message : 'Manifest unreachable',
      });
    }

    setChecks(results);
    setRunning(false);
  }, []);

  useEffect(() => {
    void runDiagnostics();
  }, [runDiagnostics]);

  return (
    <div className="min-h-screen bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] px-4 py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#102c40] text-[#dbff00] flex items-center justify-center shadow-lg">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                KriL — Diagnostic Système (`/?health=1`)
              </h1>
              <p className="text-sm opacity-75">
                Vérification Spark (Auth/Firestore/PhotoStore) &amp; Backend Hono
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void runDiagnostics()}
              disabled={running}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#102c40] text-[#dbff00] text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${running ? 'animate-spin' : ''}`} />
              Relancer
            </button>
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#102c40]/20 dark:border-white/20 text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour au site
            </button>
          </div>
        </div>

        <div className="kril-glass rounded-2xl p-5 space-y-3 border border-[#102c40]/10 dark:border-white/10">
          {checks.map((row) => (
            <div
              key={row.id}
              className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-white/70 dark:bg-white/5 border border-[#102c40]/10 dark:border-white/10"
            >
              <div className="flex items-start gap-3">
                {row.status === 'pass' && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                )}
                {row.status === 'warn' && (
                  <ShieldCheck className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                )}
                {row.status === 'fail' && (
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-sm">{row.label}</div>
                  <div className="text-xs opacity-75 mt-0.5 break-all">
                    {row.detail}
                  </div>
                </div>
              </div>
              <span
                className={`text-[11px] font-bold uppercase px-2.5 py-1 rounded-md shrink-0 ${
                  row.status === 'pass'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : row.status === 'warn'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {row.status}
              </span>
            </div>
          ))}
        </div>

        {rawApiHealth && (
          <div className="kril-glass rounded-2xl p-5 border border-[#102c40]/10 dark:border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-70 mb-2">
              <Server className="w-4 h-4" />
              Réponse brute /api/health
            </div>
            <pre className="text-xs overflow-x-auto p-3 rounded-xl bg-[#102c40] text-[#dbff00]">
              {rawApiHealth}
            </pre>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs opacity-60">
          <Database className="w-3.5 h-3.5" />
          <span>
            Mode démo : {String(clientEnv.demoMode)} · API Base :{' '}
            {clientEnv.apiBase || '(same-origin)'}
          </span>
        </div>
      </div>
    </div>
  );
}
