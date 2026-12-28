import { NativeTabs } from 'expo-router/native-tabs';

import { useAskName } from '@/features/onboarding/setup-screen';
import { useStrings } from '@/shared/i18n';
import { colors } from '@/shared/theme';

export default function TabLayout() {
  const t = useStrings();
  useAskName();
  // Ekranlar çentik payını kendileri verir; otomatik pay açık kalırsa üstte iki kat boşluk olur.
  return (
    <NativeTabs minimizeBehavior="onScrollDown" tintColor={colors.text} backgroundColor={colors.surface}>
      <NativeTabs.Trigger name="index" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Icon sf={{ default: 'safari', selected: 'safari.fill' }} md="explore" />
        <NativeTabs.Trigger.Label>{t.discover}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="packs" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Icon sf={{ default: 'bag', selected: 'bag.fill' }} md="shopping_bag" />
        <NativeTabs.Trigger.Label>{t.myPacks}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md="person" />
        <NativeTabs.Trigger.Label>{t.profile}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="create" disableAutomaticContentInsets prominent>
        <NativeTabs.Trigger.Icon sf="plus" md="add" />
        <NativeTabs.Trigger.Label>{t.create}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
