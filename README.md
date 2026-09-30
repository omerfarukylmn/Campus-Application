# Kampüs Uygulaması

7 kişilik ekibin geliştirdiği kampüs mobil uygulaması: REST API, mobil uygulama ve web yönetim paneli tek depoda.

| Klasör               | İçerik                               | Teknoloji                                 |
| -------------------- | ------------------------------------ | ----------------------------------------- |
| `apps/api`           | REST API                             | NestJS 12, Prisma 7, PostgreSQL + PostGIS |
| `apps/mobile`        | iOS ve Android uygulaması            | Expo SDK 57, Expo Router                  |
| `apps/admin`         | Web yönetim paneli                   | React 19, Vite 8, Ant Design 6            |
| `packages/shared`    | Ortak enum, tip ve biçimlendiriciler | TypeScript                                |
| `packages/api-types` | Swagger'dan üretilen API tipleri     | openapi-typescript                        |

**Kod yazmadan önce `AGENTS.md` dosyasını okuyun.** Klasör sahipliği, isimlendirme, API sözleşmesi ve yapay zeka
araçlarının uyacağı kurallar oradadır. Kullandığınız yapay zeka aracı bu dosyayı otomatik okur
(Claude Code → `CLAUDE.md`, Cursor → `.cursor/rules/`, Copilot → `.github/copilot-instructions.md`, Codex → `AGENTS.md`);
ChatGPT veya Gemini kullanıyorsanız dosyanın içeriğini proje/Gem talimatlarına yapıştırın.

## Gereksinimler

- Node.js 22 (`nvm use`)
- pnpm 10: `corepack enable`
- Docker Desktop (PostgreSQL, Redis, MinIO için)
- Telefonda deneme için Expo Go uygulaması

## Kurulum

```bash
pnpm install                     # bağımlılıklar + ortak paket derlemesi + Prisma istemcisi
docker compose up -d             # PostgreSQL (PostGIS), Redis, MinIO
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
pnpm dev:mobile    # QR kodu Expo Go ile okutun
```

Auth modülü hazır olana kadar giriş için geliştirme token'ı kullanın:

```bash
pnpm --filter api dev-token ADMIN
```

Çıkan token'ı Swagger'daki **Authorize** butonuna veya admin panelinin giriş ekranına yapıştırın.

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

## Sorun giderme

- **Telefon API'ye ulaşamıyor:** `apps/mobile/.env` içinde `localhost` yerine bilgisayarınızın yerel IP adresini yazın.
  Android emülatörü için `http://10.0.2.2:3000/api/v1`.
- **`prisma generate` hata veriyor:** `pnpm install`'ı internet bağlantısı olan bir ağda tekrar çalıştırın; Prisma ilk kurulumda
  motor dosyalarını indirir.
- **Tip hatası: `LinkDto` bulunamadı:** `pnpm gen:api` çalıştırın.
