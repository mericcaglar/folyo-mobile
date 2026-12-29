import { setStringAsync } from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { Share, Text, View } from 'react-native';

import { compact } from '@/shared/format';
import { useLanguage, useStrings } from '@/shared/i18n';
import { profileUrl } from '@/shared/links';
import { text } from '@/shared/ui/primitives';
import { Row, Rows } from '@/shared/ui/rows';
import { SheetBody } from '@/shared/ui/screen';
import { toast, toastDone } from '@/shared/ui/toast';
import { setBlocked, useProfile } from './api';
import { Avatar } from './avatar';

export function PersonMenuSheet() {
  const t = useStrings();
  const language = useLanguage();
  const { username, id } = useLocalSearchParams<{ username: string; id: string }>();
  const { data: person } = useProfile(username);

  async function block() {
    try {
      await setBlocked(id, true);
      router.dismissTo('/');
      toastDone(t.blocked(username));
    } catch {
      toast(t.actionFailed);
    }
  }
  return (
    <SheetBody>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, marginHorizontal: 2, marginBottom: 6 }}>
        <Avatar url={person?.avatarUrl ?? null} name={username} size={56} />
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.3} style={[text.strong, { fontSize: 18, fontWeight: '700' }]}>@{username}</Text>
          {person && <Text numberOfLines={2} maxFontSizeMultiplier={1.3} style={[text.small, { fontSize: 14 }]}>{t.packCount(person.packCount)} · {t.gotIt(compact(person.takeCount, language))}</Text>}
        </View>
      </View>
      <Rows sheet>
        <Row icon="share" title={t.shareProfile} onPress={() => Share.share({ message: profileUrl(username) }).catch(() => {})} />
        <Row
          icon="link" title={t.copyLink}
          onPress={async () => {
            await setStringAsync(profileUrl(username));
            router.back();
            toastDone(t.linkCopied);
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
