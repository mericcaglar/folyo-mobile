Pod::Spec.new do |s|
  s.name           = 'ChatShare'
  s.version        = '1.0.0'
  s.summary        = 'Sticker packs to chat apps'
  s.description    = 'Adds sticker packs to WhatsApp, Telegram and iMessage'
  s.license        = 'MIT'
  s.author         = 'folyo'
  s.homepage       = 'https://folyosticker.app'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,swift}'
end
