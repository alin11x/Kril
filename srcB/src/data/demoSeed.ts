import { addDaysToIsoDate, computeEndDate } from '../lib/dates';
import { calculateBookingPricing } from '../lib/pricing';
import type {
  Booking,
  BookingStatus,
  CategoryId,
  ChatMessage,
  DisputeRecord,
  EquipmentItem,
  PaymentMethod,
  PaymentStatus,
  CautionStatus,
  ReportRecord,
  Review,
  StatusHistoryEntry,
} from '../types';

/**
 * Deterministic demo dataset (same input => same output).
 * Everything carries `seed: true` so it can be removed with one click.
 *
 * Volumes: 40 listings, 8 owners, 15 renters, 90 bookings (60 completed),
 * ~55 reviews (one per completed booking at most, as the rules require),
 * chats on 12 bookings, 8 reports and 7 disputes.
 */

export interface DemoSeedOptions {
  /** Real Firebase uid of demo.renter@kril.demo when that account already exists. */
  demoRenterUid?: string;
  /** Real Firebase uid of demo.owner@kril.demo when that account already exists. */
  demoOwnerUid?: string;
  /** Fixed clock for tests. */
  now?: Date;
}

export interface DemoSeedPlan {
  equipment: EquipmentItem[];
  bookings: Booking[];
  reviews: Review[];
  chatMessages: ChatMessage[];
  reports: ReportRecord[];
  disputes: DisputeRecord[];
  cities: string[];
}

export const DEMO_SEED_VERSION = 1;
export const DEMO_CHAT_MESSAGE_ID_PREFIX = 'seed_msg_';
export const DEMO_MAX_CHAT_MESSAGES_PER_BOOKING = 8;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Template = [
  fr: string,
  ar: string,
  price: number,
  caution: number,
  specFr: string,
  specAr: string,
];

const CATEGORY_ORDER: CategoryId[] = [
  'Photography equipment',
  'DIY and construction tools',
  'Electronics',
  'Camping equipment',
  'Event equipment',
];

