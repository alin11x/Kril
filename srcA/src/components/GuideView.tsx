import { useEffect, useState } from 'react';
import { ArrowLeft, Database, KeyRound, ListChecks, MessageSquare, RotateCcw, ShieldPlus } from 'lucide-react';
import { DEMO_ACCOUNTS } from '../data/demoAccounts';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  getDemoMetaFromFirestore,
  lookupUserByEmailOrUid,
  resetDemoDataInFirestore,
  seedDemoDataInFirestore,
  updateUserRoleInFirestore,
} from '../lib/krilService';
import type { UserProfile } from '../types';

interface GuideViewProps {
  onBackToApp: () => void;
  userProfile: UserProfile | null;
  onOpenAuth: () => void;
}

const SCENARIOS: Array<{ title: string; steps: string; href?: string }> = [
  {
    title: '1. Parcourir et filtrer le catalogue',
    steps: 'Recherche, filtre par ville et catégorie, bascule FR / Darija (RTL), mode sombre.',
    href: '/',
  },
  {
    title: '2. Réserver un matériel (locataire)',
    steps: 'Connexion démo « Locataire » → fiche annonce → choisir dates → panier → réservation (espèces ou carte démo).',
  },
  {
    title: '3. Confirmer et suivre (propriétaire)',
    steps: 'Connexion démo « Propriétaire » → Tableau de bord → confirmer / refuser → remise → retour → caution.',
    href: '/?view=owner-dashboard',
  },
  {
    title: '4. Messagerie et WhatsApp',
    steps: 'Ouvrir une réservation confirmée : chat intégré et bouton WhatsApp.',
    href: '/?view=account',
  },
  {
    title: '5. Avis et notes',
    steps: 'Après une réservation « Terminée », le locataire peut laisser un avis (exemple : réservation seed-bk-003).',
    href: '/?view=account',
  },
  {
    title: '6. Modération et KPI (admin)',
    steps: 'Connexion démo « Admin » → onglets Signalements, Litiges, Vérifications (CIN), Indicateurs et exports CSV.',
    href: '/?view=admin',
  },
  {
    title: '7. Assistant IA',
    steps: 'Bouton assistant en bas de page, voir les exemples ci-dessous. Fonctionne en FR, Darija et arabe, avec saisie vocale.',
  },
  {
    title: '8. Diagnostic technique',
    steps: 'Page de santé : API, Firestore, calcul des prix.',
    href: '/?health=1',
  },
];

const AGENT_PROMPTS = [
  'Bghit kamira l had weekend f Casablanca, budget 500 DH.',
  'Quel est le prix de location d\'une perceuse pour 3 jours ?',
  'واش كاين شي خيمة ديال 4 ديال الناس فمراكش؟',
  'Prépare-moi un kit pour un mariage de 50 personnes à Rabat.',
  'Chno hiya la caution w mnin kat-rj3 liya ?',
  'Bghit nnshr l3a ydawat dyali, 3awnni nktb l-annonce.',
  'Montre-moi mes réservations en cours.',
  'Bghit nhder m3a chi wa7ed mn l-équipe.',
];

