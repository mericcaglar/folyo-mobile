import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { Person } from '@/features/discover/api';
import { compact } from '@/shared/format';
import { useLanguage, useStrings } from '@/shared/i18n';
import { text } from '@/shared/ui/primitives';
import { Touch } from '@/shared/ui/touch';
import { Avatar } from './avatar';

export function PersonRow({ person }: { person: Person }) {
  const t = useStrings();
  const language = useLanguage();
  return (
    <Touch
      accessibilityLabel={`@${person.username}`} style={styles.row}
      onPress={() => router.push({ pathname: '/u/[username]', params: { username: person.username } })}>
      <Avatar url={person.avatarUrl} name={person.username} size={52} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={text.strong}>@{person.username}</Text>
        {person.takeCount > 0 && <Text style={text.small}>{t.gotIt(compact(person.takeCount, language))}</Text>}
      </View>
    </Touch>
  );
}

const styles = StyleSheet.create({ row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 13 } });
