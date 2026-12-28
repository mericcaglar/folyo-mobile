import type { ImageRequireSource } from 'react-native';

export type CharacterGroup = 'hayvanlar' | 'yemek' | 'fantastik';
export type Character = { id: string; name: string; group: CharacterGroup; color: string };

/** Sıra atlasın sırasıdır (8 x 8, soldan sağa, yukarıdan aşağı). Araya ekleme yapma. */
export const CHARACTERS = [
  { id: 'kedi', name: 'Kedi', group: 'hayvanlar', color: '#5C6BFF' },
  { id: 'kopek', name: 'Köpek', group: 'hayvanlar', color: '#E08A2E' },
  { id: 'tavsan', name: 'Tavşan', group: 'hayvanlar', color: '#FF6F9C' },
  { id: 'panda', name: 'Panda', group: 'hayvanlar', color: '#2FBF83' },
  { id: 'ayi', name: 'Ayı', group: 'hayvanlar', color: '#C9703A' },
  { id: 'tilki', name: 'Tilki', group: 'hayvanlar', color: '#FF6A2B' },
  { id: 'koala', name: 'Koala', group: 'hayvanlar', color: '#5E8BB5' },
  { id: 'aslan', name: 'Aslan', group: 'hayvanlar', color: '#E09A1F' },
  { id: 'kaplan', name: 'Kaplan', group: 'hayvanlar', color: '#F0701E' },
  { id: 'maymun', name: 'Maymun', group: 'hayvanlar', color: '#B8683A' },
  { id: 'hamster', name: 'Hamster', group: 'hayvanlar', color: '#E8A03C' },
  { id: 'koyun', name: 'Koyun', group: 'hayvanlar', color: '#6FA8FF' },
  { id: 'civciv', name: 'Civciv', group: 'hayvanlar', color: '#F2B705' },
  { id: 'penguen', name: 'Penguen', group: 'hayvanlar', color: '#3E8BFF' },
  { id: 'kurbaga', name: 'Kurbağa', group: 'hayvanlar', color: '#4DB02C' },
  { id: 'domuz', name: 'Domuz', group: 'hayvanlar', color: '#FF6F91' },
  { id: 'inek', name: 'İnek', group: 'hayvanlar', color: '#4C9BE8' },
  { id: 'ahtapot', name: 'Ahtapot', group: 'hayvanlar', color: '#E0408F' },
  { id: 'horoz', name: 'Horoz', group: 'hayvanlar', color: '#E5333F' },
  { id: 'kopekbaligi', name: 'Köpek balığı', group: 'hayvanlar', color: '#2E8AC2' },
  { id: 'baykus', name: 'Baykuş', group: 'hayvanlar', color: '#A8713F' },
  { id: 'fil', name: 'Fil', group: 'hayvanlar', color: '#6F8BC0' },
  { id: 'ari', name: 'Arı', group: 'hayvanlar', color: '#F2B705' },
  { id: 'zebra', name: 'Zebra', group: 'hayvanlar', color: '#6E7280' },
  { id: 'kirpi', name: 'Kirpi', group: 'hayvanlar', color: '#A8744A' },
  { id: 'zurafa', name: 'Zürafa', group: 'hayvanlar', color: '#E8A52E' },
  { id: 'rakun', name: 'Rakun', group: 'hayvanlar', color: '#6A7488' },
  { id: 'kaplumbaga', name: 'Kaplumbağa', group: 'hayvanlar', color: '#6FAE3E' },
  { id: 'avokado', name: 'Avokado', group: 'yemek', color: '#7FA832' },
  { id: 'donut', name: 'Donut', group: 'yemek', color: '#F0559B' },
  { id: 'burger', name: 'Hamburger', group: 'yemek', color: '#E08A1E' },
  { id: 'pizza', name: 'Pizza', group: 'yemek', color: '#F09A1A' },
  { id: 'yumurta', name: 'Yumurta', group: 'yemek', color: '#F2A20C' },
  { id: 'simit', name: 'Simit', group: 'yemek', color: '#C26F28' },
  { id: 'cay', name: 'Çay', group: 'yemek', color: '#C93A1C' },
  { id: 'doner', name: 'Dürüm', group: 'yemek', color: '#C98A3A' },
  { id: 'limon', name: 'Limon', group: 'yemek', color: '#D9B80C' },
  { id: 'cilek', name: 'Çilek', group: 'yemek', color: '#E8283C' },
  { id: 'karpuz', name: 'Karpuz', group: 'yemek', color: '#F0405A' },
  { id: 'dondurma', name: 'Dondurma', group: 'yemek', color: '#F57FA8' },
  { id: 'elma', name: 'Elma', group: 'yemek', color: '#E63242' },
  { id: 'muz', name: 'Muz', group: 'yemek', color: '#E8BE1E' },
  { id: 'havuc', name: 'Havuç', group: 'yemek', color: '#F0802A' },
  { id: 'patates', name: 'Patates', group: 'yemek', color: '#E8323F' },
  { id: 'kurabiye', name: 'Kurabiye', group: 'yemek', color: '#C98A48' },
  { id: 'ananas', name: 'Ananas', group: 'yemek', color: '#E8A828' },
  { id: 'boba', name: 'Boba', group: 'yemek', color: '#C99468' },
  { id: 'mantar', name: 'Mantar', group: 'yemek', color: '#E63242' },
  { id: 'hayalet', name: 'Hayalet', group: 'fantastik', color: '#7C7CFF' },
  { id: 'unicorn', name: 'Tek boynuz', group: 'fantastik', color: '#B25CF0' },
  { id: 'ejderha', name: 'Ejderha', group: 'fantastik', color: '#22A66B' },
  { id: 'uzayli', name: 'Uzaylı', group: 'fantastik', color: '#58B82E' },
  { id: 'robot', name: 'Robot', group: 'fantastik', color: '#2CA8D9' },
  { id: 'kalp', name: 'Kalp', group: 'fantastik', color: '#F0203F' },
  { id: 'bulut', name: 'Bulut', group: 'fantastik', color: '#4FA0F0' },
  { id: 'terlik', name: 'Terlik', group: 'fantastik', color: '#2F6FE0' },
  { id: 'kaktus', name: 'Kaktüs', group: 'fantastik', color: '#4FA84A' },
  { id: 'dunya', name: 'Dünya', group: 'fantastik', color: '#3D8FF0' },
  { id: 'gunes', name: 'Güneş', group: 'fantastik', color: '#F2AE1E' },
  { id: 'ates', name: 'Ateş', group: 'fantastik', color: '#F0601E' },
  { id: 'kurukafa', name: 'Kuru kafa', group: 'fantastik', color: '#8A6BFF' },
  { id: 'balkabagi', name: 'Balkabağı', group: 'fantastik', color: '#F0801E' },
  { id: 'kardanadam', name: 'Kardan adam', group: 'fantastik', color: '#5FA8E8' },
  { id: 'beyin', name: 'Beyin', group: 'fantastik', color: '#E8709A' },
] as const satisfies readonly Character[];

