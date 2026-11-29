# Kampüs Cepte

7 kişilik ekibin geliştirdiği Fırat Üniversitesi kampüs mobil uygulaması: REST API, mobil uygulama ve web yönetim paneli tek depoda.

| Klasör               | İçerik                               | Teknoloji                                 |
| -------------------- | ------------------------------------ | ----------------------------------------- |
| `apps/api`           | REST API                             | NestJS 12, Prisma 7, PostgreSQL + PostGIS |
| `apps/mobile`        | iOS ve Android uygulaması            | Expo SDK 57, Expo Router                  |
| `apps/admin`         | Web yönetim paneli                   | React 19, Vite 8, Ant Design 6            |
| `packages/shared`    | Ortak enum, tip ve biçimlendiriciler | TypeScript                                |
| `packages/api-types` | Swagger'dan üretilen API tipleri     | openapi-typescript                        |
| `design/make`        | Figma Make tasarım kodu (örnek)      | yalnızca okunur, uygulamaya girmez        |
| `deploy`             | Sunucu kurulumu ve yayın rehberi     | Docker Compose, Caddy (HTTPS)             |

## Ekip

| Üye   | Kişi                 | GitHub           | Sorumlu olduğu bölümler                                                                | Ek rol                            |
| ----- | -------------------- | ---------------- | -------------------------------------------------------------------------------------- | --------------------------------- |
| Üye 1 | Ömer Faruk Yelman    | @omerfarukylmn   | Anasayfa, önemli linkler, duyurular, bildirimler, arama                                | Proje yöneticisi, tasarım sistemi |
| Üye 2 | Tayyar Efe İnce      | @efe-ince23      | Giriş/kayıt, kullanıcılar ve roller, profil                                            | Backend lead                      |
| Üye 3 | Metin Deder          | @metindeder      | Etkinlikler, topluluklar, push bildirimleri                                            | Push altyapısı                    |
| Üye 4 | Gurbet Fidan         | @4613GURBET      | Harita, turlar                                                                         | Mobil mimari lead, mağaza yayını  |
| Üye 5 | Helin Mengüoğlu      | @HelinMengulogul | Yemekhane, indirim ve kampanyalar                                                      | —                                 |
| Üye 6 | Maral Lizge Çalışkan | @marallizge      | Yurtlar, yorum ve puan, şikayet/moderasyon                                             | Test ve kalite lead               |
| Üye 7 | Elif Gül Söylemez    | @elif-12         | İlanlar (ev eşyası, ev arkadaşı, kayıp eşya), fotoğraf yükleme, sunucu sağlık kontrolü | DevOps (Docker, CI, sunucu)       |

**Kod yazmadan önce `AGENTS.md` dosyasını okuyun.** Klasör sahipliği, isimlendirme, API sözleşmesi ve yapay zeka
araçlarının uyacağı kurallar oradadır. Kullandığınız yapay zeka aracı bu dosyayı otomatik okur
(Claude Code → `CLAUDE.md`, Cursor → `.cursor/rules/`, Copilot → `.github/copilot-instructions.md`, Codex → `AGENTS.md`);
ChatGPT veya Gemini kullanıyorsanız dosyanın içeriğini proje/Gem talimatlarına yapıştırın.

## Gereksinimler

- Node.js 22 (`nvm use`)
- pnpm 10: `corepack enable`
- Docker Desktop (PostgreSQL ve e-posta yakalayıcı Mailpit için)
- Telefonda deneme için Expo Go uygulaması

## Kurulum

```bash
pnpm install                     # bağımlılıklar + ortak paket derlemesi + Prisma istemcisi
docker compose up -d             # PostgreSQL (PostGIS), Mailpit
cp apps/api/.env.example apps/api/.env
cp apps/mobile/.env.example apps/mobile/.env
cp apps/admin/.env.example apps/admin/.env
pnpm --filter api db:migrate     # migration'ları veritabanına uygular
pnpm --filter api db:seed        # örnek veri
```

