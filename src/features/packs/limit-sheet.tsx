import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CAN_BUY } from '@/features/plus/store';
import { stickerUri } from '@/shared/files';
import { useStrings } from '@/shared/i18n';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { useEarnPack } from './extra-packs';
import { usePackLimits } from './limits';
import { isOwn, usePacks } from './store';

export function LimitSheet() {
  const t = useStrings();
  const { freePacks } = usePackLimits();
  const extra = useEarnPack();
  const mine = usePacks((s) => s.packs).filter(isOwn);
  const own = mine.length;
  const packs = mine.slice(0, 3);
  return (
    <SheetBody>
      <View style={styles.bags} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {packs.map((pack, i) => (
          <View key={pack.id} style={{ marginHorizontal: -7, zIndex: i === 1 ? 1 : 0, transform: [{ rotate: `${(i - 1) * 8}deg` }, { translateY: i === 1 ? -8 : 0 }] }}>
            <FoilBag width={92} color={pack.color} title="" image={pack.stickers[0] && { uri: stickerUri(pack.stickers[0].file) }} />
          </View>
        ))}
      </View>
      <Title size={26} style={{ textAlign: 'center' }}>{t.limitTitle(own)}</Title>
      <Body style={{ textAlign: 'center', marginBottom: 10 }}>{t.limitBody(freePacks)}</Body>
      {CAN_BUY && <Button tone="foil" label={t.unlimitedPlus} onPress={() => router.replace('/plus')} />}
      {extra.available && (
        <Button
          tone={CAN_BUY ? 'secondary' : 'primary'} icon="play" label={extra.busy ? t.adLoading : t.watchForPack} disabled={extra.busy}
          onPress={async () => {
            if (await extra.earn()) router.back();
          }}
        />
      )}
      <Button tone={extra.available ? 'plain' : CAN_BUY ? 'secondary' : 'primary'} label={t.limitExisting} onPress={() => router.back()} />
    </SheetBody>
  );
}

const styles = StyleSheet.create({ bags: { flexDirection: 'row', justifyContent: 'center', paddingVertical: 14 } });