export type CharacterId = (typeof CHARACTERS)[number]['id'];

/** Her surat ayrı bir 1600 px atlas; içinde 64 karakterin hepsi var. */
export const FACES = {
  gulen: require('@/assets/karakter/gulen.webp'),
  kizgin: require('@/assets/karakter/kizgin.webp'),
  asik: require('@/assets/karakter/asik.webp'),
  aglayan: require('@/assets/karakter/aglayan.webp'),
  havali: require('@/assets/karakter/havali.webp'),
  saskin: require('@/assets/karakter/saskin.webp'),
  uykulu: require('@/assets/karakter/uykulu.webp'),
  kahkaha: require('@/assets/karakter/kahkaha.webp'),
  goz: require('@/assets/karakter/goz.webp'),
  dil: require('@/assets/karakter/dil.webp'),
  hasta: require('@/assets/karakter/hasta.webp'),
  normal: require('@/assets/karakter/normal.webp'),
} satisfies Record<string, ImageRequireSource>;

export type FaceId = keyof typeof FACES;
export const FACE_IDS = Object.keys(FACES) as FaceId[];
export const ATLAS_GRID = 8;
export const ATLAS_CELL = 200;

const INDEX = new Map<string, number>(CHARACTERS.map((c, i) => [c.id, i]));

export function atlasCell(id: CharacterId) {
  const i = INDEX.get(id) ?? 0;
  return { column: i % ATLAS_GRID, row: Math.floor(i / ATLAS_GRID) };
}

export function characterColor(id: CharacterId) {
  return CHARACTERS[INDEX.get(id) ?? 0].color;
}
