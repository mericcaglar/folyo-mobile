import { Platform } from 'react-native';

import { googleSignIn } from '@/modules/google-sign-in';

/** Google Cloud'daki "Web" istemcisi; sunucudaki GOOGLE_CLIENT_IDS ile aynıdır. Gizli değildir. */
export const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;

/** Telefonun kendi hesabı: iPhone'da Apple, Android'de Google. Zorunlu değildir; misafir her şeyi yapabilir. */
export const PROVIDER: 'apple' | 'google' = Platform.OS === 'ios' ? 'apple' : 'google';

export const CAN_SIGN_IN = PROVIDER === 'apple' || Boolean(googleSignIn && GOOGLE_CLIENT_ID);
