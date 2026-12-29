import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { NativeAd } from 'react-native-google-mobile-ads';
import { create } from 'zustand';

import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { Touch } from '@/shared/ui/touch';
import { type AdLib, adUnit, reportPaid, startAds } from './start';

type Loaded = { lib: AdLib; ad: NativeAd };

/** Liste satırı söküp takar; reklam oturumda bir kez istensin diye burada durur. */
const slots = new Map<number, Promise<Loaded | null>>();
const useHidden = create<{ slots: number[] }>(() => ({ slots: [] }));
export const hideAd = (slot: number) => useHidden.setState((s) => ({ slots: [...s.slots, slot] }));

function load(slot: number) {
  const known = slots.get(slot);
  if (known) return known;
  const loading = startAds().then(async (lib): Promise<Loaded | null> => {
    const unit = lib && adUnit(lib, 'NATIVE');
    if (!lib || !unit) return null;
    const ad = await lib.NativeAd.createForAdRequest(unit, { adChoicesPlacement: lib.NativeAdChoicesPlacement.TOP_RIGHT });
    ad.addAdEventListener(lib.NativeAdEventType.PAID, reportPaid(unit, 'feed'));
    return { lib, ad };
  }).catch((error) => {
    console.warn('Akış reklamı gelmedi', error);
    return null;
  });
  slots.set(slot, loading);
  return loading;
}

/** Akıştaki reklam. Gelmediyse yer kaplamaz. */
export function FeedAd({ slot }: { slot: number }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const hidden = useHidden((s) => s.slots.includes(slot));
  useEffect(() => {
    let live = true;
    load(slot).then((result) => live && setLoaded(result));
    return () => {
      live = false;
    };
  }, [slot]);
  return loaded && !hidden ? <AdCard {...loaded} slot={slot} /> : null;
}

function AdCard({ lib, ad, slot }: Loaded & { slot: number }) {
  const t = useStrings();
  const { NativeAdView, NativeAsset, NativeAssetType } = lib;
  return (
    <View style={[styles.card, continuous]}>
      <NativeAdView nativeAd={ad} style={styles.ad}>
        {ad.icon ? (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: ad.icon.url }} style={styles.icon} />
          </NativeAsset>
        ) : <View style={[styles.icon, styles.blank]}><Text maxFontSizeMultiplier={1} style={styles.small}>{t.ad}</Text></View>}
        <View style={{ flex: 1, gap: 2 }}>
          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Text numberOfLines={2} maxFontSizeMultiplier={1.3} style={styles.title}>{ad.headline}</Text>
          </NativeAsset>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.small}>{ad.advertiser ? `${t.sponsored} · ${ad.advertiser}` : t.sponsored}</Text>
        </View>
        {ad.callToAction ? (
          <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.action}>{ad.callToAction}</Text>
          </NativeAsset>
        ) : null}
      </NativeAdView>
      <Touch onPress={() => router.push({ pathname: '/plus/no-ads', params: { slot: String(slot), ad: [ad.headline, ad.advertiser].filter(Boolean).join(' · ') } })} style={styles.off}>
        <Text maxFontSizeMultiplier={1.3} style={styles.offText}>{t.noAdsQuestion}</Text>
      </Touch>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, backgroundColor: colors.surface, marginBottom: 16, paddingTop: 12 },
  // Sağ üstte AdChoices işaretine yer kalır.
  ad: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 12, paddingRight: 26, minHeight: 56 },
  icon: { width: 56, height: 56, borderRadius: 16 },
  blank: { backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: 15, fontWeight: '600' },
  small: { color: colors.textSecondary, fontSize: 13 },
  action: { maxWidth: 104, overflow: 'hidden', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.surface3, color: colors.text, fontSize: 13, fontWeight: '700' },
  off: { minHeight: 44, alignSelf: 'flex-end', justifyContent: 'center', paddingHorizontal: 14 },
  offText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
});
