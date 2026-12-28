const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const forbid = (group, message) => ({
  'no-restricted-imports': ['error', { patterns: [{ group, message }] }],
});

// Katmanlar tek yönlüdür: app -> features -> shared.
module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', 'ios/*', 'android/*', '.expo/*'] },
  { files: ['src/shared/**'], rules: forbid(['@/features/*', '@/app/*'], 'shared hiçbir özelliği tanımaz.') },
  { files: ['src/features/**'], rules: forbid(['@/app/*'], 'Özellikler rota dosyalarını içe aktarmaz.') },
]);
