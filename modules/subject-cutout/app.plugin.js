const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const NAME = 'com.google.mlkit.vision.DEPENDENCIES';

/**
 * Kesme modeli uygulama kurulurken insin, ilk kesimde beklenmesin.
 * Ayar modülün manifestinde duramaz: expo-dev-launcher aynı ada `barcode_ui` yazar ve ikisi çakışır.
 */
module.exports = (config) =>
  withAndroidManifest(config, (next) => {
    AndroidConfig.Manifest.ensureToolsAvailable(next.modResults);
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(next.modResults);
    app['meta-data'] = (app['meta-data'] ?? []).filter((item) => item.$['android:name'] !== NAME);
    app['meta-data'].push({
      $: { 'android:name': NAME, 'android:value': 'subject_segment,barcode_ui', 'tools:replace': 'android:value' },
    });
    return next;
  });
