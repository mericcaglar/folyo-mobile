import { Linking } from 'react-native';

import { startAds } from './start';

/** Onay formu gereken ülkede formu, başka yerde telefonun izin sayfasını açar. */
export async function openAdPrivacy() {
  const lib = await startAds();
  if (lib) {
    const { privacyOptionsRequirementStatus } = await lib.AdsConsent.getConsentInfo();
    if (privacyOptionsRequirementStatus === lib.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED) {
      await lib.AdsConsent.showPrivacyOptionsForm();
      return;
    }
  }
  await Linking.openSettings();
}
