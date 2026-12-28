import { setStringAsync } from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { Share, View } from 'react-native';

import { useStrings } from '@/shared/i18n';
import { profileUrl } from '@/shared/links';
import { Title } from '@/shared/ui/primitives';
import { Row, Rows } from '@/shared/ui/rows';
import { SheetBody } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { setBlocked } from './api';

export function PersonMenuSheet() {
  const t = useStrings();
  const { username, id } = useLocalSearchParams<{ username: string; id: string }>();

  async function block() {
    try {
      await setBlocked(id, true);
      router.dismissTo('/');
      toast(t.blocked(username));
    } catch {
      toast(t.actionFailed);
    }
  }
  return (
    <SheetBody>
      <Title size={22} style={{ marginBottom: 6 }}>@{username}</Title>
      <Rows sheet>
        <Row icon="share" title={t.shareProfile} onPress={() => Share.share({ message: profileUrl(username) }).catch(() => {})} />
        <Row
          icon="link" title={t.copyLink}
          onPress={async () => {
            await setStringAsync(profileUrl(username));
            router.back();
            toast(t.linkCopied);
          }}
        />
      </Rows>
      <View style={{ height: 2 }} />
      <Rows sheet>
        <Row icon="lock" danger title={t.block} detail={t.blockBody} onPress={block} />
        <Row icon="flag" danger title={t.reportLabel} onPress={() => router.replace({ pathname: '/report', params: { type: 'user', id, username } })} />
      </Rows>
    </SheetBody>
  );
}
