import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { stickerUri } from '@/shared/files';
import { useStrings } from '@/shared/i18n';
import { FoilBag } from '@/shared/ui/foil-bag';
import { text } from '@/shared/ui/primitives';
import { Row, Rows } from '@/shared/ui/rows';
import { SheetBody } from '@/shared/ui/screen';
import { hasOthers, isOwn, MIN_STICKERS, usePacks } from './store';

export function PackMenuSheet() {
  const t = useStrings();
  const { id } = useLocalSearchParams<{ id: string }>();
  const pack = usePacks((s) => s.packs.find((p) => p.id === id));
  if (!pack) return null;
  const sounds = pack.stickers.filter((s) => s.sound).length;
  const missing = MIN_STICKERS - pack.stickers.length;
  return (
    <SheetBody>
      <View style={styles.head}>
        <FoilBag width={52} color={pack.color} title="" image={pack.stickers[0] && { uri: stickerUri(pack.stickers[0].file) }} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={2} accessibilityRole="header" style={[text.strong, { fontSize: 18 }]}>{pack.name}</Text>
          <Text style={[text.small, { fontSize: 14 }]}>{sounds ? t.stickersWithSound(pack.stickers.length, sounds) : t.stickers(pack.stickers.length)}</Text>
        </View>
      </View>
      <Rows sheet>
        {missing <= 0 && <Row icon="chat" title={t.addToChat} onPress={() => router.replace({ pathname: '/send', params: { id } })} />}
        <Row icon="brush" title={isOwn(pack) ? t.edit : t.lookInside} onPress={() => router.replace({ pathname: '/pack/[id]', params: { id } })} />
        {pack.stickers.length > 0 && !pack.singles && <Row icon="share" title={t.share} onPress={() => router.replace({ pathname: '/share', params: { id } })} />}
        {isOwn(pack) && missing <= 0 && (hasOthers(pack) && !pack.published ? <Row icon="globe" title={t.postIt} detail={t.hasOthers} /> : (
          <Row icon="globe" title={pack.published ? t.discoverStatus : t.postIt} detail={t.anyoneCanGet} onPress={() => router.replace({ pathname: '/publish/[id]', params: { id } })} />
        ))}
      </Rows>
      <Rows sheet><Row icon="trash" danger title={t.deletePack} onPress={() => router.replace({ pathname: '/pack/delete', params: { id } })} /></Rows>
    </SheetBody>
  );
}

const styles = StyleSheet.create({ head: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 8 } });
