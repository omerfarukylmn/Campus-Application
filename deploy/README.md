# Kampüs Cepte — Yayın rehberi

Sahibi: Üye 7 (sunucu) · Üye 4 (mağaza derlemesi). Bu rehber üç bölümden oluşur:

1. **Sunucu**: API, veritabanı ve yönetim paneli internete açılır (HTTPS ile).
2. **Mobil derleme**: Android için kurulabilir APK, iOS için TestFlight.
3. **Bakım**: güncelleme, yedek ve kayıtlar.

Komutlar Mac'te Terminal'e, sunucuda `ssh` ile bağlandığınız pencereye yazılır. `<...>` olan yerlere kendi değerinizi yazın.

---

## 1. Sunucu

### 1.1 Ne gerekiyor?

| Ne                | Öneri                                                                    |
| ----------------- | ------------------------------------------------------------------------ |
| Sunucu (VPS)      | Ubuntu 24.04, en az 2 GB RAM, 40 GB disk (Hetzner, DigitalOcean vb.)     |
| Alan adı          | `api.<alanadi>` ve `panel.<alanadi>` (alan adı yoksa ücretsiz: sslip.io) |
| E-posta gönderimi | Brevo hesabı (ücretsiz, günde 300 e-posta)                               |
| Sunucuya erişim   | `ssh root@<sunucu-IP>` ile bağlanabiliyor olmak                          |

### 1.2 Alan adlarını sunucuya yönlendirin

Alan adınızın DNS ayarlarına iki **A kaydı** ekleyin; ikisi de sunucunun IP adresini göstersin:

```
api.<alanadi>     A    <sunucu-IP>
panel.<alanadi>   A    <sunucu-IP>
```

**Alan adınız yoksa:** sslip.io IP adresini alan adına çevirir, hiçbir kayıt gerekmez. IP `203.0.113.10` ise:
`api.203-0-113-10.sslip.io` ve `panel.203-0-113-10.sslip.io` kullanın.

### 1.3 Brevo'dan SMTP bilgisi alın

1. https://www.brevo.com adresinde ücretsiz hesap açın.
2. **Senders, Domains & Dedicated IPs → Senders → Add a sender**: e-postaların gönderileceği adresi ekleyin.
   Gelen doğrulama e-postasındaki bağlantıya tıklayın.
3. **SMTP & API → SMTP** sekmesi: buradaki **Login** (ör. `8a1b2c001@smtp-brevo.com`) ve
   **Generate a new SMTP key** ile oluşturduğunuz anahtarı bir yere not edin.
4. `.env` dosyasındaki `SMTP_URL` şöyle olur (girişteki `@` yerine `%40` yazılır):

```
SMTP_URL=smtp://8a1b2c001%40smtp-brevo.com:<SMTP-anahtarı>@smtp-relay.brevo.com:587
MAIL_FROM="Kampüs Cepte <2. adımda doğruladığınız adres>"
```

5. Ayarı denemek için (bilgisayarınızda `apps/api/.env` ile de çalışır): `pnpm --filter api mail:test adresiniz@ornek.com`.
   Gelmezse Spam klasörüne bakın; API açılırken de SMTP bağlantısının sonucu terminale yazılır.

### 1.4 Sunucuyu hazırlayın (bir kez)

```bash
ssh root@<sunucu-IP>

# Docker'ı kur
curl -fsSL https://get.docker.com | sh

# Güvenlik duvarı: yalnızca SSH, HTTP ve HTTPS açık
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable

# Kodu indir (GitHub kullanıcı adınız ve erişim anahtarı sorulur)
git clone https://github.com/<kullanici>/<depo>.git kampus
cd kampus/deploy
```

### 1.5 Ayar dosyasını doldurun

```bash
cp .env.example .env
openssl rand -hex 24     # çıkan değeri POSTGRES_PASSWORD'e yapıştırın
openssl rand -hex 32     # çıkan değeri JWT_ACCESS_SECRET'a yapıştırın
nano .env                # alan adları, SMTP_URL, MAIL_FROM; kaydet: Ctrl+O, Enter, çık: Ctrl+X
```

