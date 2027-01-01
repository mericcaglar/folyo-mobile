import { useState } from 'react';

import { track } from '@/features/analytics/adjust';
import { errorCode } from '@/shared/api/errors';
import { problemText } from '@/shared/api/problem';
import { useStrings } from '@/shared/i18n';
import { toast, toastDone } from '@/shared/ui/toast';
import { PROVIDER } from './availability';
import { signInWithPhone } from './sign-in';

export function useSignIn(onDone?: () => void) {
  const t = useStrings();
  const [busy, setBusy] = useState(false);
  async function signIn() {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await signInWithPhone())) return;
      track('account_saved');
      onDone?.();
      toastDone(PROVIDER === 'apple' ? t.signedIn : t.signedInGoogle);
    } catch (error) {
      console.warn('Giriş olmadı', error);
      toast(errorCode(error) === 'banned' ? problemText(error, t) : t.signInFailed);
    } finally {
      setBusy(false);
    }
  }
  return { signIn, busy };
}