export function GuideView({ onBackToApp, userProfile, onOpenAuth }: GuideViewProps) {
  const role = userProfile?.role;
  const isStaff = role === 'admin' || role === 'founder';
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [meta, setMeta] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    getDemoMetaFromFirestore()
      .then((m) =>
        setMeta(m ? `${m.listingCount} annonces · ${m.bookingCount} réservations (${m.seededAt.slice(0, 10)})` : null)
      )
      .catch(() => setMeta(null));
  }, [message]);

  const run = async (label: string, fn: () => Promise<string>) => {
    setBusy(true);
    setMessage(null);
    try {
      setMessage(`${label} : ${await fn()}`);
    } catch (err) {
      setMessage(`${label} : échec (${err instanceof Error ? err.message : String(err)})`);
    } finally {
      setBusy(false);
    }
  };

  const btn =
    'kril-btn px-3 py-2 min-h-[40px] text-xs font-bold rounded-[12px] border border-[#102c40]/20 dark:border-white/20 bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc] disabled:opacity-50 cursor-pointer inline-flex items-center gap-2';

  return (
    <div className="min-h-screen bg-[#f7fafc] dark:bg-[#071520] text-[#102c40] dark:text-[#f7fafc]">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        <button type="button" onClick={onBackToApp} className={btn}>
          <ArrowLeft className="w-4 h-4" /> Retour au site
        </button>

        <header className="space-y-2">
          <h1 className="text-2xl font-extrabold">Guide de démonstration KriL</h1>
          <p className="text-sm opacity-80">
            Parcours conseillé pour tester toutes les fonctionnalités. Les comptes et données ci-dessous sont fictifs.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="font-bold flex items-center gap-2"><KeyRound className="w-4 h-4" /> Comptes de démonstration</h2>
          <ul className="text-sm space-y-1">
            {Object.values(DEMO_ACCOUNTS).map((a) => (
              <li key={a.kind} className="font-mono text-xs">
                {a.kind} : {a.email} / {a.password}
              </li>
            ))}
          </ul>
          <p className="text-xs opacity-75">
            Le bouton « Connexion démo » de la fenêtre de connexion crée le compte à la première utilisation.
            Le compte admin doit être promu une fois par le fondateur (bouton plus bas).
          </p>
          {!userProfile && (
            <button type="button" className={btn} onClick={onOpenAuth}>Se connecter</button>
          )}
        </section>

        <section className="space-y-2 rounded-[14px] border border-[#102c40]/12 dark:border-white/12 p-3">
          <h2 className="font-bold text-sm">Avant de réserver : vérification d’identité et paiement</h2>
          <ul className="text-xs space-y-1 list-disc ps-5 opacity-90">
            <li>Un locataire doit d’abord envoyer sa CIN, son permis ou sa carte étudiante (Mon compte), puis le compte admin l’approuve (Admin › Vérifications).</li>
            <li>Frais de service KriL : 10 % de la location (minimum 10 MAD). Carte, virement et Wafacash / Cash Plus règlent location + frais ; « cash à la remise » règle seulement les frais par carte.</li>
            <li>Carte de test (aucun débit, rien n’est stocké sauf les 4 derniers chiffres) : 4242 4242 4242 4242, expiration future, CVC 3 chiffres.</li>
            <li>Les coordonnées bancaires dans <code>src/lib/payment.ts</code> sont des valeurs d’exemple à remplacer.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-bold flex items-center gap-2"><ListChecks className="w-4 h-4" /> Scénarios de test</h2>
          <ol className="space-y-2">
            {SCENARIOS.map((s) => (
              <li key={s.title} className="rounded-[14px] border border-[#102c40]/12 dark:border-white/12 p-3">
                <p className="font-semibold text-sm">{s.title}</p>
                <p className="text-xs opacity-80">{s.steps}</p>
                {s.href && (
                  <a className="text-xs underline" href={s.href}>Ouvrir</a>
                )}
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-3">
          <h2 className="font-bold flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Exemples pour l'assistant IA</h2>
          <ul className="list-disc ps-5 text-sm space-y-1">
            {AGENT_PROMPTS.map((p) => <li key={p}>{p}</li>)}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-bold flex items-center gap-2"><Database className="w-4 h-4" /> Données de démonstration</h2>
          {!isFirebaseConfigured && (
            <p className="text-xs opacity-80">Firebase n'est pas configuré : le site tourne en mode aperçu local, sans base de données.</p>
          )}
          {isFirebaseConfigured && !isStaff && (
            <p className="text-xs opacity-80">Connectez-vous avec un compte admin ou fondateur pour générer ou réinitialiser les données.</p>
          )}
          {meta && <p className="text-xs">Données actuelles : {meta}</p>}
          {isFirebaseConfigured && isStaff && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                className={btn}
                onClick={() =>
                  void run('Génération', async () => {
                    const r = await seedDemoDataInFirestore();
                    return Object.entries(r.counts).map(([k, v]) => `${k}: ${v}`).join(', ');
                  })
                }
              >
                <Database className="w-4 h-4" /> Générer les données de démonstration
              </button>
              <button
                type="button"
                disabled={busy}
                className={btn}
                onClick={() => {
                  if (!window.confirm('Supprimer toutes les données de démonstration ?')) return;
                  void run('Réinitialisation', async () => {
                    const r = await resetDemoDataInFirestore();
                    return `${r.deleted} documents supprimés`;
                  });
                }}
              >
                <RotateCcw className="w-4 h-4" /> Réinitialiser la démo
              </button>
            </div>
          )}
          {isFirebaseConfigured && role === 'founder' && (
            <button
              type="button"
              disabled={busy}
              className={btn}
              onClick={() =>
                void run('Promotion admin', async () => {
                  const target = await lookupUserByEmailOrUid(DEMO_ACCOUNTS.admin.email);
                  if (!target) return 'compte demo.admin introuvable (utilisez d\'abord « Connexion démo » → Admin)';
                  await updateUserRoleInFirestore(target.uid, 'admin');
                  return 'demo.admin est maintenant admin';
                })
              }
            >
              <ShieldPlus className="w-4 h-4" /> Promouvoir le compte demo.admin
            </button>
          )}
          {message && <p className="text-xs font-mono break-words" role="status">{message}</p>}
        </section>
      </div>
    </div>
  );
}
