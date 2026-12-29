const { withAppBuildGradle } = require('expo/config-plugins');

const { gamAdapter, sdkVersions } = require('@react-native-google-mobile-ads/vungle/package.json');

/**
 * Liftoff (Vungle) adaptörünü Android uygulamasına ekler.
 *
 * Paketin Android tarafında ReactPackage sınıfı yok; Expo autolinking böyle paketleri sessizce atlıyor
 * ve adaptör derlemeye hiç girmiyor. iOS'ta sorun yok, pod'u autolinking ekliyor.
 * Sürüm paketin kendisinden okunur, paket güncellenince burası da güncellenir.
 */
module.exports = (config) =>
  withAppBuildGradle(config, (gradle) => {
    const artifact = `${gamAdapter.androidArtifact}:${sdkVersions.android.googleMobileAdsMediation}`;
    const { contents } = gradle.modResults;
    if (contents.includes(gamAdapter.androidArtifact)) return gradle;

    const next = contents.replace(/^dependencies \{$/m, `dependencies {\n    implementation("${artifact}")`);
    if (next === contents) throw new Error('vungle-android-adapter: app/build.gradle içinde dependencies bloğu yok');
    gradle.modResults.contents = next;
    return gradle;
  });
