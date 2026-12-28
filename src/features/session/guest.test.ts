import * as Application from 'expo-application';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { loadGuest } from './guest';

const mockKeychain = new Map<string, string>();
let mockRandom = 0;

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
  getItemAsync: jest.fn(async (key: string) => mockKeychain.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => void mockKeychain.set(key, value)),
}));
jest.mock('expo-application', () => ({ getAndroidId: jest.fn(() => 'cihaz-1') }));
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: jest.fn(async (_: string, value: string) => `sha:${value}`),
  getRandomBytesAsync: jest.fn(async () => new Uint8Array(32).fill(++mockRandom)),
}));

beforeEach(() => {
  mockKeychain.clear();
  jest.clearAllMocks();
});
afterEach(() => jest.restoreAllMocks());

test('iOS: silip yükleyince Keychain’deki misafir geri gelir', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const first = await loadGuest(true);
  expect(first.restored).toBe(false);
  expect(first.key).toHaveLength(64);
  expect(await loadGuest(true)).toEqual({ key: first.key, restored: true });
});

test('Android: SecureStore silinse de aynı anahtar türetilir', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const first = await loadGuest(true);
  mockKeychain.clear();
  expect((await loadGuest(true)).key).toBe(first.key);
  expect(Application.getAndroidId).toHaveBeenCalledTimes(2);
});

test('okuma hatasında yeni misafir yazılmaz', async () => {
  jest.mocked(SecureStore.getItemAsync).mockRejectedValueOnce(new Error('kilitli'));
  await expect(loadGuest(true)).rejects.toThrow('kilitli');
  expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
});