> **İlk migration'ı yalnızca Üye 2 oluşturur** (`pnpm --filter api db:migrate --name init`) ve `develop`'a gönderir.
> Diğer üyeler bunu çekip yukarıdaki komutları çalıştırır. Aynı anda birden fazla kişinin `init` oluşturması çakışma yaratır.

## Çalıştırma

```bash
pnpm dev:api       # http://localhost:3000/api/v1 · Swagger: http://localhost:3000/api/docs
pnpm dev:admin     # http://localhost:5173
pnpm dev:mobile    # karekodu Expo Go ile okutun (bkz. Telefonda deneme)
```

Örnek veriyle (`pnpm --filter api db:seed`) şu yerel hesaplar gelir; hepsinin şifresi `kampus2026`:

| E-posta                        | Rol                           |
| ------------------------------ | ----------------------------- |
| `admin@firat.edu.tr`           | Yönetici                      |
| `omerfarukyelman@firat.edu.tr` | Yönetici + öğrenci + personel |
| `moderator@firat.edu.tr`       | Moderatör + öğrenci           |
| `kulup@firat.edu.tr`           | Öğrenci, topluluk yöneticisi  |
| `isletme@firat.edu.tr`         | Öğrenci, işletme sahibi       |
| `personel@firat.edu.tr`        | Personel                      |
| `ayse.yilmaz@firat.edu.tr`     | Öğrenci                       |
| `mert.kaya@firat.edu.tr`       | Öğrenci                       |
| `zeynep.demir@firat.edu.tr`    | Öğrenci                       |

