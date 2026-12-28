import { Platform } from 'react-native';

/** Apple ile giriş yalnız iPhone'da var. Zorunlu değildir; misafir her şeyi yapabilir. */
export const CAN_SIGN_IN = Platform.OS === 'ios';
