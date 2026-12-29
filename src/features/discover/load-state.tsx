import { router } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { ActivityIndicator } from 'react-native';

import { errorCode, OfflineError } from '@/shared/api/errors';
import { useStrings } from '@/shared/i18n';
import { colors } from '@/shared/theme';
import { buzzLost } from '@/shared/ui/connection-lost';
import { Empty } from '@/shared/ui/empty';
import { Button } from '@/shared/ui/primitives';

/** Liste gelene kadar ya da gelmeyince gösterilen. */
export function LoadState({ error, retry, waiting }: {
  error: Error | null; retry: () => void;
  /** Beklerken gelecek olanın iskeleti; verilmezse çember döner. */
  waiting?: ReactNode;
}) {
  const t = useStrings();
  const offline = error instanceof OfflineError;
  useEffect(() => {
    if (offline) buzzLost();
  }, [offline]);
  if (!error && waiting) return waiting;
  if (!error) return <ActivityIndicator color={colors.textSecondary} style={{ paddingVertical: 60 }} />;
  // Kapatılan hesapta yeniden denemek sonucu değiştirmez.
  if (errorCode(error) === 'banned') return <Empty character="robot" face="uykulu" style={{ paddingVertical: 24 }} title={t.banned} body={t.bannedBody} />;
  return (
    <Empty
      character={offline ? 'bulut' : 'robot'} face={offline ? 'uykulu' : 'saskin'} style={{ paddingVertical: 24 }}
      title={offline ? t.offline : t.serverError} body={offline ? t.offlineBody : t.serverErrorBody}>
      {offline && <Button label={t.makeSticker} onPress={() => router.navigate('/create')} />}
      <Button tone="secondary" label={t.retry} onPress={retry} />
    </Empty>
  );
}
