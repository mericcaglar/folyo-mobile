const { withDangerousMod, withFinalizedMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const TARGET = 'folyoMessages';
const PLAIN = 'com.apple.product-type.app-extension';
const MESSAGES = `${PLAIN}.messages`;

function setType(mod, from, to) {
  const root = mod.modRequest.platformProjectRoot;
  const folder = fs.readdirSync(root).find((name) => name.endsWith('.xcodeproj'));
  const file = folder && path.join(root, folder, 'project.pbxproj');
  if (!file || !fs.existsSync(file)) return false;
  const project = fs.readFileSync(file, 'utf8');
  const target = new RegExp(`(\\bname = "?${TARGET}"?;(?:(?!\\bisa = )[\\s\\S])*?productType = )"${from.replaceAll('.', '\\.')}";`);
  if (!target.test(project)) return false;
  fs.writeFileSync(file, project.replace(target, `$1"${to}";`));
  return true;
}

/**
 * apple-targets iMessage parçasını sıradan eklenti türüyle kuruyor; Xcode o türde küçük iMessage ikonlarını pakete
 * koymuyor ve App Store yüklemeyi geri çeviriyor (ITMS-90649). Tür en sonda düzeltilir; apple-targets parçayı eski
 * türünden tanıdığı için klasör yeniden üretilirken başta geri alınır.
 */
module.exports = (config) => {
  config = withDangerousMod(config, ['ios', (mod) => {
    setType(mod, MESSAGES, PLAIN);
    return mod;
  }]);
  return withFinalizedMod(config, ['ios', (mod) => {
    if (!setType(mod, PLAIN, MESSAGES)) throw new Error('iMessage parçasının türü ayarlanamadı: apple-targets değişmiş.');
    return mod;
  }]);
};
