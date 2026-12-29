import * as Application from 'expo-application';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { CAN_BUY } from '@/features/plus/store';
import { api } from '@/shared/api/client';
import { problemText } from '@/shared/api/problem';
import { useStrings } from '@/shared/i18n';
import { Character } from '@/shared/ui/character';
import { Body, Button, Title } from '@/shared/ui/primitives';
import { Row, Rows } from '@/shared/ui/rows';
import { SheetBody } from '@/shared/ui/screen';
import { toast, toastDone } from '@/shared/ui/toast';
import { hideAd } from './feed-ad';

export function NoAdsSheet() {
  const t = useStrings();
  /** `ad`: reklamın başlığı ve sahibi. Bilinmezse bakılacak bir şey olmaz; şikâyet yardım sayfasında yazılır. */
  const { slot, ad } = useLocalSearchParams<{ slot: string; ad?: string }>();
  const [busy, setBusy] = useState(false);

  async function report() {
    if (!ad) return router.replace('/settings/help');
    if (busy) return;
    setBusy(true);
    try {
      await api('/support', {
        method: 'POST',
        body: { message: `Reklam şikâyeti: ${ad}`, platform: Platform.OS, appVersion: Application.nativeApplicationVersion ?? undefined },
      });
      router.back();
      toastDone(t.adReportThanks);
    } catch (error) {
      toast(problemText(error, t));
      setBusy(false);
    }
  }
  return (
    <SheetBody>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <View style={{ flex: 1, gap: 7 }}>
          <Title size={25}>{t.noAdsTitle}</Title>
          <Body style={{ fontSize: 15 }}>{t.noAdsBody}</Body>
        </View>
        <Character id="panda" face="hasta" size={104} style={{ transform: [{ rotate: '6deg' }] }} />
      </View>
      {CAN_BUY && <Button tone="foil" label={t.noAdsPlus} onPress={() => router.replace('/plus')} />}
      <Rows sheet>
        <Row
          icon="close" title={t.hideAd}
          onPress={() => {
            hideAd(Number(slot));
            router.back();
            toastDone(t.adHidden);
          }}
        />
        <Row icon="flag" title={t.reportAd} onPress={report} />
      </Rows>
    </SheetBody>
  );
}
