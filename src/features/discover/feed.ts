import type { ImageRequireSource } from 'react-native';

import type { InterestId } from '@/features/session/store';

export type FeedPack = {
  id: string; name: string; author: string; color: string; stickerCount: number;
  cover: ImageRequireSource;
};
export type FeedSticker = { id: string; packId: string; caption: string | null; image: ImageRequireSource };
export type Feed = { packOfDay: FeedPack; packs: FeedPack[]; stickers: FeedSticker[]; sample: boolean };

/** Sunucu gelince yalnız `feedSource` değişir, ekranlar bu arayüzü kullanır. */
export type FeedSource = { load: (interests: InterestId[]) => Promise<Feed> };

const photos = {
  pug: require('@/assets/foto/pug.webp'),
  kopek: require('@/assets/foto/kopek.webp'),
  kahve: require('@/assets/foto/kahve.webp'),
  kameraman: require('@/assets/foto/kameraman.webp'),
  gulen: require('@/assets/foto/gulen.webp'),
  donut: require('@/assets/foto/donut.webp'),
  kedi: require('@/assets/foto/kedi.webp'),
  burger: require('@/assets/foto/burger.webp'),
} satisfies Record<string, ImageRequireSource>;

const pack = (
  id: string, name: string, author: string, color: string, stickerCount: number, cover: ImageRequireSource,
): FeedPack => ({ id, name, author, color, stickerCount, cover });

const sampleFeed: Feed = {
  sample: true,
  packOfDay: pack('evin', 'Evin reisleri', '@ornek.uzay', '#7A5CFF', 9, photos.pug),
  packs: [
    pack('uyku', 'Uykum var', '@ornek.uzay', '#1FA36B', 9, photos.kopek),
    pack('kahve', 'Kahve şart', '@ornek.ofis', '#2FA36B', 12, photos.kahve),
    pack('cekim', 'Çekim var', '@ornek.ofis', '#FFC21F', 8, photos.kameraman),
    pack('gulme', 'Gülme krizi', '@ornek.uzay', '#FF5C8A', 12, photos.gulen),
    pack('diyet', 'Diyet bitti', '@ornek.ofis', '#F0559B', 6, photos.donut),
    pack('bakis', 'O bakış', '@ornek.uzay', '#7C7CFF', 10, photos.kedi),
  ],
  stickers: [
    { id: 's1', packId: 'uyku', caption: 'OFFF', image: photos.kopek },
    { id: 's2', packId: 'evin', caption: 'BUGÜN YOKUM', image: photos.pug },
    { id: 's3', packId: 'cekim', caption: 'KAYITTAYIM', image: photos.kameraman },
    { id: 's4', packId: 'gulme', caption: 'HAHAHA', image: photos.gulen },
    { id: 's5', packId: 'diyet', caption: 'DİYET BİTTİ', image: photos.donut },
    { id: 's6', packId: 'bakis', caption: 'KONUŞMA', image: photos.kedi },
    { id: 's7', packId: 'diyet', caption: 'AÇIM', image: photos.burger },
    { id: 's8', packId: 'kahve', caption: null, image: photos.kahve },
  ],
};

export const feedSource: FeedSource = { load: async () => sampleFeed };
