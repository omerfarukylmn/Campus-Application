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
# apps/api/.env'deki SMTP_URL'e göre doğrulama kodlarının nereye gittiği
mail_mode() {
  local smtp
  smtp="$(grep -E '^SMTP_URL=' apps/api/.env 2>/dev/null | tail -n 1 | cut -d= -f2- | tr -d "\"'" || true)"
  case "$smtp" in
    "") echo "log" ;;
    *localhost:1025* | *127.0.0.1:1025*) echo "mailpit" ;;
    *) echo "gercek" ;;
  esac
}

command -v cloudflared >/dev/null 2>&1 || fail "cloudflared kurulu değil. Bir kez çalıştırın: brew install cloudflared"
command -v docker >/dev/null 2>&1 || fail "Docker bulunamadı. Docker Desktop'ı açın."
port_busy() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
# İstenen kapı doluysa (başka pencerede açık kalmış bir sunucu vb.) sıradaki boş kapıyı kullanır
free_port() {
  local port="$1" last=$(($1 + 20))
  while [ "$port" -le "$last" ]; do
    port_busy "$port" || { printf '%s' "$port"; return 0; }
    port=$((port + 1))
  done
  fail "$1-$last arasında boş kapı yok. Diğer pencerelerdeki pnpm dev:* komutlarını kapatın (Ctrl+C)."
}
API_PORT="$(free_port 3000)"
PANEL_PORT="$(free_port 5173)"
METRO_PORT="$(free_port 8081)"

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
open_tunnel "$API_PORT"
API_URL="$TUNNEL_URL"
open_tunnel "$PANEL_PORT"
PANEL_URL="$TUNNEL_URL"

say "3/5 API başlatılıyor"
# Fotoğraf adresleri tünel adresiyle üretilsin (telefonlar sunucuya bu adresle ulaşır)
PORT="$API_PORT" MEDIA_PUBLIC_URL="$API_URL" pnpm --filter api start:dev >"$LOGS/api.log" 2>&1 &
PIDS+=("$!")
for _ in $(seq 1 90); do
  curl -fsS "http://localhost:$API_PORT/api/v1/health" >/dev/null 2>&1 && break
  sleep 1
done
curl -fsS "http://localhost:$API_PORT/api/v1/health" >/dev/null 2>&1 || fail "API açılmadı. Ayrıntı: $LOGS/api.log"

say "4/5 Yönetim paneli başlatılıyor"
VITE_API_URL="$API_URL/api/v1" pnpm --filter admin exec vite --port "$PANEL_PORT" --strictPort >"$LOGS/admin.log" 2>&1 &
PIDS+=("$!")

say "5/5 Uygulama hazırlanıyor"
case "$(mail_mode)" in
  gercek) MAIL_TEXT="kayıt ve şifre kodları kişinin gerçek e-posta adresine gider (Brevo)" ;;
  mailpit) MAIL_TEXT="http://localhost:8025  (kayıt ve şifre kodları buraya düşer)" ;;
  *) MAIL_TEXT="SMTP_URL boş; kodlar yalnızca API kaydına yazılır (Kayıtlar klasörü → api.log)" ;;
esac
cat <<EOF

  API ........ $API_URL/api/v1
  Panel ...... $PANEL_URL
  E-postalar . $MAIL_TEXT
  Kayıtlar ... $LOGS

  Telefonda: Expo Go uygulamasını açın, birazdan çıkacak karekodu okutun
  (iPhone'da Kamera ile). Uzaktaki arkadaşlara karekodun ekran görüntüsünü
  veya "exp://" ile başlayan adresi gönderin. İlk açılış 1-2 dakika sürebilir.
  Kapatmak için: Ctrl+C

EOF
# İlk seferde @expo/ngrok kurulsun mu diye sorar: "Y" deyin
EXPO_PUBLIC_API_URL="$API_URL/api/v1" pnpm --filter mobile exec expo start --tunnel --clear --port "$METRO_PORT"
