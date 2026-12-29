const { withInfoPlist } = require('expo/config-plugins');

const STORE = ['production', 'testflight'];

/**
 * Mağaza derlemesinde yerel ağ izni durmasın: onu yalnız geliştirme istemcisi kullanır.
 * expo-dev-launcher bunu derlerken silmeye çalışır ama arşivde silinmiyor.
 */
module.exports = (config) =>
  withInfoPlist(config, (mod) => {
    if (STORE.includes(process.env.EAS_BUILD_PROFILE)) {
      delete mod.modResults.NSBonjourServices;
      delete mod.modResults.NSLocalNetworkUsageDescription;
    }
    return mod;
  });
