import * as Application from 'expo-application';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Misafir kimliği. Uygulama silinip yeniden kurulunca aynı misafir geri gelir.
 *
 * - iOS: rastgele anahtar Keychain'de durur. Keychain uygulamayla birlikte silinmez,
 *   aynı bundle ID ve aynı Apple takımıyla yeniden kurulunca okunur.
 * - Android: SecureStore silinir, o yüzden anahtar ANDROID_ID'den türetilir.
 *   ANDROID_ID aynı imza anahtarı, kullanıcı ve cihazda değişmez.
 *
 * `key` gizlidir: sunucu bununla misafir oturumu açar, loglara ve analitiğe yazılmaz.
 */
export type Guest = { key: string; restored: boolean };

const KEY = 'folyo.guest.v1';
const NAMESPACE = 'app.folyosticker.guest.v1';
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainService: 'folyo.guest',
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

async function createKey() {
  const androidId = Platform.OS === 'android' ? Application.getAndroidId() : null;
  if (androidId) {
    return Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${NAMESPACE}:${androidId}`,
    );
  }
  const bytes = await Crypto.getRandomBytesAsync(32);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Okuma hatası yukarı fırlar: hatayı "kayıt yok" sayıp yeni anahtar yazmak
 * var olan misafiri geri dönülmez biçimde silerdi.
 */
export async function loadGuest(firstLaunch: boolean): Promise<Guest> {
  const saved = await SecureStore.getItemAsync(KEY, OPTIONS);
  if (saved) return { key: saved, restored: firstLaunch };
  const key = await createKey();
  await SecureStore.setItemAsync(KEY, key, OPTIONS);
  return { key, restored: false };
}

/** Yalnız "Hesabı sil" akışında, sunucu silmeyi onayladıktan sonra çağrılır. */
export function forgetGuest() {
  return SecureStore.deleteItemAsync(KEY, OPTIONS);
}
