import { useState } from 'react';

import { useStrings } from '@/shared/i18n';
import { toast } from '@/shared/ui/toast';
import { signInWithApple } from './sign-in';

export function useAppleSignIn(onDone?: () => void) {
  const t = useStrings();
  const [busy, setBusy] = useState(false);
  async function signIn() {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await signInWithApple())) return;
      onDone?.();
      toast(t.signedIn);
    } catch (error) {
      console.warn('Apple ile giriş olmadı', error);
      toast(t.signInFailed);
    } finally {
      setBusy(false);
    }
  }
  return { signIn, busy };
}
