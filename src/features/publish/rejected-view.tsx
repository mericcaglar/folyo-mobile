import { router } from 'expo-router';
import { View } from 'react-native';

import { MIN_STICKERS } from '@/features/packs/store';
import { useStrings } from '@/shared/i18n';
import { Character } from '@/shared/ui/character';
import { Glow } from '@/shared/ui/glow';
import { Floating } from '@/shared/ui/living';
import { Body, Button, IconButton, Title, TopBar } from '@/shared/ui/primitives';
import { Row, Rows } from '@/shared/ui/rows';
import { Screen } from '@/shared/ui/screen';
import { appeal, type OwnPack, publishSilent, publishWithoutRejected, verdict } from './publish';

export function RejectedView({ pack, busy, run }: { pack: OwnPack; busy: boolean; run: (work: () => Promise<unknown>) => void }) {
  const t = useStrings();
  const { reasons, fine, onlyMusic } = verdict(pack);
  return (
    <Screen>
      <Glow color="#2CA8D9" opacity={0.3} y="34%" />
      <TopBar left={<IconButton name="back" label={t.back} onPress={() => router.back()} />} />
      <View style={{ alignItems: 'center', marginTop: 10 }}><Floating><Character id="robot" face="aglayan" size={190} /></Floating></View>
      <Title size={29} style={{ textAlign: 'center' }}>{t.rejected}</Title>
      <Body style={{ textAlign: 'center', marginTop: 10, marginBottom: 22 }}>{t.rejectedBody}</Body>
      <Rows>
        {reasons.map((reason) => <Row key={reason} icon={reason === 'music_copyright' ? 'sound' : 'flag'} title={t.rejectReasons[reason][0]} detail={t.rejectReasons[reason][1]} />)}
        {reasons.length > 0 && fine > 0 ? <Row icon="check" title={t.othersFine(fine)} /> : null}
      </Rows>
      <View style={{ flex: 1 }} />
      <View style={{ gap: 9 }}>
        {onlyMusic && <Button label={t.postMuted} disabled={busy} onPress={() => run(() => publishSilent(pack.id))} />}
        {!onlyMusic && reasons.length > 0 && fine >= MIN_STICKERS && (
          <Button label={t.postTheRest} disabled={busy} onPress={() => run(() => publishWithoutRejected(pack))} />
        )}
        {pack.canAppeal ? <Button tone="plain" label={t.wrongCall} disabled={busy} onPress={() => run(() => appeal(pack.id))} /> : <Body style={{ textAlign: 'center' }}>{t.lookingAgain}</Body>}
      </View>
    </Screen>
  );
}
