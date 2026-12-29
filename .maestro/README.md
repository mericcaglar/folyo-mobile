# Maestro akışları

    maestro test .maestro/make-pack.yaml

Akışlar iOS simülatöründe, Türkçe telefonda çalışır; `onboarding` İngilizceyi de tanır.
`onboarding` temiz kurulum ister: misafir hesabı anahtarlıkta kaldığı için `xcrun simctl keychain <cihaz> reset` de gerekir. `discover`, `people` ve `settings` yerel sunucuda en az bir yayınlanmış paket bekler (`.env.development`).
