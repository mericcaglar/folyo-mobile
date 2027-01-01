import * as Apple from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';

import { googleSignIn } from '@/modules/google-sign-in';
import { adoptSession, api } from '@/shared/api/client';
import { queryClient } from '@/shared/api/query';
import { GOOGLE_CLIENT_ID, PROVIDER } from './availability';

type Reply = { userId: string; isNew: boolean; needsUsername: boolean; accessToken: string; refreshToken: string; expiresIn: number };

type Proof = { idToken: string; authorizationCode?: string };

async function askApple(nonce: string): Promise<Proof | null> {
  let credential: Apple.AppleAuthenticationCredential;
  try {
    credential = await Apple.signInAsync({ nonce });
  } catch (error) {
    if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
    throw error;
  }
  if (!credential.identityToken) throw new Error('Apple kimlik vermedi');
  return { idToken: credential.identityToken, authorizationCode: credential.authorizationCode ?? undefined };
}

async function askGoogle(nonce: string): Promise<Proof | null> {
  if (!googleSignIn || !GOOGLE_CLIENT_ID) throw new Error('Google girişi bu derlemede yok');
  const idToken = await googleSignIn.signInAsync(GOOGLE_CLIENT_ID, nonce);
  return idToken ? { idToken } : null;
}

/** Telefonun hesabıyla (Apple ya da Google) giriş. Vazgeçilirse null döner. */
export async function signInWithPhone(): Promise<Reply | null> {
  // Apple'a ve Google'a özeti, sunucuya aslı gider: imzalı kimliği ele geçiren, aslını bilmeden giremez.
  const nonce = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
  const proof = await (PROVIDER === 'apple' ? askApple(hashed) : askGoogle(hashed));
  if (!proof) return null;
  const reply = await api<Reply>('/auth/sign-in', {
    method: 'POST',
    body: { provider: PROVIDER, nonce, ...proof },
  });
  await adoptSession(reply);
  await queryClient.invalidateQueries();
  return reply;
}
