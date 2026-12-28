import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { cleanUsername, isUsername } from '@/features/account/username';
import { UsernameField } from '@/features/account/username-field';
import { type Me, updateMe, useMe } from '@/features/people/api';
import { Avatar } from '@/features/people/avatar';
import { api } from '@/shared/api/client';
import { errorCode } from '@/shared/api/errors';
import { queryClient } from '@/shared/api/query';
import { useStrings } from '@/shared/i18n';
import { colors, continuous } from '@/shared/theme';
import { ListScreen } from '@/shared/ui/list-screen';
import { Button, text } from '@/shared/ui/primitives';
import { toast } from '@/shared/ui/toast';

export function EditProfileScreen() {
  const t = useStrings();
  const { data: me } = useMe();
  return <ListScreen title={t.editProfile}>{me?.username && <Form me={me} username={me.username} />}</ListScreen>;
}

function Form({ me, username }: { me: Me; username: string }) {
  const t = useStrings();
  const [name, setName] = useState(username);
  const [bio, setBio] = useState(me.bio ?? '');
  const [busy, setBusy] = useState(false);

  const explain = (error: unknown) => {
    const code = errorCode(error);
    toast(code === 'username_taken' ? t.usernameTaken : code === 'text_not_allowed' || code === 'image_not_allowed' ? t.usernameRude : t.actionFailed);
  };

  async function changePhoto() {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (picked.canceled) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append('image', new File(picked.assets[0].uri) as unknown as Blob, 'avatar.jpg');
      queryClient.setQueryData(['me'], await api<Me>('/me/avatar', { method: 'PUT', body: form }));
    } catch (error) {
      explain(error);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    setBusy(true);
    try {
      await updateMe({ ...(name !== username && { username: name }), bio: bio.trim() || null });
      router.back();
    } catch (error) {
      explain(error);
      setBusy(false);
    }
  }
  return (
    <>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <Avatar url={me.avatarUrl} name={username} size={124} />
        <Button tone="secondary" icon="photo" label={t.pickPhoto} disabled={busy} onPress={changePhoto} style={{ minHeight: 44 }} />
      </View>
      <View style={{ gap: 9 }}>
        <Text style={text.strong}>{t.username}</Text>
        <UsernameField value={name} onChange={(value) => setName(cleanUsername(value))} />
        {!isUsername(name) && <Text style={text.small}>{t.usernameRule}</Text>}
      </View>
      <View style={{ gap: 9 }}>
        <Text style={text.strong}>{t.aboutYou}</Text>
        <TextInput multiline maxLength={120} accessibilityLabel={t.aboutYou} value={bio} onChangeText={setBio} style={[styles.bio, continuous]} />
      </View>
      <Button label={t.save} disabled={busy || !isUsername(name)} onPress={save} />
    </>
  );
}

const styles = StyleSheet.create({
  bio: { minHeight: 96, borderRadius: 22, backgroundColor: colors.surface2, color: colors.text, fontSize: 17, padding: 18, textAlignVertical: 'top' },
});
