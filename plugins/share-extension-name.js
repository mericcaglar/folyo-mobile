const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const TARGET = 'expo-sharing-extension';
const NAME = '<key>CFBundleDisplayName</key>';

/**
 * Paylaş menüsünde "expo-sharing-extension" değil uygulamanın adı yazsın; expo-sharing bunun için ayar vermiyor.
 * app.json'da expo-sharing'den önce durmalı: son eklenen eklenti ilk çalışır.
 */
module.exports = (config) =>
  withDangerousMod(config, ['ios', (mod) => {
    const file = path.join(mod.modRequest.platformProjectRoot, TARGET, 'Info.plist');
    const plist = fs.readFileSync(file, 'utf8');
    const named = plist.replace(new RegExp(`(${NAME}\\s*<string>)[^<]*`), `$1${mod.name}`);
    if (!plist.includes(NAME)) throw new Error('Paylaş eklentisinin adı değiştirilemedi: expo-sharing dosyası değişmiş.');
    fs.writeFileSync(file, named);
    return mod;
  }]);
