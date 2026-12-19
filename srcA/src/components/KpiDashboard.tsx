import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { downloadCsv, toCsv } from '../lib/csv';
import { computeKpis } from '../lib/kpi';
import { buildWeeklyReport, detectAnomalies, detectLowStock } from '../lib/automations';
import { getAdminCollectionCounts, type AdminCollectionCounts } from '../lib/krilService';
import type { Booking, EquipmentItem, Language, UserProfile } from '../types';

interface KpiDashboardProps {
  language: Language;
  bookings: Booking[];
  equipment: EquipmentItem[];
  users: UserProfile[];
  isFirebaseConfigured: boolean;
}

export function KpiDashboard({ language, bookings, equipment, users, isFirebaseConfigured }: KpiDashboardProps) {
  const fr = language !== 'darija';
  const kpi = useMemo(() => computeKpis(bookings, equipment), [bookings, equipment]);
  const [counts, setCounts] = useState<AdminCollectionCounts | null>(null);
  const lowStock = useMemo(() => detectLowStock(equipment), [equipment]);
  const anomalies = useMemo(() => detectAnomalies(bookings), [bookings]);
  const report = useMemo(() => buildWeeklyReport(bookings, equipment), [bookings, equipment]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    getAdminCollectionCounts().then(setCounts).catch(() => setCounts(null));
  }, [isFirebaseConfigured]);

  const maxDay = Math.max(1, ...kpi.perDay.map((d) => d.count));
  const W = 560;
  const H = 120;
  const barW = W / kpi.perDay.length;

  const tiles: Array<[string, string | number]> = [
    [fr ? 'Utilisateurs' : 'المستخدمون', counts?.users ?? users.length],
    [fr ? 'Annonces' : 'الإعلانات', counts?.equipment ?? equipment.length],
    [fr ? 'Réservations' : 'الحجوزات', counts?.bookings ?? bookings.length],
    [fr ? 'Avis' : 'التقييمات', counts?.reviews ?? '—'],
    [fr ? 'Volume (MAD)' : 'حجم المعاملات (درهم)', kpi.gmvMad.toLocaleString('fr-MA')],
    [fr ? 'Panier moyen (MAD)' : 'متوسط السلة (درهم)', kpi.avgBasketMad],
    [fr ? 'Taux de réussite' : 'نسبة النجاح', `${kpi.completionRatePct}%`],
    [fr ? 'Annulations / refus' : 'الإلغاءات / الرفض', `${kpi.cancellationRatePct}%`],
  ];

  const exportBookings = () =>
    downloadCsv(
      'kril-reservations.csv',
      toCsv(
        ['reference', 'statut', 'locataire', 'ville', 'debut', 'fin', 'jours', 'loyer_mad', 'caution_mad', 'paiement', 'cree_le'],
        bookings.map((b) => [b.referenceCode, b.status, b.fullName, b.city, b.startDate, b.endDate, b.rentalDays, b.rentalSubtotalMad, b.totalCautionMad, b.paymentMethod, b.createdAt])
      )
    );
  const exportEquipment = () =>
    downloadCsv(
      'kril-annonces.csv',
      toCsv(
        ['id', 'titre', 'categorie', 'ville', 'prix_jour_mad', 'caution_mad', 'unites', 'note', 'avis'],
        equipment.map((e) => [e.id, e.title, e.category, e.city, e.dailyPriceMad, e.cautionMad, e.availableUnits, e.averageRating, e.reviewCount])
      )
    );
  const exportUsers = () =>
    downloadCsv(
      'kril-utilisateurs.csv',
      toCsv(
        ['uid', 'nom', 'ville', 'role', 'verifie', 'cree_le'],
        users.map((u) => [u.uid, u.displayName, u.city, u.role, u.isVerified, u.createdAt])
      )
    );

  const btn =
    'kril-btn inline-flex items-center gap-2 px-3 py-2 min-h-[40px] text-xs font-bold rounded-[12px] border border-[#102c40]/20 dark:border-white/20 cursor-pointer';

  return (
    <section className="space-y-6" data-testid="kpi-dashboard">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-[14px] border border-[#102c40]/12 dark:border-white/12 p-3">
            <p className="text-[11px] opacity-70">{label}</p>
            <p className="text-xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-[14px] border border-[#102c40]/12 dark:border-white/12 p-3">
        <p className="text-xs font-bold mb-2">
          {fr ? 'Réservations créées (14 derniers jours)' : 'الحجوزات (آخر 14 يوم)'}
        </p>
        <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full h-auto" role="img" aria-label="chart">
          {kpi.perDay.map((d, i) => {
            const h = (d.count / maxDay) * H;
            return (
              <g key={d.date}>
                <rect x={i * barW + 3} y={H - h} width={barW - 6} height={h} rx={3} className="fill-[#102c40] dark:fill-[#dbff00]" />
                <text x={i * barW + barW / 2} y={H + 13} textAnchor="middle" fontSize="9" className="fill-current opacity-60">
                  {d.date.slice(8)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid md:grid-cols-2 gap-3 text-sm">
        <div className="rounded-[14px] border border-[#102c40]/12 dark:border-white/12 p-3">
          <p className="text-xs font-bold mb-1">{fr ? 'Top villes' : 'أكثر المدن'}</p>
          <ul>{kpi.topCities.map((c) => <li key={c.label}>{c.label} — {c.count}</li>)}</ul>
        </div>
        <div className="rounded-[14px] border border-[#102c40]/12 dark:border-white/12 p-3">
          <p className="text-xs font-bold mb-1">{fr ? 'Top catégories' : 'أكثر الفئات'}</p>
          <ul>{kpi.topCategories.map((c) => <li key={c.label}>{c.label} — {c.count}</li>)}</ul>
        </div>
      </div>


      <div className="rounded-[14px] border border-[#102c40]/12 dark:border-white/12 p-3 space-y-4" data-testid="automations-panel">
        <p className="text-sm font-bold">{fr ? 'Automatisations (prototype)' : 'الأتمتة (نموذج)'}</p>

        <div>
          <p className="text-xs font-bold mb-1">
            {fr ? `1. Alerte stock faible (${lowStock.length})` : `1. تنبيه المخزون (${lowStock.length})`}
          </p>
          <ul className="text-xs space-y-0.5">
            {lowStock.slice(0, 6).map((l) => (
              <li key={l.equipmentId}>{l.title} — {l.city} — {l.availableUnits} {fr ? 'unité(s)' : 'وحدة'}</li>
            ))}
            {lowStock.length === 0 && <li className="opacity-70">{fr ? 'Aucune alerte.' : 'لا تنبيهات.'}</li>}
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold mb-1">
            {fr ? `2. Détection d'anomalies — « À vérifier » (${anomalies.length})` : `2. كشف الشذوذ (${anomalies.length})`}
          </p>
          <ul className="text-xs space-y-0.5">
            {anomalies.slice(0, 6).map((a) => (
              <li key={a.bookingId}>
                {a.referenceCode ?? a.bookingId} — {a.fullName} — {a.amountMad} MAD — {a.reasons.join(', ')}
              </li>
            ))}
            {anomalies.length === 0 && <li className="opacity-70">{fr ? 'Aucune anomalie.' : 'لا شذوذ.'}</li>}
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold mb-1">{fr ? '3. Rapport hebdomadaire' : '3. التقرير الأسبوعي'}</p>
          <pre className="text-[11px] whitespace-pre-wrap rounded-[10px] bg-[#102c40]/6 dark:bg-white/8 p-2 max-h-48 overflow-auto">{report}</pre>
          <button
            type="button"
            className={`${btn} mt-2`}
            onClick={() => {
              void navigator.clipboard?.writeText(report).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              });
            }}
          >
            {copied ? '✓' : fr ? 'Copier le rapport' : 'نسخ التقرير'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={exportBookings}><Download className="w-4 h-4" /> CSV {fr ? 'réservations' : 'الحجوزات'}</button>
        <button type="button" className={btn} onClick={exportEquipment}><Download className="w-4 h-4" /> CSV {fr ? 'annonces' : 'الإعلانات'}</button>
        <button type="button" className={btn} onClick={exportUsers}><Download className="w-4 h-4" /> CSV {fr ? 'utilisateurs' : 'المستخدمين'}</button>
      </div>
    </section>
  );
}
