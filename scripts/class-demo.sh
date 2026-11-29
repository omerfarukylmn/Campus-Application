#!/usr/bin/env bash
# Sınıfta sunum — Sahibi: Üye 4 (mobil) · Üye 7 (altyapı)
#   pnpm sinif            gerekirse uygulamanın web sürümünü derler, sonra açar
#   pnpm sinif --derle    web sürümünü her durumda yeniden derler
# Uygulamanın web sürümü ve API, Cloudflare tüneliyle TEK adresten internete açılır. Sınıftakiler
# karekodu okutup uygulamayı telefonun tarayıcısında açar: kurulum, Expo Go ya da Expo hesabı gerekmez,
# aynı Wi-Fi'de olmak da gerekmez. Veritabanı bu bilgisayarda kalır.
# Bu Mac açık ve betik çalıştığı sürece çalışır; Ctrl+C ile hepsi kapanır. Adres her açılışta değişir.
set -euo pipefail
cd "$(dirname "$0")/.."

say() { printf '\n\033[1m%s\033[0m\n' "$1"; }
warn() { printf '\033[33m! %s\033[0m\n' "$1"; }
fail() { printf '\n\033[31m✗ %s\033[0m\n' "$1" >&2; exit 1; }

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

FORCE_BUILD=0
[ "${1:-}" = "--derle" ] && FORCE_BUILD=1
API_PORT="$(free_port 3000)"
WEB_PORT="$(free_port 8090)"
WEB_DIR="apps/mobile/dist/web"
STAMP_FILE="apps/mobile/dist/web.surum"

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

say "1/5 Veritabanı başlatılıyor"
docker compose up -d

say "2/5 Uygulamanın web sürümü"
# Kod değişmediyse önceki derleme kullanılır (sunum sırasında yeniden açmak hızlı olsun)
STAMP="$({
  git rev-parse HEAD
  git diff HEAD -- apps/mobile packages
  git ls-files --others --exclude-standard -- apps/mobile packages
} 2>/dev/null | cksum)"
if [ "$FORCE_BUILD" = 1 ] || [ ! -f "$WEB_DIR/index.html" ] || [ "$(cat "$STAMP_FILE" 2>/dev/null)" != "$STAMP" ]; then
  echo "Derleniyor (1-3 dakika)..."
  rm -rf "$WEB_DIR" "$STAMP_FILE"
  # Göreli API adresi: uygulama, açıldığı adresin /api/v1 yoluna bağlanır (tünel adresi değişse de)
  CI=1 EXPO_PUBLIC_API_URL=/api/v1 pnpm --filter mobile exec expo export --platform web --output-dir dist/web \
    >"$LOGS/web-build.log" 2>&1 || fail "Web sürümü derlenemedi. Ayrıntı: $LOGS/web-build.log"
  printf '%s' "$STAMP" >"$STAMP_FILE"
else
  echo "Kod değişmemiş, önceki derleme kullanılıyor (yeniden derlemek için: pnpm sinif --derle)"
fi

say "3/5 Tünel açılıyor"
TUNNEL_LOG="$LOGS/tunnel.log"
cloudflared tunnel --no-autoupdate --url "http://localhost:$WEB_PORT" >"$TUNNEL_LOG" 2>&1 &
PIDS+=("$!")
URL=""
for _ in $(seq 1 40); do
  URL="$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" | head -n 1 || true)"
  [ -n "$URL" ] && break
  sleep 1
done
[ -n "$URL" ] || fail "Tünel açılamadı. İnternet bağlantısını kontrol edin. Ayrıntı: $TUNNEL_LOG"

say "4/5 API başlatılıyor"
# Fotoğraf adresleri tünel adresiyle üretilsin (telefonlar sunucuya bu adresle ulaşır)
PORT="$API_PORT" MEDIA_PUBLIC_URL="$URL" pnpm --filter api start:dev >"$LOGS/api.log" 2>&1 &
PIDS+=("$!")
for _ in $(seq 1 120); do
  curl -fsS "http://localhost:$API_PORT/api/v1/health" >/dev/null 2>&1 && break
  sleep 1
done
curl -fsS "http://localhost:$API_PORT/api/v1/health" >/dev/null 2>&1 || fail "API açılmadı. Ayrıntı: $LOGS/api.log"

say "5/5 Web sunucusu başlatılıyor"
node scripts/class-server.mjs --dir "$WEB_DIR" --port "$WEB_PORT" --api "http://localhost:$API_PORT" \
  --public-url "$URL" >"$LOGS/web-server.log" 2>&1 &
PIDS+=("$!")
for _ in $(seq 1 20); do
  curl -fsS "http://localhost:$WEB_PORT/api/v1/health" >/dev/null 2>&1 && break
  sleep 1
done
curl -fsS "http://localhost:$WEB_PORT/api/v1/health" >/dev/null 2>&1 || fail "Web sunucusu açılmadı. Ayrıntı: $LOGS/web-server.log"
# Yeni tünel adresinin internette duyulması birkaç saniye sürebilir
printf 'Tünel deneniyor'
for _ in $(seq 1 30); do
  curl -fsS "$URL/api/v1/health" >/dev/null 2>&1 && { printf ' ✓\n'; break; }
  printf '.'
  sleep 2
done
curl -fsS "$URL/api/v1/health" >/dev/null 2>&1 || warn "Tünel henüz cevap vermiyor; bir dakika sonra telefondan deneyin."

# Sunum boyunca Mac uykuya geçmesin (betik kapanınca bu da kapanır)
if command -v caffeinate >/dev/null 2>&1; then
  caffeinate -dims -w $$ &
  PIDS+=("$!")
fi

case "$(mail_mode)" in
  gercek) MAIL_TEXT="Doğrulama kodları kişinin gerçek e-posta adresine gider (Brevo, günde 300 e-posta)" ;;
  mailpit) MAIL_TEXT="DİKKAT: kodlar http://localhost:8025 adresine düşer, öğrencilere GİTMEZ (apps/api/.env → SMTP_URL)" ;;
  *) MAIL_TEXT="DİKKAT: SMTP_URL boş; kodlar yalnızca API kaydına yazılır, öğrencilere GİTMEZ" ;;
esac

cat <<EOF

  Uygulama ... $URL
  Karekod .... http://localhost:$WEB_PORT/karekod   (projeksiyona bunu yansıtın)
  E-posta .... $MAIL_TEXT
  Kayıtlar ... $LOGS

EOF
node scripts/class-server.mjs --qr "$URL"
cat <<EOF

  Telefonda: kamerayla karekodu okutun, uygulama tarayıcıda açılır.
  Bu Mac'i kapatmayın; kapak açık ve şarjda kalsın. Kapatmak için: Ctrl+C

EOF
command -v open >/dev/null 2>&1 && open "http://localhost:$WEB_PORT/karekod" || true
wait
