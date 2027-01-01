import { Image } from 'expo-image';
import * as Apple from 'expo-apple-authentication';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Keyframe, useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useStrings } from '@/shared/i18n';
import { EASE_IN_OUT } from '@/shared/motion';
import { colors, continuous } from '@/shared/theme';
import { FoilBag } from '@/shared/ui/foil-bag';
import { Body, Button, text, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { PROVIDER } from './availability';
import { GoogleButton } from './google-button';
import { useSignIn } from './use-sign-in';

const APPLE = PROVIDER === 'apple';

/** Poşet eski telefondan yenisine geçer. */
const move = new Keyframe({
  0: { transform: [{ translateX: -96 }, { rotate: '-12deg' }] },
  100: { transform: [{ translateX: 0 }, { rotate: '0deg' }], easing: EASE_IN_OUT },
}).duration(620).delay(300);

export function SignInSheet() {
  const t = useStrings();
  const still = useReducedMotion();
  const { signIn, busy } = useSignIn(() => router.back());
  return (
    <SheetBody>
      <View style={styles.stage} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={[styles.phone, continuous, styles.old]}><Text style={styles.phoneText}>{t.phoneOld}</Text></View>
        <View style={[styles.phone, continuous, styles.new]}><Text style={[styles.phoneText, { color: colors.text }]}>{t.phoneNew}</Text></View>
        <Svg width={150} height={40} viewBox="0 0 150 40" fill="none" stroke={colors.placeholder} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" style={styles.arrow}>
          <Path d="M18 30C42 4 98 4 122 26" strokeDasharray="1 8" />
          <Path d="M111 25l12 2 1-12" />
        </Svg>
        <Animated.View entering={still ? undefined : move} style={styles.bag}>
          <View style={{ transform: [{ rotate: '7deg' }] }}>
            <FoilBag width={94} color="#FFC21F" ><Image source={require('@/assets/foto/pug.webp')} contentFit="contain" style={{ width: 88, height: 88 }} /></FoilBag>
          </View>
        </Animated.View>
      </View>
      <Title size={26} style={{ textAlign: 'center' }}>{t.signInSheetTitle}</Title>
      <Body style={{ textAlign: 'center', marginBottom: 8 }}>{APPLE ? t.signInSheetBody : t.signInSheetBodyGoogle}</Body>
      <View pointerEvents={busy ? 'none' : 'auto'} style={{ opacity: busy ? 0.4 : 1 }}>
        {APPLE ? (
          <Apple.AppleAuthenticationButton
            buttonType={Apple.AppleAuthenticationButtonType.CONTINUE} buttonStyle={Apple.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={28} style={{ height: 56 }} onPress={signIn}
          />
        ) : <GoogleButton label={t.continueGoogle} onPress={signIn} />}
      </View>
      <Button tone="secondary" label={t.stayGuest} onPress={() => router.back()} />
      <Text style={[text.small, { textAlign: 'center' }]}>{APPLE ? t.signInPrivacy : t.signInPrivacyGoogle}</Text>
    </SheetBody>
  );
}

const styles = StyleSheet.create({
  stage: { width: 306, height: 164, alignSelf: 'center' },
  phone: { position: 'absolute', top: 8, width: 88, height: 146, borderRadius: 20, borderWidth: 2, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 12 },
  old: { left: 0, borderColor: '#5A5A63', borderStyle: 'dashed' },
  new: { right: 0, borderColor: colors.text, backgroundColor: '#2B2B31' },
  phoneText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  arrow: { position: 'absolute', left: 78, top: 0 },
  bag: { position: 'absolute', left: 106, top: 34 },
});
