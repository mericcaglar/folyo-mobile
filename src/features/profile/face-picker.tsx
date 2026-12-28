import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { preparePhoto } from '@/features/create/pick-photo';
import type { Me } from '@/features/people/api';
import { api } from '@/shared/api/client';
import { queryClient } from '@/shared/api/query';
import { characterColor, type CharacterId } from '@/shared/characters';
import { useStrings } from '@/shared/i18n';
import { colors } from '@/shared/theme';
import { Character } from '@/shared/ui/character';
import { Icon } from '@/shared/ui/icon';
import { Touch } from '@/shared/ui/touch';
import { drawAvatar } from './draw-avatar';

/** Seçilen profil resmi: galeriden fotoğraf ya da bir karakter. */
export type Face = { uri: string } | { character: CharacterId };

const FACES: CharacterId[] = ['kedi', 'tilki', 'hayalet', 'panda', 'robot', 'penguen', 'uzayli', 'kopek', 'avokado', 'kalp', 'tavsan'];

export async function saveFace(face: Face) {
  const form = new FormData();
  form.append('image', new File('uri' in face ? (await preparePhoto(face.uri)).uri : await drawAvatar(face.character)) as unknown as Blob, 'avatar.jpg');
  queryClient.setQueryData(['me'], await api<Me>('/me/avatar', { method: 'PUT', body: form }));
}

/** Fotoğraf kutusu ve karakterler. Yerleşimi saran verir; `current` şimdiki resim için fotoğraf kutusundan sonra durur. */
export function FaceOptions({ value, onChange, size = 76, disabled, current }: {
  value: Face | null; onChange: (face: Face) => void; size?: number; disabled?: boolean; current?: ReactNode;
}) {
  const t = useStrings();
  const photo = value && 'uri' in value ? value.uri : null;
  const circle = { width: size, height: size, borderRadius: size / 2 };
  async function pick() {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!picked.canceled) onChange({ uri: picked.assets[0].uri });
  }
  return (
    <>
      <Touch accessibilityLabel={t.pickPhoto} disabled={disabled} onPress={pick} style={[faceStyles.face, circle, { backgroundColor: colors.surface3 }, photo !== null && faceStyles.on]}>
        {photo ? <Image source={{ uri: photo }} contentFit="cover" style={{ width: '100%', height: '100%', borderRadius: size / 2 }} /> : <Icon name="photo" size={24} />}
      </Touch>
      {current}
      {FACES.map((id) => {
        const on = value !== null && 'character' in value && value.character === id;
        return (
          <Touch
            key={id} feedback="select" disabled={disabled} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={t.characterNames[id]}
            onPress={() => onChange({ character: id })} style={[faceStyles.face, circle, { backgroundColor: characterColor(id) }, on && faceStyles.on]}>
            <Character id={id} face="gulen" size={size * 0.82} />
          </Touch>
        );
      })}
    </>
  );
}

export const faceStyles = StyleSheet.create({
  face: { borderWidth: 3, borderColor: 'transparent', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  on: { borderColor: colors.text },
});