const TEMPLATES: Record<CategoryId, Template[]> = {
  'Photography equipment': [
    ['Canon EOS R6 Mark II + RF 24-105 mm', 'كاميرا Canon EOS R6 II + عدسة 24-105', 420, 5500, 'Plein format 24 MP, vidéo 4K 60p', 'فول فريم 24 ميغابكسل وفيديو 4K'],
    ['Nikon Z6 III + Z 24-120 mm', 'كاميرا Nikon Z6 III + عدسة 24-120', 400, 5200, 'Viseur électronique, double slot', 'فيزور إلكتروني وخانتين للذاكرة'],
    ['Objectif Sigma 85 mm f/1.4 Art', 'عدسة Sigma 85mm f/1.4', 160, 2500, 'Portrait lumineux, bokeh crémeux', 'مثالية للبورتريه وخلفية ناعمة'],
    ['Drone DJI Mini 4 Pro Fly More', 'درون DJI Mini 4 Pro', 300, 4000, 'Moins de 250 g, 3 batteries', 'أقل من 250 غرام و3 بطاريات'],
    ['Stabilisateur Zhiyun Crane 3S', 'ستابيليزاتور Zhiyun Crane 3S', 180, 2500, 'Charge jusqu\'à 6,5 kg', 'يتحمل حتى 6.5 كيلو'],
    ['Kit éclairage Godox 2 têtes + softbox', 'كيت إضاءة Godox بضوءين وسوفتبوكس', 220, 3000, '2 flashs 400 Ws, déclencheur radio', 'فلاشين 400 واط وجهاز تحكم لاسلكي'],
    ['Trépied vidéo Manfrotto rotule fluide', 'ترايبود Manfrotto للفيديو برأس سائل', 90, 1200, 'Charge 8 kg, hauteur 1,7 m', 'يتحمل 8 كيلو وعلو 1.7 متر'],
    ['GoPro Hero 12 + accessoires', 'GoPro Hero 12 مع الإكسسوارات', 110, 1800, 'Étanche 10 m, 5,3K', 'ضد الماء حتى 10 أمتار و5.3K'],
  ],
  'DIY and construction tools': [
    ['Perceuse-visseuse Bosch 18 V (2 batteries)', 'شنيور Bosch 18V مع بطاريتين', 70, 700, 'Couple 60 Nm, mallette incluse', 'عزم 60 نيوتن وحقيبة'],
    ['Perforateur SDS-plus Makita', 'مثقاب Makita SDS-plus', 90, 900, '3 modes, forets béton inclus', '3 أوضاع ومعاه سنون للبيطون'],
    ['Ponceuse excentrique Festool', 'ماكينة تنعيم Festool', 80, 1000, 'Aspiration intégrée', 'فيها شفاط للغبار'],
    ['Scie circulaire Dewalt 1800 W', 'منشار دائري Dewalt 1800W', 85, 900, 'Lame 190 mm, guide parallèle', 'شفرة 190 ملم ومعاه مسطرة'],
    ['Échafaudage roulant 4 m', 'سقالة متنقلة 4 أمتار', 150, 2000, 'Roues freinées, garde-corps', 'عجلات بفرامل وحواجز أمان'],
    ['Nettoyeur haute pression Kärcher K5', 'آلة تنظيف بالضغط Kärcher K5', 100, 1200, '145 bar, rallonge 8 m', 'ضغط 145 بار وخرطوم 8 أمتار'],
    ['Niveau laser croix Bosch GLL', 'ميزان ليزر Bosch GLL', 60, 800, 'Portée 15 m, trépied', 'مدى 15 متر ومعاه ترايبود'],
    ['Meuleuse d\'angle 125 mm', 'مطحنة زاوية 125 ملم', 55, 600, '1100 W, 3 disques inclus', '1100 واط و3 أقراص'],
  ],
  Electronics: [
    ['Vidéoprojecteur Epson Full HD 3600 lm', 'بروجيكتور Epson Full HD', 200, 2500, 'HDMI, écran 100 pouces offert', 'HDMI وشاشة 100 بوصة هدية'],
    ['Enceinte JBL PartyBox 710', 'سماعة JBL PartyBox 710', 180, 2200, '800 W, effets lumineux', '800 واط وأضواء ملونة'],
    ['MacBook Pro 14 pouces M3', 'MacBook Pro 14 بوصة M3', 350, 9000, '16 Go RAM, 512 Go SSD', 'رام 16 جيغا وSSD 512'],
    ['PlayStation 5 + 2 manettes', 'PlayStation 5 مع يدين', 150, 3500, '3 jeux inclus, câble HDMI', '3 ألعاب وكابل HDMI'],
    ['Moniteur 27 pouces 4K', 'شاشة 27 بوصة 4K', 120, 2500, 'IPS, USB-C 65 W', 'IPS وUSB-C بقوة 65 واط'],
    ['Micro Rode NT-USB + bras', 'ميكروفون Rode NT-USB مع دراع', 80, 1000, 'Filtre anti-pop inclus', 'ومعاه فلتر ضد الضوضاء'],
    ['Casque VR Meta Quest 3', 'نظارة VR Meta Quest 3', 170, 3500, 'Réalité mixte, 128 Go', 'واقع مختلط و128 جيغا'],
    ['Station d\'énergie EcoFlow 1000 Wh', 'محطة طاقة EcoFlow 1000Wh', 160, 3500, 'Sortie 1800 W, panneau USB-C', 'خرج 1800 واط ومخارج USB-C'],
  ],
  'Camping equipment': [
    ['Tente 4 places Quechua Arpenaz', 'خيمة 4 أماكن Quechua', 90, 800, 'Montage 5 min, étanche', 'تركيب في 5 دقائق وضد الماء'],
    ['Sac de couchage grand froid -5 °C', 'كيس نوم -5 درجات', 40, 300, 'Compressible, housse incluse', 'خفيف وقابل للضغط'],
    ['Réchaud à gaz + kit popote', 'ريشو غاز مع طقم طبخ', 45, 350, '2 casseroles, 2 cartouches', 'قدرين و2 قنينات غاز'],
    ['Glacière rigide 50 L', 'ثلاجة محمولة 50 لتر', 60, 500, 'Garde le froid 3 jours', 'كتحافظ على البرودة 3 أيام'],
    ['Kit table et 4 chaises pliantes', 'طبلة مع 4 كراسي قابلة للطي', 70, 600, 'Légers, sac de transport', 'خفاف وفيهم شنطة'],
    ['Lampe frontale + lanterne rechargeable', 'مصباح رأس مع فانوس قابل للشحن', 30, 250, '600 lumens, USB-C', '600 لومن وشحن USB-C'],
    ['Hamac double avec bâche', 'أرجوحة مزدوجة مع غطاء', 35, 250, 'Supporte 200 kg', 'كتحمل 200 كيلو'],
    ['Sac à dos de randonnée 60 L', 'حقيبة ظهر 60 لتر', 50, 500, 'Dorsal ventilé, housse pluie', 'ظهر مهوّى وغطاء للشتا'],
  ],
  'Event equipment': [
    ['Sono 2 enceintes 500 W + console', 'ساوند سيستم بسماعتين 500W وميكسر', 600, 5000, '2 micros inclus, pieds', 'ميكروين وحوامل'],
    ['Lot 20 chaises + 4 tables', '20 كرسي مع 4 طبلات', 350, 2500, 'Pliantes, livrables', 'قابلين للطي والتوصيل ممكن'],
    ['Tente de réception 5x5 m', 'خيمة حفلات 5x5 متر', 700, 4000, 'Parois latérales incluses', 'ومعاها الجوانب'],
    ['Machine à fumée + jeux de lumière', 'ماكينة دخان مع أضواء', 250, 2000, 'DMX, télécommande', 'DMX وريموت'],
    ['Photobooth avec imprimante', 'فوتوبوث مع طابعة', 900, 6000, 'Impressions illimitées 3 h', 'طباعة بلا حدود لـ3 ساعات'],
    ['Karaoké 2 micros sans fil', 'كاراوكي بميكروين لاسلكيين', 220, 1800, 'Écran et 5000 titres', 'شاشة و5000 أغنية'],
    ['Guirlandes LED 30 m', 'زينة LED بطول 30 متر', 120, 800, 'Blanc chaud, étanche', 'ضو دافئ وضد الماء'],
    ['Chauffage extérieur parasol', 'مدفأة خارجية', 200, 1500, 'Gaz, 12 kW', 'غاز بقوة 12 كيلوواط'],
  ],
};

