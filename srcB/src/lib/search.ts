import type { EquipmentItem } from '../types';

/**
 * Normalizes French, ASCII, and Arabic text for accent-insensitive search:
 * - Strips Latin combining diacritics (é -> e, à -> a, ç -> c)
 * - Normalizes Arabic letters (أ/إ/آ -> ا, ة -> ه, ى -> ي, strips harakat)
 * - Lowercases and collapses whitespace
 */
export function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u0640\u064b-\u065f\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Bidirectional French <-> Darija (Latin + Arabic script) equipment aliases.
 * Each sub-array is a semantic cluster: matching any term expands to siblings.
 */
const SYNONYM_CLUSTERS: string[][] = [
  [
    'camera',
    'kamira',
    'camra',
    'cmaera',
    'appareil photo',
    'boitier',
    'photo',
    'photographie',
    'sony',
    'سوني',
    'canon',
    'fujifilm',
    'taswir',
    'foto',
    'كاميرا',
    'التصوير',
    'تصوير',
    'كاميرة',
  ],
  ['objectif', 'lens', 'zoom', 'optique', '3adassa', 'عدسة', 'عدسه'],
  ['drone', 'dron', 'mavic', 'dji', 'درون', 'طائرة'],
  [
    'stabilisateur',
    'gimbal',
    'rs4',
    'trepied',
    'tripi',
    'video',
    'فيديو',
    'تثبيت',
    'سطابيليزاتور',
    'جيمبال',
  ],
  [
    'perceuse',
    'perforateur',
    'perfourateur',
    'visseuse',
    'marteau',
    'bosch',
    'بوش',
    'makita',
    'dewalt',
    'hilti',
    'bricolage',
    'chantier',
    'chanti',
    'outil',
    'outils',
    'chniyour',
    'chnior',
    'chignole',
    'ferma',
    'mitqab',
    'drill',
    'شنيور',
    'مثقاب',
    'فيرما',
    'مخرز',
    'بريكولاج',
    'أدوات',
    'ادوات',
  ],
  ['laser', 'lizer', 'niveau', 'mizan', 'ليزر', 'ميزان'],
  [
    'ecoflow',
    'station',
    'ma7atta',
    'batterie',
    'batri',
    'baterie',
    'energie',
    'solaire',
    'generateur',
    'chargeur',
    'charjor',
    'électronique',
    'electronique',
    'طاقة',
    'طاقه',
    'بطارية',
    'بطاريه',
    'شاحن',
    'شارجور',
    'باتري',
  ],
  [
    'tente',
    'tent',
    'camping',
    'takhyim',
    'bivouac',
    'randonnee',
    'rando',
    'trek',
    'couchage',
    'lanterne',
    'bula',
    'fanous',
    'rechaud',
    'khima',
    'khayma',
    'kheima',
    '9itoun',
    'خيمة',
    'خيمه',
    'قيطون',
    'تخييم',
    'كيمبينغ',
  ],
  [
    'sono',
    'enceinte',
    'speaker',
    'hawt-parleur',
    'baf',
    'boufle',
    'jbl',
    'son',
    'audio',
    'micro',
    'mikro',
    'dj',
    'lumiere',
    'eclairage',
    'projecteur',
    'evenement',
    'fete',
    '7afla',
    'mariage',
    '3ers',
    'مكبر صوت',
    'صونو',
    'بوفل',
    'ميكرو',
    'حفلة',
    'عرس',
    'إضاءة',
    'اضاءة',
  ],
  ['casablanca', 'casa', 'kaza', 'kazablanka', 'الدار البيضاء', 'كازا'],
  ['rabat', 'rbat', 'rbatt', 'الرباط'],
  ['marrakech', 'marakch', 'marrakesh', 'kech', 'مراكش'],
  ['tanger', 'tanja', 'tangier', 'طنجة', 'طنجه'],
  ['fes', 'fez', 'fas', 'فاس'],
  ['agadir', 'akadir', 'agadr', 'أكادير', 'اكادير'],
  ['tetouan', 'titouan', 'tetwan', 'تطوان'],
  ['oujda', 'wejda', 'وجدة', 'وجده'],
  ['meknes', 'maknas', 'mknes', 'مكناس'],
  ['essaouira', 'swira', 'souira', 'الصويرة', 'الصويره'],
  ['chefchaouen', 'chaouen', 'chafchawen', 'شفشاون'],
  ['kenitra', '9nitra', 'qnitra', 'القنيطرة', 'القنيطره'],
  ['mohammedia', 'm7amdiya', 'fedala', 'المحمدية', 'المحمديه'],
  ['sale', 'sla', 'سلا'],
  ['ouarzazate', 'warzazat', 'ورزازات'],
  ['ifrane', 'ifran', 'إفران', 'افران'],
];

const NORMALIZED_CLUSTERS = SYNONYM_CLUSTERS.map((cluster) =>
  cluster.map(normalizeSearchText).filter(Boolean)
);

export function expandQueryToken(rawToken: string): string[] {
  const token = normalizeSearchText(rawToken);
  if (!token) return [];
  const terms = new Set<string>([token]);

  if (token.length >= 2) {
    for (const cluster of NORMALIZED_CLUSTERS) {
      const hit = cluster.some(
        (entry) =>
          entry === token ||
          entry.includes(token) ||
          (token.length >= 3 && token.includes(entry))
      );
      if (hit) {
        for (const entry of cluster) {
          terms.add(entry);
        }
      }
    }
  }

  return Array.from(terms);
}

export function buildEquipmentSearchHaystack(item: EquipmentItem): string {
  return normalizeSearchText(
    [
      item.title,
      item.titleDarija,
      item.description,
      item.descriptionDarija,
      item.city,
      item.category,
      item.condition,
      item.conditionDarija,
      item.ownerName,
      ...(item.specs ?? []),
      ...(item.specsDarija ?? []),
    ]
      .filter(Boolean)
      .join(' ')
  );
}

export function matchesEquipmentSearch(
  item: EquipmentItem,
  rawQuery: string
): boolean {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) return true;

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) return true;

  const haystack = buildEquipmentSearchHaystack(item);

  return tokens.every((token) => {
    if (haystack.includes(token)) return true;
    const expanded = expandQueryToken(token);
    return expanded.some((syn) => haystack.includes(syn));
  });
}
