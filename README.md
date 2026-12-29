# folyo

Fotoğraftan sticker yapan mobil uygulama. Expo SDK 58, React Native, TypeScript.

## Çalıştırma

```bash
npm install
npm run ios           # veya npm run android; yerel modül olduğu için Expo Go yetmez
```

Kontroller: `npm run lint`, `npm run typecheck`, `npm test`.

## Mağazaya çıkmadan güncelleme

```bash
npm run ota -- "ne değişti"
```

Yalnız kod, yazı ve görsel değişiklikleri böyle gider; uygulama bir sonraki açılışta indirir, ondan sonraki
açılışta gösterir. Yerel paket eklendiyse, `app.json` izinleri değiştiyse ya da SDK yükseldiyse
`version` artırılıp mağazaya yeni sürüm yollanır: güncelleme yalnız aynı `version` numaralı uygulamaya ulaşır.

## Mimari

```
src/app/        Rotalar. Her dosya tek satır: ekranı özelliğinden dışa aktarır.
src/features/   Özellikler. Ekran, durum ve mantık bir arada.
  session/      Misafir kimliği, karşılama durumu
  onboarding/   Karşılama ekranları
  discover/     Keşfet akışı
  create/       "Ne yapıyoruz?" ve fotoğraf seçme
  cut/          Nesneyi kesme, elle düzeltme
  editor/       Yazı, karakter, fotoğraf katmanları ve dışa aktarma
  draft/        Ekranlar arasında taşınan, bitmemiş sticker
  packs/        Paketler
  profile/      Profil ve ayarlar
src/shared/     Tema, dil, titreşim, dosya, ortak bileşenler
modules/        Yerel kod: subject-cutout (iOS Vision, Android ML Kit)
```

Bağımlılık tek yönlüdür: `app -> features -> shared`. ESLint bunu zorunlu kılar.

## Kararlar

- **Misafir kimliği** uygulama silinince kaybolmaz. iOS'ta anahtar Keychain'dedir,
  Android'de `ANDROID_ID`'den türetilir (`features/session/guest.ts`). Paketler ise şimdilik
  yalnız telefondadır; silince onların da dönmesi için sunucu gerekir.
- **Kesme telefonda yapılır**, fotoğraf dışarı çıkmaz.
- **Editörde görünen ile dışa aktarılan aynı Skia bileşenidir** (`features/editor/art.tsx`).
- **Keşfet örnek veri gösterir.** Sunucu gelince yalnız `features/discover/feed.ts` içindeki
  `feedSource` değişir.
