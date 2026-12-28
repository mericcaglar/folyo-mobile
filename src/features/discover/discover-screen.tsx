import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Caption } from '@/shared/ui/caption';
import { Character } from '@/shared/ui/character';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Logo } from '@/shared/ui/logo';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { Body, Segments, text, Title } from '@/shared/ui/primitives';
import type { CharacterId, FaceId } from '@/shared/characters';
import { feedSource, type Feed } from './feed';
import { useStrings } from '@/shared/i18n';
import { useSession } from '@/features/session/store';
import { colors, continuous, fonts, gutter } from '@/shared/theme';

const MOODS = [
  { id: 'fine', colors: ['#8590FF', '#414BAC'], character: 'robot', face: 'gulen' },
  { id: 'laughing', colors: ['#D66B55', '#882B18'], character: 'domuz', face: 'kahkaha' },
  { id: 'angry', colors: ['#F5C944', '#A37C09'], character: 'civciv', face: 'kizgin' },
  { id: 'love', colors: ['#C585F4', '#7941A2'], character: 'unicorn', face: 'asik' },
  { id: 'sleepy', colors: ['#86A8C8', '#42607C'], character: 'koala', face: 'uykulu' },
  { id: 'done', colors: ['#F480B4', '#A13C6B'], character: 'kurabiye', face: 'aglayan' },
  { id: 'cool', colors: ['#E8B357', '#97691A'], character: 'aslan', face: 'havali' },
] as const satisfies readonly { id: string; colors: readonly [string, string]; character: CharacterId; face: FaceId }[];

export function DiscoverScreen() {
  const t = useStrings();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const interests = useSession((s) => s.interests);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [tab, setTab] = useState(0);
  const column = (width - gutter * 2 - 12) / 2;
  const soon = () => toast(t.soon);

  useEffect(() => {
    let live = true;
    feedSource.load(interests).then((next) => {
      if (live) setFeed(next);
    });
    return () => {
      live = false;
    };
  }, [interests]);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingTop: insets.top + 6, paddingHorizontal: gutter, paddingBottom: insets.bottom + 90 }}>
      <Logo size={30} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.moods} contentContainerStyle={styles.moodsContent}>
        {MOODS.map((mood) => (
          <Touch key={mood.id} hop onPress={soon} style={styles.mood}>
            <LinearGradient colors={mood.colors} style={styles.moodCircle}><Character id={mood.character} face={mood.face} size={62} /></LinearGradient>
            <Text numberOfLines={1} style={styles.moodText}>{t.moods[mood.id]}</Text>
          </Touch>
        ))}
      </ScrollView>
      {feed && (
        <>
          <Touch onPress={soon} accessibilityLabel={`${t.packOfDay}: ${feed.packOfDay.name}`}>
            <LinearGradient colors={['#1C1150', '#5B3FD9', '#A08BFF']} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={[styles.hero, continuous]}>
              <View style={styles.badge}><Text style={styles.badgeText}>{t.packOfDay}</Text></View>
              <View style={styles.heroImage}>
                <Image source={feed.packOfDay.cover} contentFit="contain" style={{ width: 196, height: 196 }} />
                <View style={{ position: 'absolute', bottom: -4 }}><Caption width={210} size={20}>BUGÜN YOKUM</Caption></View>
              </View>
              <View style={{ width: 150 }}>
                <Text style={styles.heroTitle}>{feed.packOfDay.name}</Text>
                <Text style={styles.heroMeta}>{feed.packOfDay.author}{'\n'}{t.stickers(feed.packOfDay.stickerCount)}</Text>
              </View>
            </LinearGradient>
          </Touch>
          <View style={{ marginVertical: 16 }}><Segments options={[t.packs, t.singles, t.following]} value={tab} onChange={setTab} /></View>
          {tab === 0 && (
            <View style={styles.grid}>
              {feed.packs.map((pack) => (
                <Touch key={pack.id} onPress={soon} accessibilityLabel={pack.name}>
                  <FoilBag width={column} color={pack.color} title={pack.name} subtitle={t.stickers(pack.stickerCount)} image={pack.cover} />
                </Touch>
              ))}
            </View>
          )}
          {tab === 1 && (
            <View style={styles.grid}>
              {feed.stickers.map((sticker) => (
                <Touch key={sticker.id} hop onPress={soon} accessibilityLabel={sticker.caption ?? undefined} style={[styles.single, continuous, { width: column, height: column }]}>
                  <Image source={sticker.image} contentFit="contain" style={{ width: column * 0.8, height: column * 0.8 }} />
                  {sticker.caption && <View style={{ position: 'absolute', bottom: 8 }}><Caption width={column} size={18}>{sticker.caption}</Caption></View>}
                </Touch>
              ))}
            </View>
          )}
          {tab === 2 && (
            <View style={{ alignItems: 'center', paddingVertical: 24, gap: 8 }}>
              <Character id="hayalet" face="aglayan" size={130} />
              <Title size={22} style={{ textAlign: 'center' }}>{t.followingEmpty}</Title>
              <Body style={{ textAlign: 'center' }}>{t.followingEmptyBody}</Body>
            </View>
          )}
          {feed.sample && <Text style={[text.small, { textAlign: 'center', marginTop: 22 }]}>{t.sampleFeed}</Text>}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  moods: { marginHorizontal: -gutter, marginTop: 14, marginBottom: 16, flexGrow: 0 },
  moodsContent: { paddingHorizontal: gutter, gap: 12 },
  mood: { width: 72, alignItems: 'center', gap: 5 },
  moodCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  moodText: { color: colors.textSoft, fontSize: 13, fontWeight: '600' },
  hero: { height: 214, borderRadius: 32, overflow: 'hidden', padding: 20, justifyContent: 'space-between' },
  heroImage: { position: 'absolute', right: -4, top: 6, alignItems: 'center' },
  heroTitle: { fontFamily: fonts.display, color: '#FFFFFF', fontSize: 25, lineHeight: 28, letterSpacing: -1.4 },
  heroMeta: { color: '#FFFFFF', fontSize: 14, lineHeight: 19, fontWeight: '600', marginTop: 8 },
  badge: { alignSelf: 'flex-start', backgroundColor: colors.text, borderRadius: 9, paddingHorizontal: 11, paddingVertical: 5, transform: [{ rotate: '-3deg' }] },
  badgeText: { color: colors.background, fontSize: 13, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 16 },
  single: { borderRadius: 26, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
