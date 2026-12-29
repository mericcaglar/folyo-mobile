#!/bin/sh
# Mağazadaki uygulamaya, yeni sürüm çıkarmadan kod güncellemesi yollar.
# Kullanım: npm run ota -- "ne değişti"
# `eas update` .env dosyalarını okumaz; değerler buradan verilmezse uygulama sunucusunu bulamaz.
set -eu
cd "$(dirname "$0")/.."
[ -n "${1:-}" ] || { echo 'Ne değiştiğini yaz: npm run ota -- "ne değişti"'; exit 1; }
set -a
. ./.env.production
set +a
: "${EXPO_PUBLIC_API_URL:?.env.production içinde sunucu adresi yok}"
npx eas-cli@latest update --channel production --environment production --message "$1"
