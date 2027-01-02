import * as Application from 'expo-application';
import { router } from 'expo-router';
import { Linking, Platform, StyleSheet, Text } from 'react-native';

import { CAN_SIGN_IN, PROVIDER } from '@/features/account/availability';
import { useSignIn } from '@/features/account/use-sign-in';
import { openAdPrivacy } from '@/features/ads/privacy';
import { HAS_ADS } from '@/features/ads/start';
import { useMe } from '@/features/people/api';
import { CAN_BUY } from '@/features/plus/store';
import { useSubscription } from '@/features/plus/subscription';
import { useBuy } from '@/features/plus/use-buy';
import { useIsPlus } from '@/features/plus/use-plus';
import { useSession } from '@/features/session/store';
import { currentLanguage, useLanguage, useStrings } from '@/shared/i18n';
import { inviteUrl, privacyUrl, rateUrl, rulesUrl } from '@/shared/links';
import { updateSettings, useSettings } from '@/shared/settings';
import { colors, continuous, fonts } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { ListScreen } from '@/shared/ui/list-screen';
import { FoilFill } from '@/shared/ui/living';
import { text } from '@/shared/ui/primitives';
import { Row, Rows, SwitchRow } from '@/shared/ui/rows';
import { toast, toastDone } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { useNotificationSwitch } from './use-notification-switch';

const STORE = Platform.OS === 'ios' ? 'App Store' : 'Google Play';

export function SettingsScreen() {
  const t = useStrings();
  const language = useLanguage();
  const { haptics, autoplaySound } = useSettings();
  const notifications = useNotificationSwitch();
  const { restore } = useBuy();
  const signOut = useSession((s) => s.signOut);
  const { data: me } = useMe();
  const plus = useIsPlus();
  const { data: subscription } = useSubscription();
  const { signIn } = useSignIn();

  return (
    <ListScreen title={t.settings}>
      {CAN_BUY && !plus && (
        <Touch accessibilityLabel={`Folyo+, ${t.plusShort}`} onPress={() => router.push('/plus')} style={[styles.plus, continuous]}>
          <FoilFill />
          <Text maxFontSizeMultiplier={1.1} style={styles.plusWord}>folyo+</Text>
          <Text maxFontSizeMultiplier={1.2} style={styles.plusBody}>{t.plusShort}</Text>
          <Character id="panda" face="havali" size={120} style={styles.plusCharacter} />
        </Touch>
      )}
      <Rows title={t.app}>
        <Row icon="globe" title={t.language} detail={language === 'tr' ? 'Türkçe' : 'English'} onPress={() => router.push('/settings/language')} />
        <SwitchRow icon="sound" title={t.autoplaySound} detail={t.autoplaySoundBody} value={autoplaySound} onChange={(on) => updateSettings({ autoplaySound: on })} />
        <SwitchRow icon="vibrate" title={t.haptics} value={haptics} onChange={(on) => updateSettings({ haptics: on })} />
        <SwitchRow icon="bell" title={t.notifications} value={notifications.on} onChange={() => notifications.toggle().catch(() => toast(t.actionFailed))} />
      </Rows>
      <Rows title={t.loveFolyo}>
        {rateUrl ? <Row character={{ id: 'kedi', face: 'asik' }} title={t.rateUs} detail={STORE} onPress={() => router.push('/rate')} /> : null}
        {inviteUrl ? <Row character={{ id: 'kopek', face: 'gulen' }} title={t.inviteFriends} onPress={() => router.push('/invite')} /> : null}
        <Row character={{ id: 'cay', face: 'saskin' }} title={t.writeToUs} detail={t.writeToUsBody} onPress={() => router.push('/settings/help')} />
      </Rows>
      <Rows title={t.account}>
        {plus ? <Row icon="card" title={t.mySubscription} detail={subscription?.billingIssue ? t.billingStuck : undefined} warning={subscription?.billingIssue} onPress={() => router.push('/plus/manage')} /> : null}
        {CAN_BUY ? <Row icon="undo" title={t.restorePurchase} onPress={async () => { if (await restore()) toastDone(t.restored); }} /> : null}
        {Platform.OS === 'android' && !plus ? <Row icon="star" title={t.useCode} onPress={() => router.push('/settings/code')} /> : null}
        {me?.isGuest && CAN_SIGN_IN ? <Row icon="user" title={PROVIDER === 'apple' ? t.signIn : t.signInGoogle} detail={t.signInBody} onPress={signIn} /> : null}
        <Row icon="lock" title={t.blockedPeople} onPress={() => router.push('/settings/blocked')} />
        {HAS_ADS && subscription && !plus ? <Row icon="card" title={t.adPrivacy} detail={t.adPrivacyBody} onPress={() => openAdPrivacy().catch(() => toast(t.actionFailed))} /> : null}
        <Row icon="flag" title={t.privacy} onPress={() => Linking.openURL(privacyUrl(currentLanguage()))} />
        <Row icon="flag" title={t.terms} onPress={() => Linking.openURL(rulesUrl(currentLanguage()))} />
        {me && !me.isGuest ? (
          <Row
            icon="exit" title={t.signOut}
            onPress={async () => {
              await signOut();
              router.back();
              toastDone(t.signedOut);
            }}
          />
        ) : null}
        <Row icon="trash" danger title={t.deleteAccountRow} onPress={() => router.push('/settings/delete-account')} />
      </Rows>
      {__DEV__ && <Rows title="Geliştirme"><Row icon="undo" title="Karşılamayı baştan gör" onPress={() => useSession.getState().replayOnboarding()} /></Rows>}
      <Text style={[text.small, { textAlign: 'center' }]}>Folyo {Application.nativeApplicationVersion}</Text>
    </ListScreen>
  );
}

const styles = StyleSheet.create({
  plus: { height: 108, borderRadius: 28, overflow: 'hidden', paddingLeft: 20, justifyContent: 'center' },
  plusWord: { fontFamily: fonts.display, fontSize: 27, lineHeight: 34, letterSpacing: -2, color: colors.background },
  plusBody: { fontSize: 15, fontWeight: '600', color: colors.background },
  plusCharacter: { position: 'absolute', right: -4, bottom: -24, transform: [{ rotate: '8deg' }] },
});
