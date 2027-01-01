import { requireOptionalNativeModule } from 'expo';

type NativeGoogleSignIn = {
  /** İmzalı kimlik belgesi; kişi vazgeçerse null. `nonce` belgeye olduğu gibi yazılır. */
  signInAsync(clientId: string, nonce: string): Promise<string | null>;
  /** Telefonun "son seçilen hesap" bilgisini siler. */
  signOutAsync(): Promise<void>;
};

/** Yalnız Android'de var; iPhone'da ve modülü içermeyen eski derlemede null. */
export const googleSignIn = requireOptionalNativeModule<NativeGoogleSignIn>('GoogleSignIn');
