#!/usr/bin/env bash
# Telefonda uzaktan deneme — Sahibi: Üye 4 (mobil) · Üye 7 (altyapı)
#   pnpm phone
# API ve yönetim paneli Cloudflare tüneliyle, uygulama Expo tüneliyle internete açılır. Böylece farklı
# evlerdeki arkadaşlar Expo Go ile aynı uygulamayı ve aynı veritabanını dener. Bu Mac açık ve betik
# çalıştığı sürece çalışır; Ctrl+C ile hepsi kapanır. Adresler her açılışta değişir.
# Aynı Wi-Fi'deyseniz buna gerek yok: pnpm dev:api ve pnpm dev:mobile yeterli.
set -euo pipefail
cd "$(dirname "$0")/.."

say() { printf '\n\033[1m%s\033[0m\n' "$1"; }
fail() { printf '\n\033[31m✗ %s\033[0m\n' "$1" >&2; exit 1; }

command -v cloudflared >/dev/null 2>&1 || fail "cloudflared kurulu değil. Bir kez çalıştırın: brew install cloudflared"
command -v docker >/dev/null 2>&1 || fail "Docker bulunamadı. Docker Desktop'ı açın."
for port in 3000 5173 8081; do
  if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
    fail "$port numaralı kapı kullanımda. Diğer pencerelerdeki pnpm dev:api / dev:admin / dev:mobile'ı kapatın (Ctrl+C)."
  fi
done

LOGS="$(mktemp -d)"
PIDS=()
# Arka plandaki her iş kendi süreç grubunda çalışsın; kapanışta grubu (alt süreçleriyle) durdururuz
set -m
cleanup() {
  for pid in "${PIDS[@]:-}"; do
    [ -n "$pid" ] && { kill -- "-$pid" 2>/dev/null || kill "$pid" 2>/dev/null || true; }
  done
}
trap cleanup EXIT

# Cloudflare'in hesap gerektirmeyen geçici tüneli; çıktısındaki https://….trycloudflare.com adresi TUNNEL_URL'e yazılır
TUNNEL_URL=""
open_tunnel() {
  local port="$1" log="$LOGS/tunnel-$1.log"
  TUNNEL_URL=""
  cloudflared tunnel --no-autoupdate --url "http://localhost:$port" >"$log" 2>&1 &
  PIDS+=("$!")
  for _ in $(seq 1 40); do
    TUNNEL_URL="$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$log" | head -n 1 || true)"
    [ -n "$TUNNEL_URL" ] && return 0
    sleep 1
  done
  fail "Tünel açılamadı (kapı $port). Ayrıntı: $log"
}

say "1/5 Veritabanı ve e-posta yakalayıcı başlatılıyor"
docker compose up -d

say "2/5 Tüneller açılıyor"
open_tunnel 3000
API_URL="$TUNNEL_URL"
open_tunnel 5173
PANEL_URL="$TUNNEL_URL"

say "3/5 API başlatılıyor"
# Fotoğraf adresleri tünel adresiyle üretilsin (telefonlar sunucuya bu adresle ulaşır)
MEDIA_PUBLIC_URL="$API_URL" pnpm --filter api start:dev >"$LOGS/api.log" 2>&1 &
PIDS+=("$!")
for _ in $(seq 1 90); do
  curl -fsS "http://localhost:3000/api/v1/health" >/dev/null 2>&1 && break
  sleep 1
done
curl -fsS "http://localhost:3000/api/v1/health" >/dev/null 2>&1 || fail "API açılmadı. Ayrıntı: $LOGS/api.log"

say "4/5 Yönetim paneli başlatılıyor"
VITE_API_URL="$API_URL/api/v1" pnpm --filter admin dev >"$LOGS/admin.log" 2>&1 &
PIDS+=("$!")

say "5/5 Uygulama hazırlanıyor"
cat <<EOF

  API ........ $API_URL/api/v1
  Panel ...... $PANEL_URL
  E-postalar . http://localhost:8025  (kayıt ve şifre kodları buraya düşer)
  Kayıtlar ... $LOGS

  Telefonda: Expo Go uygulamasını açın, birazdan çıkacak karekodu okutun
  (iPhone'da Kamera ile). Uzaktaki arkadaşlara karekodun ekran görüntüsünü
  veya "exp://" ile başlayan adresi gönderin. İlk açılış 1-2 dakika sürebilir.
  Kapatmak için: Ctrl+C

EOF
# İlk seferde @expo/ngrok kurulsun mu diye sorar: "Y" deyin
EXPO_PUBLIC_API_URL="$API_URL/api/v1" pnpm --filter mobile exec expo start --tunnel --clear
