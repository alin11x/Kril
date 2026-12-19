export interface CityCoordinates {
  lat: number;
  lng: number;
}

function normalizeCityKey(city: string): string {
  return city
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

const RAW_CITY_COORDINATES: Record<string, CityCoordinates> = {
  casablanca: { lat: 33.5731, lng: -7.5898 },
  rabat: { lat: 34.0209, lng: -6.8416 },
  sale: { lat: 34.0531, lng: -6.7985 },
  temara: { lat: 33.9277, lng: -6.9065 },
  kenitra: { lat: 34.261, lng: -6.5802 },
  mohammedia: { lat: 33.6861, lng: -7.3829 },
  tanger: { lat: 35.7595, lng: -5.834 },
  tangier: { lat: 35.7595, lng: -5.834 },
  tetouan: { lat: 35.5785, lng: -5.3684 },
  martil: { lat: 35.6166, lng: -5.2752 },
  fnideq: { lat: 35.8491, lng: -5.3575 },
  "m'diq": { lat: 35.6858, lng: -5.3253 },
  mdiq: { lat: 35.6858, lng: -5.3253 },
  'm diq': { lat: 35.6858, lng: -5.3253 },
  chefchaouen: { lat: 35.1714, lng: -5.2697 },
  larache: { lat: 35.1932, lng: -6.1557 },
  'ksar el kebir': { lat: 35.0017, lng: -5.9038 },
  'al hoceima': { lat: 35.2517, lng: -3.9372 },
  nador: { lat: 35.1681, lng: -2.9335 },
  oujda: { lat: 34.6814, lng: -1.9086 },
  berkane: { lat: 34.92, lng: -2.32 },
  fes: { lat: 34.0181, lng: -5.0078 },
  fez: { lat: 34.0181, lng: -5.0078 },
  meknes: { lat: 33.8935, lng: -5.5473 },
  taza: { lat: 34.2133, lng: -4.0103 },
  ifrane: { lat: 33.5228, lng: -5.111 },
  khenifra: { lat: 32.9394, lng: -5.6686 },
  'beni mellal': { lat: 32.3373, lng: -6.3498 },
  khouribga: { lat: 32.8811, lng: -6.9063 },
  settat: { lat: 33.001, lng: -7.6166 },
  berrechid: { lat: 33.2655, lng: -7.5875 },
  'el jadida': { lat: 33.2316, lng: -8.5007 },
  safi: { lat: 32.2994, lng: -9.2372 },
  marrakech: { lat: 31.6295, lng: -7.9811 },
  essaouira: { lat: 31.5085, lng: -9.7595 },
  agadir: { lat: 30.4278, lng: -9.5981 },
  inezgane: { lat: 30.3554, lng: -9.5364 },
  taroudant: { lat: 30.4703, lng: -8.877 },
  tiznit: { lat: 29.6974, lng: -9.7316 },
  guelmim: { lat: 28.987, lng: -10.0574 },
  'tan tan': { lat: 28.438, lng: -11.1032 },
  laayoune: { lat: 27.1253, lng: -13.1625 },
  dakhla: { lat: 23.6848, lng: -15.958 },
  ouarzazate: { lat: 30.9335, lng: -6.937 },
  errachidia: { lat: 31.9314, lng: -4.4266 },
  midelt: { lat: 32.6852, lng: -4.7451 },
  zagora: { lat: 30.3324, lng: -5.8384 },
};

export function resolveCityCoordinates(city: string): CityCoordinates | null {
  const key = normalizeCityKey(city);
  if (!key) return null;
  if (RAW_CITY_COORDINATES[key]) return RAW_CITY_COORDINATES[key];
  for (const [k, coords] of Object.entries(RAW_CITY_COORDINATES)) {
    if (key.includes(k) || k.includes(key)) {
      return coords;
    }
  }
  return null;
}

export function haversineDistanceKm(
  a: CityCoordinates,
  b: CityCoordinates
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}