const CATEGORY_IMAGE: Record<CategoryId, string> = {
  'Photography equipment': '/src/assets/images/item_cinema_camera_1797086768234.webp',
  'DIY and construction tools': '/src/assets/images/item_cordless_drill_1797086771045.webp',
  Electronics: '/src/assets/images/item_power_station_1797086768886.webp',
  'Camping equipment': '/src/assets/images/item_camping_tent_1797086770336.webp',
  'Event equipment': '/src/assets/images/item_event_sound_1797086772396.webp',
};

const CONDITIONS: Array<[string, string]> = [
  ['Comme neuf', 'شبه جديد'],
  ['Excellent état', 'حالة ممتازة'],
  ['Bon état', 'حالة جيدة'],
];

interface SeedPerson {
  uid: string;
  name: string;
  city: string;
}

const OWNER_BASE: Array<{ name: string; city: string }> = [
  { name: 'Demo Propriétaire', city: 'Rabat' },
  { name: 'Karim Slaoui', city: 'Casablanca' },
  { name: 'Nadia Benslimane', city: 'Marrakech' },
  { name: 'Amine Belkhayat', city: 'Fès' },
  { name: 'Laila Mernissi', city: 'Tanger' },
  { name: 'Soufiane Rahmouni', city: 'Agadir' },
  { name: 'Hajar Naciri', city: 'Meknès' },
  { name: 'Tarik Zniber', city: 'Oujda' },
];