Kayıt ve şifre sıfırlama kodları gerçek e-postaya gitmez; `docker compose` ile gelen Mailpit'e düşer:
http://localhost:8025. Swagger'da denemek için `POST /auth/login` yanıtındaki `accessToken`'ı **Authorize**
butonuna yapıştırın (hızlı test token'ı: `pnpm --filter api dev-token ADMIN`).

## Depo ayarları (bir kez, depo sahibi)

Özel depoda `CODEOWNERS` ve korumalı dallar yalnızca GitHub Pro veya Team planında çalışır.
Öğrenciler GitHub Pro'yu [GitHub Student Developer Pack](https://education.github.com/pack) ile ücretsiz alır.

1. Depo sahibi Student Developer Pack'e üniversite e-postasıyla başvurur.
2. `develop` dalını oluşturur: `git checkout -b develop && git push -u origin develop`
3. Settings → Branches → `main` ve `develop` için kural ekler:
   - Require a pull request before merging, en az 1 onay
   - Require review from Code Owners
   - Require status checks to pass → `check` (CI)
4. Settings → General → Default branch: `develop`

GitHub kişinin kendi PR'ını onaylamasına izin vermediği için `CODEOWNERS`'ta her dosyanın bir sahibi ve bir inceleme eşi var:
Ömer ↔ Helin, Metin ↔ Gurbet; Tayyar, Maral ve Elif üçlü grup. Kendi dosyanı değiştiren PR'ı eşin (üçlüde diğer ikisinden biri) onaylar.

## Günlük akış

1. `develop`'tan dal açın: `git checkout -b feature/<modul>-<kisa-ad>`
2. Yalnızca kendi modülünüzün dosyalarında çalışın (bkz. `AGENTS.md` → sahiplik tablosu).
3. DTO değiştirdiyseniz: `pnpm gen:api` (openapi.json ve api-types güncellenir, ikisini de commit edin).
4. Göndermeden önce: `pnpm check` (lint + biçim + tip + test).
5. PR açın; şablondaki bitti tanımını doldurun. `CODEOWNERS` ilgili sahibin onayını ister.

## Örnek modül

`links` modülü üç katmanda da tam yazılmış örnektir; yeni bir modül yazarken buradan kopyalayın:

- API: `apps/api/src/modules/links` (public + admin controller, servis, DTO, hata kodları, testler)
- Mobil: `apps/mobile/src/features/links` (TanStack Query hook'u, yükleniyor/boş/hata durumlu bileşen)
- Panel: `apps/admin/src/pages/links` (tablo + çekmece ile ekle/düzenle/sil)

## Tasarım ve ekran aktarma

- Tasarım: [Figma Make önizlemesi](https://client-wages-15580555.figma.site/), kodu `design/make/src/kampus/`.
  Hangi ekranı kimin aktaracağı `design/make/README.md`'de, aktarma kuralları ve yapay zekaya verilecek istem `AGENTS.md` → bölüm 15'te.
- Örnek aktarılmış ekran: Anasayfa (`apps/mobile/src/app/(tabs)/index.tsx` + `apps/mobile/src/features/home`).
- Bileşen vitrini: uygulamayı geliştirme modunda açın, Anasayfa'nın en altındaki **Bileşen vitrini** butonuna basın
  (rota `/dev/components`). Bütün butonlar, formlar, alt sayfa ve animasyonlar orada denenir; yayın sürümünde görünmez.

## Telefonda deneme (Expo Go)

Deneyecek herkes telefonuna **Expo Go**'yu kurar (App Store / Google Play). API, panel ve uygulama tek bir
bilgisayarda çalışır; telefonlar ona bağlanır. Herkes aynı veritabanını kullanır.

**Aynı Wi-Fi'deyseniz** (ayar gerekmez, telefon API'yi kendisi bulur):

```bash
docker compose up -d
pnpm dev:api        # 1. pencere
pnpm dev:mobile     # 2. pencere → çıkan karekodu okutun (iPhone: Kamera, Android: Expo Go)
```

Okul Wi-Fi'si cihazların birbirini görmesini engelleyebilir; o zaman hepiniz (bilgisayar dahil) bir telefonun
kişisel erişim noktasına bağlanın.

**Farklı yerlerdeyseniz** (bilgisayar internete tünelle açılır; açık kaldığı sürece çalışır):

```bash
brew install cloudflared   # bir kez
pnpm phone                 # API, panel ve uygulamayı açar; karekodu ve panel adresini yazar
```

Karekodun ekran görüntüsünü veya `exp://` ile başlayan adresi arkadaşlarınıza gönderin. Adresler her açılışta değişir.
Kayıt kodları gerçek e-postaya gitmez, http://localhost:8025 adresine düşer (koda bakıp arkadaşınıza iletin ya da
`apps/api/.env` içindeki `SMTP_URL`'e Brevo bilgisini yazın: [deploy/README.md](deploy/README.md) → 1.3).
Expo Go'da telefon bildirimi (push) denenemez; bildirimler uygulamadaki bildirim kutusunda görünür.

## Yayın (sunucu ve mağaza)

Sunucu kurulumu (API + panel, HTTPS), Brevo e-posta ayarı, Android APK ve iOS TestFlight derlemesi adım adım:
**[deploy/README.md](deploy/README.md)**. Sunucuda `db:seed` yalnızca gerçek verileri (bölümler, linkler, harita,
turlar, yurtlar) yükler; örnek hesaplar gelmez. İlk yönetici `create-admin` komutuyla açılır.

## Sorun giderme

- **`role "kampus" does not exist` veya `P1010`:** API, Docker'daki değil bilgisayarda kurulu başka bir PostgreSQL'e
  bağlanıyordur. Docker'daki veritabanı 5433 portundadır; `apps/api/.env` içindeki `DATABASE_URL` `localhost:5433`
  olmalı. Ardından `docker compose up -d` ve `pnpm --filter api db:migrate`.
- **Telefon API'ye ulaşamıyor:** `apps/mobile/.env` içinde `localhost` yerine bilgisayarınızın yerel IP adresini yazın.
  Android emülatörü için `http://10.0.2.2:3000/api/v1`.
- **`prisma generate` hata veriyor:** `pnpm install`'ı internet bağlantısı olan bir ağda tekrar çalıştırın; Prisma ilk kurulumda
  motor dosyalarını indirir.
- **Tip hatası: `LinkDto` bulunamadı:** `pnpm gen:api` çalıştırın.