`.env` dosyası git'e girmez; içindeki şifreleri kimseyle paylaşmayın.

### 1.6 Başlatın

```bash
docker compose up -d --build        # ilk derleme 5–10 dakika sürer
docker compose ps                   # üç servis de "running" / "healthy" olmalı
curl https://api.<alanadi>/api/v1/health   # {"data":{"status":"ok",...}} dönmeli
```

HTTPS sertifikası ilk istekte otomatik alınır (birkaç saniye). Veritabanı tabloları API açılırken kendiliğinden
kurulur (migration).

### 1.7 Gerçek verileri yükleyin ve ilk yöneticiyi açın

```bash
# Bölümler, önemli linkler, harita noktaları, turlar, yurtlar ve uygulama duyuruları
# (örnek hesaplar ve uydurma içerikler sunucuda YÜKLENMEZ)
docker compose exec api npm run db:seed

# İlk yönetici hesabı: geçici şifre ekrana BİR KEZ yazılır
docker compose exec api npm run create-admin -- <ad.soyad>@firat.edu.tr "<Ad Soyad>"
```

Sonra `https://panel.<alanadi>` adresinden bu hesapla girin. Geçici şifreyi uygulamada
**Profil → Ayarlar → Şifre değiştir**'den değiştirin. Diğer yöneticiler ve moderatörler kayıt olduktan sonra
panelde **Kullanıcılar ve roller**'den yetkilendirilir. Şifre unutulursa aynı komutun sonuna `--yeni-sifre` eklenir.

---

## 2. Mobil derleme (EAS)

Derleme Expo'nun bulut sunucularında (EAS) yapılır; Mac'te Xcode veya Android Studio gerekmez.
Komutlar `apps/mobile` klasöründe çalıştırılır. EAS, depodaki **commit edilmiş** kodu derler.

### 2.1 Expo hesabı ve proje (bir kez)

```bash
cd apps/mobile
npx eas-cli@latest login
npx eas-cli@latest init
```

`init` proje kimliğini `app.json`'a yazar (`extra.eas.projectId`). "Dinamik ayar dosyasına yazamıyorum" derse,
ekrandaki `projectId` değerini `app.json`'da `"expo"` içine şöyle ekleyin:
`"extra": { "eas": { "projectId": "<kimlik>" } }`. Değişikliği commit edin.

### 2.2 Google Haritalar anahtarı (Android)

iPhone'da Apple Haritalar kullanılır, anahtar gerekmez. Android için:

1. https://console.cloud.google.com → yeni proje → **Faturalandırma hesabı** bağlayın (Google zorunlu tutuyor;
   aylık ücretsiz kullanım payı var, öğrenci projesi bu payı aşmaz; yine de **Bütçe uyarısı** kurun).
2. **APIs & Services → Library → Maps SDK for Android → Enable**.
3. **Credentials → Create credentials → API key**. Anahtarı **Android apps** ile sınırlayın:
   paket adı `com.kampuscepte.app`, SHA-1 değeri `npx eas-cli@latest credentials -p android` ekranında görünür
   (ilk derlemeden sonra oluşur).

### 2.3 Derleme ayarları (EAS ortam değişkenleri)

```bash
# Telefonun bağlanacağı API (1.6'daki adres)
npx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL --value https://api.<alanadi>/api/v1 --environment preview --visibility plaintext
npx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL --value https://api.<alanadi>/api/v1 --environment production --visibility plaintext

# Harita anahtarı (2.2)
npx eas-cli@latest env:set --name GOOGLE_MAPS_ANDROID_API_KEY --value <anahtar> --environment preview --visibility sensitive
npx eas-cli@latest env:set --name GOOGLE_MAPS_ANDROID_API_KEY --value <anahtar> --environment production --visibility sensitive
```

Bunlardan biri eksikse derleme baştan durur ve neyin eksik olduğunu Türkçe yazar (`app.config.ts`).