const RENTER_BASE: Array<{ name: string; city: string }> = [
  { name: 'Demo Locataire', city: 'Casablanca' },
  { name: 'Salma El Idrissi', city: 'Rabat' },
  { name: 'Omar Tazi', city: 'Casablanca' },
  { name: 'Imane Bennani', city: 'Marrakech' },
  { name: 'Hamza Alaoui', city: 'Fès' },
  { name: 'Sara Berrada', city: 'Tanger' },
  { name: 'Yassine Chraibi', city: 'Agadir' },
  { name: 'Khadija Lahlou', city: 'Kénitra' },
  { name: 'Anas Fassi', city: 'Meknès' },
  { name: 'Meryem Squalli', city: 'Tétouan' },
  { name: 'Reda Kettani', city: 'El Jadida' },
  { name: 'Houda Benjelloun', city: 'Casablanca' },
  { name: 'Ilyas Amrani', city: 'Essaouira' },
  { name: 'Zineb Ouazzani', city: 'Rabat' },
  { name: 'Mehdi Cherkaoui', city: 'Oujda' },
];

const EXTRA_CITIES = ['Kénitra', 'Tétouan', 'Essaouira', 'El Jadida'];

const REVIEW_COMMENTS_FR = [
  'Matériel impeccable et propriétaire très sympa, je recommande.',
  'Conforme à l\'annonce, remise en main propre rapide.',
  'Très bon rapport qualité prix, tout fonctionnait parfaitement.',
  'Communication facile, la caution a été restituée tout de suite.',
  'Propre et bien emballé, parfait pour mon week-end.',
  'Un peu en retard au rendez-vous mais matériel au top.',
  'Je referai appel à lui sans hésiter.',
  'Bon état général, quelques rayures légères mais rien de grave.',
  'Excellent contact, il m\'a même expliqué comment l\'utiliser.',
  'Service sérieux, merci KriL.',
];

const REVIEW_COMMENTS_AR = [
  'ماتريال نقي وصاحبو ولد ناس، كننصح به.',
  'كيف الإعلان بالضبط والتسليم كان سريع.',
  'ثمن مناسب وكلشي خدام مزيان.',
  'التواصل ساهل والضمانة رجعات فالحين.',
  'نظيف ومغلف مزيان، ناضي لنهاية الأسبوع.',
  'تأخر شوية فالموعد ولكن المعدات ممتازة.',
  'غادي نعاود نكري عندو بلا تردد.',
  'حالة مزيانة، غير شي خدوش خفيفة.',
  'تعامل راقي، حتى شرح لي كيفاش نستعملو.',
  'خدمة محترمة، شكرا كريل.',
];

const REPORT_REASONS: Array<[ReportRecord['targetType'], string, string]> = [
  ['listing', 'Annonce suspecte: le prix semble incohérent avec le matériel.', 'open'],
  ['listing', 'Photos qui ne correspondent pas au matériel décrit.', 'open'],
  ['user', 'Utilisateur injoignable après confirmation de la réservation.', 'open'],
  ['review', 'Avis qui contient des propos déplacés.', 'resolved'],
  ['listing', 'Description copiée depuis une autre annonce.', 'dismissed'],
  ['user', 'Demande de paiement hors plateforme.', 'resolved'],
  ['listing', 'Matériel déjà loué mais toujours affiché disponible.', 'open'],
  ['review', 'Avis qui semble écrit par le propriétaire lui-même.', 'dismissed'],
];

const DISPUTE_CASES: Array<[string, string, DisputeRecord['status']]> = [
  ['Matériel rendu avec un accessoire manquant', 'Le chargeur de la batterie n\'a pas été rendu. Le propriétaire demande de retenir une partie de la caution.', 'open'],
  ['Matériel non conforme à l\'annonce', 'L\'objectif fourni n\'était pas celui annoncé. Photos jointes dans le chat.', 'under_review'],
  ['Retard de restitution de 2 jours', 'Le matériel est revenu avec 2 jours de retard sans prévenir.', 'resolved_owner'],
  ['Rayure sur le boîtier', 'Une rayure est apparue pendant la location, le locataire conteste.', 'resolved_renter'],
  ['Rendez-vous non respecté', 'Le propriétaire n\'est pas venu à l\'heure convenue.', 'closed'],
  ['Caution non restituée', 'La caution n\'a pas été rendue 5 jours après le retour.', 'under_review'],
  ['Batterie défectueuse', 'La batterie ne tenait pas la charge, demande de remboursement partiel.', 'open'],
];

