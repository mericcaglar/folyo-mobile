import * as SecureStore from 'expo-secure-store';

export type Tokens = { accessToken: string; refreshToken: string; expiresAt: number };

const KEY = 'folyo.tokens.v1';
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainService: 'folyo.tokens',
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export async function readTokens(): Promise<Tokens | null> {
  const saved = await SecureStore.getItemAsync(KEY, OPTIONS);
  return saved ? (JSON.parse(saved) as Tokens) : null;
}
export const writeTokens = (tokens: Tokens) => SecureStore.setItemAsync(KEY, JSON.stringify(tokens), OPTIONS);
export const clearTokens = () => SecureStore.deleteItemAsync(KEY, OPTIONS);
