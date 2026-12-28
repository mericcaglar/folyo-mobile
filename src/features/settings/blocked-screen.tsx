import { Text, View } from 'react-native';

import { LoadState } from '@/features/discover/load-state';
import { setBlocked, useBlocked } from '@/features/people/api';
import { Avatar } from '@/features/people/avatar';
import { useStrings } from '@/shared/i18n';
import { Empty } from '@/shared/ui/empty';
import { ListScreen } from '@/shared/ui/list-screen';
import { Button, text } from '@/shared/ui/primitives';
import { toast } from '@/shared/ui/toast';

export function BlockedScreen() {
  const t = useStrings();
  const { data, error, refetch } = useBlocked();
  return (
    <ListScreen title={t.blockedPeople}>
      {!data && <LoadState error={error} retry={refetch} />}
      {data?.length === 0 && <Empty character="kopek" face="gulen" size={150} titleSize={22} title={t.nobodyBlocked} style={{ paddingTop: 60 }} />}
      {data?.map((person) => (
        <View key={person.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
          <Avatar url={person.avatarUrl} name={person.username ?? '?'} size={48} />
          <Text numberOfLines={1} style={[text.strong, { flex: 1 }]}>{person.username ? `@${person.username}` : t.guest}</Text>
          <Button tone="secondary" label={t.unblock} style={{ minHeight: 44 }} onPress={() => setBlocked(person.id, false).catch(() => toast(t.actionFailed))} />
        </View>
      ))}
    </ListScreen>
  );
}