const CHAT_FR: Array<[0 | 1, string]> = [
  [0, 'Bonjour, le matériel est-il toujours disponible aux dates demandées ?'],
  [1, 'Bonjour, oui aucun souci. On peut se retrouver au centre-ville.'],
  [0, 'Parfait, 17 h ça vous va ?'],
  [1, 'Très bien, à tout à l\'heure.'],
];

const CHAT_AR: Array<[0 | 1, string]> = [
  [0, 'السلام، واش الماتريال مازال متوفر فهاد التواريخ؟'],
  [1, 'وعليكم السلام، آه كاين، ما كاين مشكل.'],
  [0, 'مزيان، نتلاقاو على 5 ديال العشية؟'],
  [1, 'واخا، نتلاقاو هنا. بسلامة.'],
];

function pad(n: number, size = 2): string {
  return String(n).padStart(size, '0');
}

function toDateOnly(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

function weightedRating(rng: () => number): number {
  const r = rng();
  if (r < 0.55) return 5;
  if (r < 0.85) return 4;
  if (r < 0.95) return 3;
  if (r < 0.98) return 2;
  return 1;
}

function roundTo5(n: number): number {
  return Math.max(5, Math.round(n / 5) * 5);
}

const STATUS_PATH: BookingStatus[] = [
  'En attente',
  'Confirmée',
  'En cours (remise faite)',
  'Terminée',
];

function buildStatusHistory(
  status: BookingStatus,
  createdAtMs: number,
  renterUid: string,
  ownerUid: string
): StatusHistoryEntry[] {
  const step = 6 * 3600 * 1000;
  const at = (n: number) => new Date(createdAtMs + n * step).toISOString();
  if (status === 'Refusée') {
    return [
      { status: 'En attente', at: at(0), byUid: renterUid },
      { status: 'Refusée', at: at(1), byUid: ownerUid, note: 'Indisponible à ces dates' },
    ];
  }
  if (status === 'Annulée') {
    return [
      { status: 'En attente', at: at(0), byUid: renterUid },
      { status: 'Annulée', at: at(1), byUid: renterUid, note: 'Changement de programme' },
    ];
  }
  if (status === 'À vérifier') {
    return [
      { status: 'En attente', at: at(0), byUid: renterUid },
      { status: 'Confirmée', at: at(1), byUid: ownerUid },
      { status: 'En cours (remise faite)', at: at(2), byUid: ownerUid },
      { status: 'À vérifier', at: at(3), byUid: renterUid },
    ];
  }
  const idx = STATUS_PATH.indexOf(status);
  return STATUS_PATH.slice(0, Math.max(1, idx + 1)).map((s, i) => ({
    status: s,
    at: at(i),
    byUid: i === 0 ? renterUid : ownerUid,
  }));
}

function cautionFor(status: BookingStatus): CautionStatus {
  if (status === 'Terminée') return 'restituée';
  if (status === 'En cours (remise faite)' || status === 'À vérifier') return 'perçue';
  return 'non_perçue';
}

export function buildDemoSeedPlan(options: DemoSeedOptions = {}): DemoSeedPlan {
  const now = options.now ?? new Date();
  const rng = mulberry32(20261217);
  const DAY = 24 * 3600 * 1000;

  const owners: SeedPerson[] = OWNER_BASE.map((o, i) => ({
    uid: i === 0 && options.demoOwnerUid ? options.demoOwnerUid : `seed-owner-${i + 1}`,
    name: o.name,
    city: o.city,
  }));
  const renters: SeedPerson[] = RENTER_BASE.map((r, i) => ({
    uid: i === 0 && options.demoRenterUid ? options.demoRenterUid : `seed-renter-${i + 1}`,
    name: r.name,
    city: r.city,
  }));

  // ---- Equipment (40) ----
  const equipment: EquipmentItem[] = [];
  for (let i = 0; i < 40; i++) {
    const category = CATEGORY_ORDER[i % 5];
    const tpl = TEMPLATES[category][Math.floor(i / 5)];
    const [fr, ar, basePrice, baseCaution, specFr, specAr] = tpl;
    const owner = i < 6 ? owners[0] : owners[i % owners.length];
    const city =
      i < 6 || rng() < 0.7 ? owner.city : pick(EXTRA_CITIES, rng);
    const [condFr, condAr] = pick(CONDITIONS, rng);
    const factor = 0.92 + rng() * 0.2;
    const units = category === 'Event equipment' ? 1 + Math.floor(rng() * 4) : 1 + Math.floor(rng() * 3);
    const createdAt = new Date(now.getTime() - (30 + rng() * 300) * DAY).toISOString();
    equipment.push({
      id: `seed-eq-${pad(i + 1, 3)}`,
      title: fr,
      titleDarija: ar,
      category,
      city,
      dailyPriceMad: roundTo5(basePrice * factor),
      cautionMad: roundTo5(baseCaution * factor),
      availableUnits: units,
      condition: condFr,
      conditionDarija: condAr,
      ownerId: owner.uid,
      ownerName: owner.name,
      ownerVerified: i % 3 !== 2,
      description: `${fr}, ${condFr.toLowerCase()}. Matériel entretenu et testé avant chaque location. Remise en main propre à ${city}, accessoires inclus. Caution restituée au retour du matériel.`,
      descriptionDarija: `${ar}، ${condAr}. معدات مصاينة ومجرّبة قبل كل كراء. التسليم يد فيد فـ ${city} مع الإكسسوارات. الضمانة كترجع ملي كيتردّ الماتريال.`,
      specs: [specFr, 'Testé avant chaque location', 'Accessoires inclus'],
      specsDarija: [specAr, 'مجرّب قبل كل كراء', 'الإكسسوارات مشمولة'],
      imageUrl: CATEGORY_IMAGE[category],
      imageUrls: [CATEGORY_IMAGE[category]],
      photoCount: 1,
      isPaused: false,
      viewCount: 20 + Math.floor(rng() * 380),
      seed: true,
      createdAt,
      updatedAt: createdAt,
    });
  }

  // ---- Bookings (90) ----
  const pool: BookingStatus[] = [
    ...Array<BookingStatus>(60).fill('Terminée'),
    ...Array<BookingStatus>(10).fill('Confirmée'),
    ...Array<BookingStatus>(6).fill('En cours (remise faite)'),
    ...Array<BookingStatus>(8).fill('En attente'),
    'Refusée',
    'Refusée',
    'Annulée',
    'Annulée',
    'Annulée',
    'À vérifier',
  ];
  const fixed: BookingStatus[] = ['En attente', 'Confirmée', 'Terminée', 'Terminée'];
  const rest = pool.slice();
  for (const f of fixed) {
    const idx = rest.indexOf(f);
    if (idx >= 0) rest.splice(idx, 1);
  }
  const statuses = [...fixed, ...shuffle(rest, rng)];

  const bookings: Booking[] = [];
  const noReviewBookingIds = new Set<string>(['seed-bk-003']);

  statuses.forEach((status, i) => {
    const eq = i < 4 ? equipment[i] : equipment[Math.floor(rng() * equipment.length)];
    const renter = i < 4 ? renters[0] : renters[1 + Math.floor(rng() * (renters.length - 1))];
    const ownerUid = eq.ownerId ?? owners[0].uid;
    const rentalDays = status === 'En cours (remise faite)' ? 3 + Math.floor(rng() * 4) : 1 + Math.floor(rng() * 7);

    let startOffset: number;
    switch (status) {
      case 'Terminée':
        startOffset = -(rentalDays + 5 + Math.floor(rng() * 170));
        break;
      case 'Confirmée':
        startOffset = 2 + Math.floor(rng() * 28);
        break;
      case 'En cours (remise faite)':
        startOffset = -(1 + Math.floor(rng() * 2));
        break;
      case 'En attente':
        startOffset = 3 + Math.floor(rng() * 25);
        break;
      case 'À vérifier':
        startOffset = -(rentalDays + 3 + Math.floor(rng() * 10));
        break;
      default:
        startOffset = -10 + Math.floor(rng() * 25);
    }
    const startDate = addDaysToIsoDate(toDateOnly(now), startOffset);
    const endDate = computeEndDate(startDate, rentalDays);
    const createdAtMs = Math.min(
      now.getTime() - 3600 * 1000,
      new Date(`${startDate}T09:00:00Z`).getTime() - (2 + Math.floor(rng() * 8)) * DAY
    );
    const pricing = calculateBookingPricing(
      [
        {
          equipmentId: eq.id,
          title: eq.title,
          quantity: 1,
          dailyPriceMad: eq.dailyPriceMad,
          cautionMad: eq.cautionMad,
        },
      ],
      rentalDays
    );
    const useCard = rng() < 0.35 && status !== 'Refusée';
    const paymentMethod: PaymentMethod = useCard ? 'demo_card' : 'cash';
    const paymentStatus: PaymentStatus = useCard
      ? status === 'Annulée'
        ? 'refunded_demo'
        : 'paid_demo'
      : 'unpaid';
    const history = buildStatusHistory(status, createdAtMs, renter.uid, ownerUid);
    const lastAt = history[history.length - 1].at;
    const id = `seed-bk-${pad(i + 1, 3)}`;
    const confirmedEntry = history.find((h) => h.status === 'Confirmée');

    bookings.push({
      id,
      referenceCode: `KRL-${startDate.slice(2, 4)}${startDate.slice(5, 7)}-${pad(i + 1, 4)}`,
      customerUid: renter.uid,
      userId: renter.uid,
      userEmail: `${renter.name.toLowerCase().replace(/[^a-z]+/g, '.')}@kril.demo`,
      ownerIds: [ownerUid],
      createdAt: new Date(createdAtMs).toISOString(),
      updatedAt: lastAt,
      fullName: renter.name,
      phone: `0500000${pad(i + 1, 3)}`,
      city: renter.city,
      startDate,
      endDate,
      rentalDays,
      items: pricing.lines,
      rawSubtotalMad: pricing.rawSubtotalMad,
      discountPercent: pricing.discountPercent,
      discountMad: pricing.discountMad,
      rentalSubtotalMad: pricing.rentalSubtotalMad,
      totalCautionMad: pricing.totalCautionMad,
      status,
      statusHistory: history,
      cautionStatus: cautionFor(status),
      paymentMethod,
      paymentStatus,
      ...(useCard ? { paymentProvider: 'demo_gateway', paymentLast4: '4242' } : {}),
      ...(confirmedEntry ? { ownerConfirmedAt: confirmedEntry.at } : {}),
      ...(status === 'Annulée'
        ? { cancelledBy: renter.uid, cancelReason: 'Changement de programme' }
        : {}),
      seed: true,
    });
  });

  // ---- Reviews (one per completed booking at most) ----
  const reviews: Review[] = [];
  for (const b of bookings) {
    if (b.status !== 'Terminée' || noReviewBookingIds.has(b.id)) continue;
    if (b.id !== 'seed-bk-004' && rng() < 0.07) continue;
    const eq = equipment.find((e) => e.id === b.items[0].equipmentId);
    if (!eq || !b.customerUid) continue;
    const useArabic = rng() < 0.4;
    const idx = Math.floor(rng() * REVIEW_COMMENTS_FR.length);
    const itemRating = b.id === 'seed-bk-004' ? 5 : weightedRating(rng);
    const lastAt = b.statusHistory?.[b.statusHistory.length - 1]?.at ?? b.createdAt;
    reviews.push({
      id: `${b.id}_${b.customerUid}`,
      bookingId: b.id,
      equipmentId: eq.id,
      equipmentTitle: eq.title,
      ownerId: eq.ownerId ?? owners[0].uid,
      ownerName: eq.ownerName,
      authorUid: b.customerUid,
      authorName: b.fullName,
      authorCity: b.city,
      itemRating,
      ownerRating: Math.min(5, Math.max(1, itemRating + (rng() < 0.2 ? -1 : 0))),
      comment: useArabic ? REVIEW_COMMENTS_AR[idx] : REVIEW_COMMENTS_FR[idx],
      createdAt: new Date(new Date(lastAt).getTime() + (1 + rng() * 2) * DAY).toISOString(),
      seed: true,
    });
  }

  // Aggregate rating per listing
  const agg = new Map<string, { sum: number; count: number }>();
  for (const r of reviews) {
    const cur = agg.get(r.equipmentId) ?? { sum: 0, count: 0 };
    cur.sum += r.itemRating;
    cur.count += 1;
    agg.set(r.equipmentId, cur);
  }
  for (const eq of equipment) {
    const a = agg.get(eq.id);
    if (a && a.count > 0) {
      eq.averageRating = Math.round((a.sum / a.count) * 10) / 10;
      eq.reviewCount = a.count;
    } else {
      eq.averageRating = 0;
      eq.reviewCount = 0;
    }
  }

  // ---- Chats (12 bookings) ----
  const chatCandidates = bookings.filter((b) =>
    ['Confirmée', 'En cours (remise faite)', 'Terminée'].includes(b.status)
  );
  const chatBookings = [
    bookings[1],
    bookings[2],
    ...shuffle(
      chatCandidates.filter((b) => b.id !== 'seed-bk-002' && b.id !== 'seed-bk-003'),
      rng
    ).slice(0, 10),
  ];
  const chatMessages: ChatMessage[] = [];
  chatBookings.forEach((b, bi) => {
    const script = bi % 3 === 0 ? CHAT_AR : CHAT_FR;
    const ownerUid = b.ownerIds?.[0] ?? owners[0].uid;
    const ownerName = equipment.find((e) => e.id === b.items[0].equipmentId)?.ownerName ?? 'Propriétaire';
    script.forEach(([who, text], mi) => {
      chatMessages.push({
        id: `${DEMO_CHAT_MESSAGE_ID_PREFIX}${b.id}_${mi}`,
        bookingId: b.id,
        senderUid: who === 0 ? (b.customerUid ?? '') : ownerUid,
        senderName: who === 0 ? b.fullName : ownerName,
        text,
        createdAt: new Date(new Date(b.createdAt).getTime() + (mi + 1) * 17 * 60 * 1000).toISOString(),
        seed: true,
      });
    });
  });

  // ---- Reports (8) ----
  const reports: ReportRecord[] = REPORT_REASONS.map(([targetType, reason, status], i) => {
    const target =
      targetType === 'listing'
        ? equipment[(i * 5 + 3) % equipment.length].id
        : targetType === 'user'
          ? owners[1 + (i % (owners.length - 1))].uid
          : (reviews[i % Math.max(1, reviews.length)]?.id ?? 'seed-review');
    return {
      id: `seed-rep-${pad(i + 1)}`,
      reporterUid: renters[1 + (i % (renters.length - 1))].uid,
      targetType,
      targetId: target,
      reason,
      status: status as ReportRecord['status'],
      createdAt: new Date(now.getTime() - (i + 1) * 2 * DAY).toISOString(),
      seed: true,
    };
  });

  // ---- Disputes (7) ----
  const disputeBookings = [
    ...bookings.filter((b) => b.status === 'À vérifier'),
    ...bookings.filter((b) => b.status === 'Terminée' && b.id !== 'seed-bk-003' && b.id !== 'seed-bk-004'),
  ];
  const disputes: DisputeRecord[] = DISPUTE_CASES.map(([reason, details, status], i) => {
    const b = disputeBookings[i * 3] ?? disputeBookings[i];
    const ownerUid = b.ownerIds?.[0] ?? owners[0].uid;
    return {
      id: `seed-disp-${pad(i + 1)}`,
      bookingId: b.id,
      openedByUid: i % 2 === 0 ? ownerUid : (b.customerUid ?? ownerUid),
      participantUids: Array.from(new Set([b.customerUid ?? '', ownerUid].filter(Boolean))),
      reason,
      details,
      status,
      createdAt: new Date(now.getTime() - (i + 2) * 3 * DAY).toISOString(),
      seed: true,
    };
  });

  const cities = Array.from(new Set([...equipment.map((e) => e.city), ...renters.map((r) => r.city)]));

  return { equipment, bookings, reviews, chatMessages, reports, disputes, cities };
}

export function demoSeedCounts(plan: DemoSeedPlan): Record<string, number> {
  return {
    equipment: plan.equipment.length,
    bookings: plan.bookings.length,
    reviews: plan.reviews.length,
    chatMessages: plan.chatMessages.length,
    reports: plan.reports.length,
    disputes: plan.disputes.length,
    cities: plan.cities.length,
  };
}
