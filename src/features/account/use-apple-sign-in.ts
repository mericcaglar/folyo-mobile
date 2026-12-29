import { useState } from 'react';

import { track } from '@/features/analytics/adjust';
import { errorCode } from '@/shared/api/errors';
import { problemText } from '@/shared/api/problem';
import { useStrings } from '@/shared/i18n';
import { toast, toastDone } from '@/shared/ui/toast';
import { signInWithApple } from './sign-in';

export function useAppleSignIn(onDone?: () => void) {
  const t = useStrings();
  const [busy, setBusy] = useState(false);
  async function signIn() {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await signInWithApple())) return;
      track('account_saved');
      onDone?.();
      toastDone(t.signedIn);
    } catch (error) {
      console.warn('Apple ile giriş olmadı', error);
      toast(errorCode(error) === 'banned' ? problemText(error, t) : t.signInFailed);
    } finally {
      setBusy(false);
    }
  }
  return { signIn, busy };
}
