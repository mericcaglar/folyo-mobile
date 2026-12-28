import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { cleanUsername, isUsername } from '@/features/account/username';
import { UsernameField } from '@/features/account/username-field';
import { type Me, updateMe, useMe } from '@/features/people/api';
import { Avatar } from '@/features/people/avatar';
import { api } from '@/shared/api/client';
import { errorCode } from '@/shared/api/errors';
import { queryClient } from '@/shared/api/query';
import { characterColor, type CharacterId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Icon } from '@/shared/ui/icon';
import { Button, text, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { Touch } from '@/shared/ui/touch';
import { drawAvatar } from './draw-avatar';

const FACES: CharacterId[] = ['kedi', 'tilki', 'hayalet', 'panda', 'robot', 'penguen', 'uzayli', 'kopek', 'avokado', 'kalp'];

export function EditProfileScreen() {
  const t = useStrings();
  const { data: me } = useMe();
  return (
    <SheetBody>
      <Title size={25}>{t.editProfile}</Title>
      {me?.username && <Form me={me} username={me.username} />}
    </SheetBody>
  );
}

function Form({ me, username }: { me: Me; username: string }) {
  const t = useStrings();
  const [name, setName] = useState(username);
  const [bio, setBio] = useState(me.bio ?? '');
  const [busy, setBusy] = useState(false);
  /** Kaydet'e basılana kadar yüklenmez. */
  const [chosen, setChosen] = useState<{ uri: string } | { character: CharacterId } | null>(null);

  const explain = (error: unknown) => {
    const code = errorCode(error);
    toast(code === 'username_taken' ? t.usernameTaken : code === 'text_not_allowed' || code === 'image_not_allowed' ? t.usernameRude : t.actionFailed);
  };

  async function changePhoto() {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!picked.canceled) setChosen({ uri: picked.assets[0].uri });
  }
  async function save() {
    setBusy(true);
    try {
      if (chosen) {
        const form = new FormData();
        form.append('image', new File('uri' in chosen ? chosen.uri : await drawAvatar(chosen.character)) as unknown as Blob, 'avatar.jpg');
        queryClient.setQueryData(['me'], await api<Me>('/me/avatar', { method: 'PUT', body: form }));
      }
      await updateMe({ ...(name !== username && { username: name }), bio: bio.trim() || null });
      router.back();
    } catch (error) {
      explain(error);
      setBusy(false);
    }
  }
  const photo = chosen && 'uri' in chosen ? chosen.uri : null;
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup" style={styles.wide} contentContainerStyle={{ paddingHorizontal: gutter, gap: 10 }}>
        <Touch accessibilityLabel={t.pickPhoto} disabled={busy} onPress={changePhoto} style={[styles.face, { backgroundColor: colors.surface3 }, photo !== null && styles.on]}>
          {photo ? <Image source={{ uri: photo }} contentFit="cover" style={styles.photo} /> : <Icon name="photo" size={24} />}
        </Touch>
        {!chosen && me.avatarUrl && <View style={[styles.face, styles.on]}><Avatar url={me.avatarUrl} name={username} size={68} /></View>}
        {FACES.map((id) => {
          const on = chosen !== null && 'character' in chosen && chosen.character === id;
          return (
            <Touch
              key={id} feedback="select" disabled={busy} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={t.characterNames[id]}
              onPress={() => setChosen({ character: id })} style={[styles.face, { backgroundColor: characterColor(id) }, on && styles.on]}>
              <Character id={id} face="gulen" size={62} />
            </Touch>
          );
        })}
      </ScrollView>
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
  wide: { marginHorizontal: -gutter, flexGrow: 0, marginVertical: 8 },
  face: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: 'transparent', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  on: { borderColor: colors.text },
  photo: { width: 70, height: 70, borderRadius: 35 },
  bio: { minHeight: 96, borderRadius: 22, backgroundColor: colors.surface2, color: colors.text, fontSize: 17, padding: 18, textAlignVertical: 'top' },
});
