import * as Apple from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';

import { adoptSession, api } from '@/shared/api/client';
import { queryClient } from '@/shared/api/query';

type Reply = { userId: string; isNew: boolean; needsUsername: boolean; accessToken: string; refreshToken: string; expiresIn: number };

/** Vazgeçilirse null döner. */
export async function signInWithApple(): Promise<Reply | null> {
  // Apple'a özeti, sunucuya aslı gider: imzalı kimliği ele geçiren, aslını bilmeden giremez.
  const nonce = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
  let credential: Apple.AppleAuthenticationCredential;
  try {
    credential = await Apple.signInAsync({ nonce: hashed });
  } catch (error) {
    if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
    throw error;
  }
  if (!credential.identityToken) throw new Error('Apple kimlik vermedi');
  const reply = await api<Reply>('/auth/sign-in', {
    method: 'POST',
    body: { provider: 'apple', idToken: credential.identityToken, nonce, authorizationCode: credential.authorizationCode ?? undefined },
  });
  await adoptSession(reply);
  await queryClient.invalidateQueries();
  return reply;
}
