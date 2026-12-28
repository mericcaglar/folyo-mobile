/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'imessage',
  name: 'folyoMessages',
  displayName: 'Folyo',
  bundleIdentifier: '.messages',
  deploymentTarget: '16.4',
  frameworks: ['Messages'],
  entitlements: {
    'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'],
  },
});
