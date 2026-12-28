import * as Application from 'expo-application';
import { router } from 'expo-router';
import { Linking, Text } from 'react-native';

import { CAN_SIGN_IN } from '@/features/account/availability';
import { useAppleSignIn } from '@/features/account/use-apple-sign-in';
import { openAdPrivacy } from '@/features/ads/privacy';
import { HAS_ADS } from '@/features/ads/start';
import { updateMe, useMe } from '@/features/people/api';
import { CAN_BUY } from '@/features/plus/store';
import { useSubscription } from '@/features/plus/subscription';
import { useIsPlus } from '@/features/plus/use-plus';
import { useSession } from '@/features/session/store';
import { useLanguage, useStrings } from '@/shared/i18n';
import { inviteUrl, legalUrl, rateUrl } from '@/shared/links';
import { updateSettings, useSettings } from '@/shared/settings';
import { ListScreen } from '@/shared/ui/list-screen';
import { Segments, text } from '@/shared/ui/primitives';
import { Row, Rows, SwitchRow } from '@/shared/ui/rows';
import { toast } from '@/shared/ui/toast';

export function SettingsScreen() {
  const t = useStrings();
  const language = useLanguage();
  const { haptics, autoplaySound } = useSettings();
  const signOut = useSession((s) => s.signOut);
  const { data: me } = useMe();
  const plus = useIsPlus();
  const { data: subscription } = useSubscription();
  const { signIn } = useAppleSignIn();

  function changeLanguage(index: number) {
    const next = index === 0 ? 'tr' : 'en';
    updateSettings({ language: next });
    // Bildirimler bu dilde gelir; ağ yoksa bir sonraki açılışta eşitlenir.
    updateMe({ locale: next }).catch(() => {});
  }

  return (
    <ListScreen title={t.settings}>
      {CAN_BUY && (
        <Rows>
          {plus
            ? <Row icon="star" title={t.mySubscription} detail={subscription?.billingIssue ? t.billingStuck : 'folyo+'} warning={subscription?.billingIssue} onPress={() => router.push('/plus/manage')} />
            : <Row icon="star" title="folyo+" detail={t.plusHeadline} onPress={() => router.push('/plus')} />}
        </Rows>
      )}
      <Rows title={t.app}>
        <Row icon="globe" title={t.language} right={null} />
        <Segments options={['Türkçe', 'English']} value={language === 'tr' ? 0 : 1} onChange={changeLanguage} />
        <SwitchRow icon="sound" title={t.autoplaySound} detail={t.autoplaySoundBody} value={autoplaySound} onChange={(on) => updateSettings({ autoplaySound: on })} />
        <SwitchRow icon="vibrate" title={t.haptics} value={haptics} onChange={(on) => updateSettings({ haptics: on })} />
        <Row icon="bell" title={t.notifications} detail={t.notificationsBody} onPress={() => Linking.openSettings()} />
      </Rows>
      <Rows title={t.loveFolyo}>
        {inviteUrl ? <Row icon="share" title={t.inviteFriends} onPress={() => router.push('/invite')} /> : null}
        {rateUrl ? <Row icon="star" title={t.rateUs} onPress={() => router.push('/rate')} /> : null}
        <Row icon="mail" title={t.writeToUs} detail={t.writeToUsBody} onPress={() => router.push('/settings/help')} />
      </Rows>
      <Rows title={t.account}>
        {me?.isGuest && CAN_SIGN_IN ? <Row icon="user" title={t.signIn} detail={t.signInBody} onPress={signIn} /> : null}
        <Row icon="lock" title={t.blockedPeople} onPress={() => router.push('/settings/blocked')} />
        {HAS_ADS && subscription && !plus ? <Row icon="card" title={t.adPrivacy} detail={t.adPrivacyBody} onPress={() => openAdPrivacy().catch(() => toast(t.actionFailed))} /> : null}
        {legalUrl ? <Row icon="flag" title={t.legal} onPress={() => Linking.openURL(legalUrl)} /> : null}
        {me && !me.isGuest ? (
          <Row
            icon="exit" title={t.signOut}
            onPress={async () => {
              await signOut();
              router.back();
              toast(t.signedOut);
            }}
          />
        ) : null}
        <Row icon="trash" danger title={t.deleteAccountRow} onPress={() => router.push('/settings/delete-account')} />
      </Rows>
      <Text style={[text.small, { textAlign: 'center' }]}>folyo {Application.nativeApplicationVersion}</Text>
    </ListScreen>
  );
}
