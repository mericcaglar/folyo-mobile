import { getLocales } from 'expo-localization';
import { StyleSheet, Text } from 'react-native';

import { updateMe } from '@/features/people/api';
import { currentLanguage, useStrings } from '@/shared/i18n';
import { type Language, updateSettings, useSettings } from '@/shared/settings';
import { colors } from '@/shared/theme';
import { Icon } from '@/shared/ui/icon';
import { ListScreen } from '@/shared/ui/list-screen';
import { text } from '@/shared/ui/primitives';
import { Row, Rows } from '@/shared/ui/rows';

const NAMES = { tr: 'Türkçe', en: 'English' };
const NEXT = ['Español', 'Português', 'Deutsch', 'العربية'];

export function LanguageScreen() {
  const t = useStrings();
  const chosen = useSettings((s) => s.language);
  const phone: Language = getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en';

  function choose(language: Language | null) {
    updateSettings({ language });
    // Bildirimler bu dilde gelir; ağ yoksa bir sonraki açılışta eşitlenir.
    updateMe({ locale: currentLanguage() }).catch(() => {});
  }
  const mark = (on: boolean) => (on ? <Icon name="check" weight={3} /> : null);
  return (
    <ListScreen title={t.language}>
      <Rows>
        <Row title={t.phoneLanguage} detail={t.phoneLanguageNow(NAMES[phone])} selected={chosen === null} right={mark(chosen === null)} onPress={() => choose(null)} />
        <Row title={NAMES.tr} detail={t.languageNames.tr} selected={chosen === 'tr'} right={mark(chosen === 'tr')} onPress={() => choose('tr')} />
        <Row title={NAMES.en} detail={t.languageNames.en} selected={chosen === 'en'} right={mark(chosen === 'en')} onPress={() => choose('en')} />
      </Rows>
      <Rows title={t.nextLanguages}>
        {NEXT.map((name) => <Text key={name} style={styles.next}>{name}</Text>)}
      </Rows>
      <Text style={[text.small, { fontSize: 14, textAlign: 'center' }]}>{t.languageNote}</Text>
    </ListScreen>
  );
}

const styles = StyleSheet.create({ next: { color: colors.textSecondary, fontSize: 16, fontWeight: '600', paddingHorizontal: 16, paddingVertical: 16, textAlign: 'left' } });
