import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { cleanUsername, isUsername } from '@/features/account/username';
import { UsernameField } from '@/features/account/username-field';
import { type Me, updateMe, useMe } from '@/features/people/api';
import { Avatar } from '@/features/people/avatar';
import { errorCode } from '@/shared/api/errors';
import { problemText } from '@/shared/api/problem';
import { useStrings } from '@/shared/i18n';
import { colors, continuous, gutter } from '@/shared/theme';
import { Button, text, Title } from '@/shared/ui/primitives';
import { SheetBody } from '@/shared/ui/screen';
import { toast } from '@/shared/ui/toast';
import { type Face, FaceOptions, faceStyles, saveFace } from './face-picker';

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
  const [chosen, setChosen] = useState<Face | null>(null);

  const explain = (error: unknown) => {
    const code = errorCode(error);
    toast(code === 'username_taken' ? t.usernameTaken : code === 'text_not_allowed' || code === 'image_not_allowed' ? t.usernameRude : problemText(error, t));
  };

  async function save() {
    setBusy(true);
    try {
      if (chosen) await saveFace(chosen);
      await updateMe({ ...(name !== username && { username: name }), bio: bio.trim() || null });
      router.back();
    } catch (error) {
      explain(error);
      setBusy(false);
    }
  }
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup" style={styles.wide} contentContainerStyle={{ paddingHorizontal: gutter, gap: 10 }}>
        <FaceOptions
          value={chosen} onChange={setChosen} disabled={busy}
          current={!chosen && me.avatarUrl && <View style={[faceStyles.face, faceStyles.on, { width: 76, height: 76, borderRadius: 38 }]}><Avatar url={me.avatarUrl} name={username} size={70} /></View>}
        />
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
  bio: { minHeight: 96, borderRadius: 22, backgroundColor: colors.surface2, color: colors.text, fontSize: 17, padding: 18, textAlignVertical: 'top' },
});