### 2.4 Telefon bildirimleri (push)

- **Android:** https://console.firebase.google.com → proje oluşturun → **Android uygulaması ekle**
  (paket adı `com.kampuscepte.app`) → `google-services.json` dosyasını indirin.
  expo.dev → projeniz → **Environment variables → Add variable**: ad `GOOGLE_SERVICES_JSON`, tür **File**,
  dosyayı yükleyin, `preview` ve `production` ortamlarını seçin.
  Firebase → **Project settings → Service accounts → Generate new private key** ile inen JSON'u
  `npx eas-cli@latest credentials -p android` → **Google Service Account → Push Notifications (FCM V1)**
  adımından yükleyin.
- **iPhone:** ilk iOS derlemesinde EAS "Push Notifications kurulsun mu?" diye sorar; **Evet** deyin.
- İsteğe bağlı: expo.dev → **Account settings → Access tokens** ile oluşturulan anahtarı sunucudaki
  `deploy/.env` içine `EXPO_ACCESS_TOKEN` olarak yazıp `docker compose up -d` çalıştırın.

Push kurulmasa da uygulama çalışır; bildirimler uygulamadaki bildirim kutusunda görünür.

### 2.5 Android APK (herkesin kurabileceği dosya)

```bash
npx eas-cli@latest build -p android --profile preview
```

Derleme bitince bir bağlantı ve karekod verilir. Telefonda bağlantıyı açıp APK'yı indirin ve kurun
("bilinmeyen kaynaklara izin ver" sorulabilir).

### 2.6 iPhone (TestFlight)

Apple Developer hesabı gerekir (yıllık 99 $). Hesap açıldıktan sonra:

```bash
npx eas-cli@latest build -p ios --profile production
npx eas-cli@latest submit -p ios --latest
```

EAS sertifikaları kendisi oluşturur; Apple hesabınızla giriş ister. Yükleme bitince App Store Connect →
**TestFlight**'ta test edecek kişileri e-postalarıyla ekleyin.

### 2.7 Google Play (istenirse)

```bash
npx eas-cli@latest build -p android --profile production   # mağaza için AAB dosyası
npx eas-cli@latest submit -p android --latest
```

Google Play geliştirici hesabı (bir kez 25 $) gerekir. İlk yüklemeyi Play Console'dan elle yapmanız istenebilir.

### 2.8 Yeni sürüm

Kullanıcıya görünen sürüm `app.json` → `"version"` (ör. `1.0.1`). Derleme numarasını EAS kendisi artırır.

---

## 3. Bakım

```bash
cd kampus/deploy

# Güncelleme: yeni kodu al, yeniden derle (migration'lar kendiliğinden uygulanır)
git pull && docker compose up -d --build

# Kayıtlar (hata ararken)
docker compose logs -f api

# Veritabanı yedeği (her gün almanız önerilir)
docker compose exec -T postgres pg_dump -U kampus kampus | gzip > ~/yedek-$(date +%F).sql.gz

# Fotoğrafların yedeği
docker run --rm -v kampus_uploads:/data -v ~:/yedek alpine tar czf /yedek/fotograflar-$(date +%F).tgz -C /data .

# Yedekten geri dönme (DİKKAT: mevcut veritabanının üzerine yazar)
gunzip -c ~/yedek-<tarih>.sql.gz | docker compose exec -T postgres psql -U kampus kampus
```

Her gece otomatik yedek için sunucuda `crontab -e` ile şu satırı ekleyin:

```
0 3 * * * cd /root/kampus/deploy && docker compose exec -T postgres pg_dump -U kampus kampus | gzip > /root/yedek-$(date +\%F).sql.gz
```

Fotoğrafları ileride Cloudflare R2'ye taşımak isterseniz kod değişmez: `.env`'de `MEDIA_DRIVER=s3` yapıp
`S3_*` ve `MEDIA_PUBLIC_URL` alanlarını doldurmanız yeterli.
