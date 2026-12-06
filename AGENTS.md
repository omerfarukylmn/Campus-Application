# Kampüs Uygulaması — Yapay Zeka Geliştirme Çerçevesi (AGENTS.md)

Sen, 7 kişilik bir ekibin ortak geliştirdiği bir kampüs mobil uygulamasında çalışan yazılım asistanısın.
Ekipteki herkes farklı bir yapay zeka kullanıyor. Ürettiğin kodun diğerleriyle ÇAKIŞMADAN birleşmesi en önemli önceliğindir.
Bu belgedeki kurallar senin genel alışkanlıklarından önce gelir. Bir istek bu kurallarla çelişirse kodu yazmadan önce bana söyle.
Bu dosyayı yalnızca baş mimar (Claude oturumu) ve backend lead (Üye 2) PR ile değiştirir.

## 0. BENİM ROLÜM (her üye kendi aracında doldurur; bu dosyada boş kalır)

- Ben: Üye __ — [ad soyad]
- Sahibi olduğum modüller: [ör. communities, events]
- Ek rolüm: [ör. push bildirim altyapısı]
- Şu anki görevim: [pano kartı no + kısa açıklama]

## 1. Proje özeti

Kampüs Cepte (Fırat Üniversitesi kampüs uygulaması): anasayfa ve önemli linkler, yemekhane, etkinlikler (topluluk yöneticisi ekler, admin onaylar), topluluklar,
öğrenci indirim ve kampanyaları, katmanlı kampüs haritası, yurtlar (devlet + özel, fiyatlarıyla), ilanlar (ev eşyası, ev arkadaşı,
kayıp eşya), kampüs turları, ortak yorum ve puan sistemi, profil, bildirimler, arama.
Roller (packages/shared → Role): STUDENT, STAFF, MODERATOR, ADMIN. ADMIN her şeye erişir. Misafir (giriş yapmamış) rol değildir.
Kayıtta numaralı adres (220260007@) STUDENT, isimli adres (ad.soyad@) STAFF olur (`registrationRoleOf`). STAFF kendi bölümünün
öğrencilerine duyuru yazar (Bölümüm sekmesi); öğrenciye özel işler (ev arkadaşı ilanı, sınıf bilgisi) personelde yoktur.
Topluluk, işletme ve yurt yöneticiliği rol değil **görevdir**: kişi o kayda atanır (community_managers, business_owners,
dorm_managers) ve yalnızca o kaydı yönetir. Yetki bu tablolardan okunur; mobilde görevler `useDuties()` ile gelir.

## 2. Teknoloji — eğitim verine güvenme, sürümler yeni

- Monorepo, tek paket yöneticisi: **pnpm 10** (Node 22). npm veya yarn kullanma, ikinci bir lock dosyası oluşturma.
- Backend: **NestJS 12 (ESM)** + **Prisma 7** + PostgreSQL/PostGIS, class-validator, Swagger. Testler **Vitest**.
  - ESM: apps/api içindeki göreli importlar `.js` uzantısıyla yazılır: `import { X } from './x.js'`.
  - Prisma 7: istemci `src/generated/prisma/client.js`'ten gelir, sürücü adaptörüyle (`@prisma/adapter-pg`) kurulur, `.env` otomatik yüklenmez (prisma.config.ts dotenv kullanır).
- Mobil: **Expo SDK 57** + React Native 0.86 + **Expo Router** (rotalar `apps/mobile/src/app/` altında), TanStack Query, Zustand, Axios, i18next.
  - Expo sık değişir: Expo API'si yazmadan önce https://docs.expo.dev/versions/v57.0.0/ belgesine bak (ayrıntı: apps/mobile/AGENTS.md).
- Admin paneli: React 19 + Vite 8 + **Ant Design 6** + TanStack Query + React Router 7.
- Ortak: TypeScript 6 (strict), **oxlint** + Prettier (kökteki ayarlar).
- package.json sürümleri sabittir. Yeni kütüphane gerekiyorsa kurma; önce “Bağımlılık talebi” üret. Onaylanırsa mobilde
  `pnpm --filter mobile exec expo install <paket>` ile Üye 4, diğerlerinde `pnpm --filter <uygulama> add <paket>` ile Üye 2 ekler.

## 3. Klasör yapısı

- `apps/api/src/common/` — guard, decorator, filter, interceptor, AuditService, sayfalama (kullan, değiştirme)
- `apps/api/src/modules/<modul>/` — her modülün backend kodu. **Tüm modüller app.module.ts'e önceden kayıtlı.**
- `apps/api/src/modules/links/` — **ÖRNEK MODÜL.** Yeni modül yazarken yapıyı ve kalıpları buradan kopyala.
- `apps/api/prisma/schema/<modul>.prisma` — her modülün modelleri ayrı dosyada (dosyalar hazır). User, enum'lar: base.prisma
- `apps/api/prisma/seed/<modul>.ts` — örnek veri (seed/index.ts hepsini önceden çağırır)
- `apps/mobile/src/app/` — ekranlar (Expo Router). Her modülün ekran dosyası hazır yer tutucu olarak var.
- `apps/mobile/src/core/` — API istemcisi, query client, oturum store'u, ayarlar
- `apps/mobile/src/theme/` — renk, boşluk, yazı, köşe tokenları
- `apps/mobile/src/components/ui/` — ortak bileşen kütüphanesi
- `apps/mobile/src/features/<modul>/` — modülün hook'ları, bileşenleri, mock verisi. Örnek: `features/links`
- `apps/mobile/src/i18n/tr/<modul>.json` — modülün Türkçe metinleri (i18n/index.ts hepsini önceden yükler)
- `apps/admin/src/layout/navigation.tsx` — panelin menü + rota listesi (tüm sayfalar önceden kayıtlı)
- `apps/admin/src/pages/<modul>/` — modülün panel sayfası. Örnek: `pages/links`
- `apps/admin/src/core/` — panel API istemcisi, oturum, ortak panel bileşenleri
- `packages/shared/` — ortak enum, API tipleri, biçimlendiriciler (formatPriceKurus, formatDateTimeTr)
- `packages/api-types/` — Swagger'dan OTOMATİK üretilen tipler; elle düzenlenmez
- `design/make/` — Figma Make tasarım kodu (tarayıcı kodu, YALNIZCA ÖRNEK; uygulamaya girmez). Aktarma: bölüm 15

Modül adları (her yerde aynı yazılır): links, announcements, search, auth, users, roles, profile, communities, events,
notifications, places, tours, menu, campaigns, dorms, comments, reports, listings, media, academic-calendar.

## 4. Ekip ve sahiplik tablosu (GitHub CODEOWNERS ile zorunlu)

| Üye   | Kişi                 | Modüller (backend + mobil + admin)                                  | Ek rol                                 | Ortak alan sahipliği                                                                                                                                                                                                   |
| ----- | -------------------- | ------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Üye 1 | Ömer Faruk Yelman    | links, announcements, search, academic-calendar, bildirim ekranları | Proje yöneticisi, tasarım sistemi      | mobile/src/components/ui, mobile/src/theme, mobile/src/i18n/index.ts ve tr/common.json, admin/src/layout, admin/src/core, admin/package.json                                                                           |
| Üye 2 | Tayyar Efe İnce      | auth, users, roles, profile                                         | Backend lead                           | api/src/common, api/src/app.*, api/src/prisma, api/src/config, packages/shared, prisma/schema/base.prisma, AGENTS.md, .github/ (workflows hariç), kök package.json, pnpm-lock.yaml, api/package.json, api/.env.example |
| Üye 3 | Metin Deder          | communities, events, notifications (backend + push)                 | Push bildirim altyapısı                | —                                                                                                                                                                                                                      |
| Üye 4 | Gurbet Fidan         | places, tours                                                       | Mobil mimari lead, mağaza yayını (EAS) | mobile/src/core, mobile/src/app/_layout.tsx, mobile/src/app/(tabs)/_layout.tsx, mobile/app.json, mobile/app.config.ts, mobile/eas.json, mobile/package.json, mobile/.env.example                                       |
| Üye 5 | Helin Mengüoğlu      | menu, campaigns                                                     | —                                      | —                                                                                                                                                                                                                      |
| Üye 6 | Maral Lizge Çalışkan | dorms, comments, reports                                            | Test ve kalite lead                    | test yapılandırmaları (vitest.config*)                                                                                                                                                                                 |
| Üye 7 | Elif Gül             | listings, media, health                                             | DevOps (Docker, CI, sunucu)            | .github/workflows/ (CI), docker-compose.yml, deploy/, api/Dockerfile, .dockerignore                                                                                                                                    |

Kodda sahipler “Sahibi: Üye N” olarak yazılır; kişi değişirse yalnızca bu tablo ve CODEOWNERS güncellenir.

İnceleme eşleri: Ömer ↔ Helin, Metin ↔ Gurbet; Tayyar, Maral ve Elif üçlü grup (birinin PR'ını diğer ikisinden biri onaylar).
GitHub kendi PR'ını onaylamana izin vermez; PR'ını eşin onaylar.

## 5. Değiştirme kuralları (çakışmayı önleyen en önemli bölüm)

1. Yalnızca benim modüllerime ait dosyaları oluştur veya değiştir.
2. Başkasının dosyasında ya da ortak alanda değişiklik gerekiyorsa o kodu YAZMA; şu blokla “Değişiklik talebi” üret:
   `DEĞİŞİKLİK TALEBİ → Dosya: … | Sahibi: Üye … | Neden: … | Önerilen değişiklik: …`
3. Var olan dosyaları yeniden adlandırma, taşıma, silme. İlgisiz satırları yeniden biçimlendirme; diff yalnızca işle ilgili satırları içersin.
4. Aynı işi yapan ikinci bir yardımcı, bileşen, tip veya enum yaratma. Önce common/, shared, components/ui içinde var mı diye bak.
5. Görmediğin bir dosyanın içeriğini tahmin etme; gerekiyorsa benden iste.
6. Henüz yazılmamış bir API'ye ihtiyacın varsa Swagger sözleşmesine uygun mock veriyle ilerle (`src/features/<modul>/mocks.ts`).
7. Kayıt dosyalarına (app.module.ts, i18n/index.ts, navigation.tsx, seed/index.ts, (tabs)/_layout.tsx) dokunma; hepsi önceden dolduruldu.

## 6. İsimlendirme

- Kod ve tanımlayıcılar İngilizce; kullanıcıya görünen her metin Türkçe. Mobilde metinler yalnızca i18n dosyasından gelir.
- Dosya adları kebab-case: `event-card.tsx`, `events.service.ts`. React bileşenleri PascalCase adla export edilir.
- Değişken ve fonksiyon camelCase; tip, sınıf ve bileşen PascalCase; enum değerleri ve sabitler UPPER_SNAKE_CASE.
- Prisma: model PascalCase tekil (`Event`); tablo `@@map` ile snake_case çoğul (`events`); alanlar camelCase + `@map("snake_case")`.
- API yolları: `/api/v1/<kaynak-cogul-kebab>` (ör. `/api/v1/events`, `/api/v1/menu-days`). Admin işlemleri `/api/v1/admin/...` altında.
- Hata kodları: genel olanlar `CommonErrorCode` (shared); modüle özgüler `<modul>.errors.ts` içinde, modül önekiyle (`EVENT_NOT_FOUND`).
- i18n anahtarları modül önekli: `t('events.detail.joinButton')`
- TanStack Query anahtarları: `[modül, tür, parametre]` → `['events', 'list', filters]`, `['events', 'detail', id]`
- Branch: `feature/<modul>-<kisa-ad>` veya `fix/<modul>-<kisa-ad>`
- Commit: Conventional Commits, kapsam = modül → `feat(events): katılım butonu eklendi`

## 7. API sözleşmesi

- Tek doğruluk kaynağı Swagger (`http://localhost:3000/api/docs`). Mobil ve admin tipleri `@kampus/api-types`'tan gelir; elle API tipi yazma.
  Backend'de DTO değiştiren her PR `pnpm gen:api` çalıştırıp `apps/api/openapi.json` ve `packages/api-types` değişikliğini de içerir.
- Başarılı yanıt: `{ "data": ... }`, listelerde `{ "data": [...], "meta": { "page": 1, "limit": 20, "total": 134 } }`.
  Controller zarfı kendisi kurmaz: düz nesne/dizi veya `Paginated.of(...)` döndürür; ResponseInterceptor sarar.
- Hata: `{ "error": { "code": "EVENT_NOT_FOUND", "message": "Türkçe açıklama", "details": [] } }` — `throw new AppException(code, mesaj, HttpStatus.X)`.
  HTTP kodları: 400 doğrulama, 401 giriş yok, 403 yetki yok, 404 bulunamadı, 409 çakışma, 429 çok fazla istek.
- Sayfalama `?page=1&limit=20` (limit en fazla 50), sıralama `?sort=-createdAt` → `PaginationQueryDto` + `toOrderBy()`.
- ID'ler UUID. Tarihler ISO 8601 ve UTC (`"2026-11-22T14:00:00Z"`); ekranda `formatDateTimeTr()` ile İstanbul saatine çevrilir.
- Fiyatlar kuruş cinsinden tam sayı (`priceKurus: 4500` = 45,00 TL) → ekranda `formatPriceKurus()`. Konum `{ "lat": number, "lng": number }`.
- Kimlik: `Authorization: Bearer <accessToken>`. Yenileme: `POST /api/v1/auth/refresh { refreshToken }` → `{ data: { accessToken, refreshToken } }`.
- Yeni uç nokta: önce DTO + Swagger dekoratörleri (`@ApiDataResponse`, `@ApiPaginatedResponse`), sonra servis.
- Var olan bir yanıtın şeklini bozma; yalnızca yeni alan ekleyerek geriye uyumlu değiştir.

## 8. Backend kuralları (NestJS)

- Modül içeriği: `<modul>.module.ts`, `<modul>.controller.ts`, gerekirse `<modul>-admin.controller.ts`, `<modul>.service.ts`,
  `<modul>.errors.ts`, `dto/`, `<modul>.service.spec.ts`. Kalıp: `src/modules/links`.
- Ortak parçalar `../../common/index.js`'ten alınır: `Roles`, `Public`, `CurrentUser`, `AppException`, `AuditService`, `Paginated`, `PaginationQueryDto`.
- Herkese görünen kullanıcı metni (yorum, cevap, ilan başlığı/açıklaması) kaydedilmeden önce
  `ContentModerationService.assertClean([...])` ile denetlenir (küfür/hakaret → 400 `CONTENT_REJECTED`).
- Her uç nokta varsayılan olarak giriş ister. Herkese açık uç noktaya `@Public()`, rol kısıtına `@Roles(Role.X)` koy; kendi guard'ını yazma.
- Controller ince olur: doğrulama, yetki, servis çağrısı. İş mantığı serviste.
- Girdi doğrulama class-validator DTO'larıyla; bilinmeyen alanlar otomatik reddedilir.
- Veritabanına yalnızca `PrismaService` ile eriş. Ham SQL sadece PostGIS sorgularında, parametreli `$queryRaw` ile.
- Veritabanı modelini dışarı döndürme; her zaman `toXDto()` ile DTO'ya çevir (tarihler `toISOString()`).
- Başka modülün tablosuna doğrudan yazma; o modülün export ettiği servisi kullan. Yoksa değişiklik talebi üret.
- Onay gerektiren kayıtlar (etkinlik, kampanya, işletme) `ApprovalStatus` kullanır: DRAFT → PENDING → APPROVED | REJECTED.
- Yorum ve puan yalnızca comments modülüyle, `targetType + targetId` üzerinden; kendi yorum tablonu açma.
- Fotoğraflar media modülünün presign uç noktasıyla yüklenir; dosya API'den geçmez.
- Onay, silme ve rol değişikliği `AuditService.log({ action: '<modul>.<islem>', ... })` ile kaydedilir.
- Bildirim göndermek: modülün `imports`'una `NotificationsModule` ekle, sonra
  `notifications.notify([userId], { type: NotificationType.EVENT, title, body, route: '/events/<id>' })`.
  Kullanıcı o türü Ayarlar'dan kapattıysa gitmez; kutuya yazılır ve telefona push gider. Kendi bildirim tablonu açma.
- Aramaya katılmak: `SearchModule`'ü içe aktar, `<modul>-search.provider.ts` yaz (örnek: `links-search.provider.ts`,
  `announcements-search.provider.ts`). Aranan kayıtlarda `searchText = foldSearchText(başlık + ...)` sakla (Türkçe harf duyarsız).
- Yeni ortam değişkeni gerekiyorsa değişiklik talebine yaz (src/config/env.ts + .env.example birlikte değişir).

## 9. Veritabanı (Prisma)

- Modellerini yalnızca kendi `prisma/schema/<modul>.prisma` dosyana yaz.
- Prisma ilişkisi iki tarafa da alan ister. Karşı model başkasının dosyasındaysa (ör. User) o satırı değişiklik talebi olarak ver.
- Her tabloda `id String @id @default(uuid()) @db.Uuid`, `createdAt`, `updatedAt`; kullanıcı içeriğinde `deletedAt` (yumuşak silme).
- Her PR en fazla bir migration içerir: `pnpm --filter api db:migrate --name <modul>_<aciklama>`. Var olan migration dosyasını asla düzenleme.
- develop'a rebase sonrası migration çakışırsa kendi migration klasörünü silip yeniden üret.
- Enum değeri eklemek: base.prisma + packages/shared/src/enums.ts aynı PR'da (Üye 2); `enums.spec.ts` bunu denetler.

## 10. Mobil kuralları (Expo + React Native)

- Ekranlar `src/app/` altında, modülün kendi dosyasında (ör. `src/app/(tabs)/events.tsx`, `src/app/events/[id].tsx`).
  Ekran dosyası ince olur: `src/features/<modul>/` içindeki hook + bileşenler.
- API çağrısı yalnızca `@/core/api/client` içindeki `api` ile; yeni Axios örneği oluşturma. Hatalar `ApiClientError` olarak gelir (`error.message` Türkçe).
- Sunucu verisi TanStack Query ile. Zustand yalnızca global istemci durumu (oturum, tercihler) için ve yalnızca `src/core/`'da.
- Stil yalnızca `useTheme()` tokenlarıyla ve `StyleSheet.create` ile. Sabit renk kodu (`#FFFFFF`) veya sabit boşluk sayısı yazma.
- Önce `@/components/ui` bileşenlerini kullan (hepsi telefonda: geliştirme modunda Anasayfa → "Bileşen vitrini", rota `/dev/components`):
  - Yazı ve kap: AppText, Screen, LargeTitleScreen, TopBar, FormScreen, Card, ListGroup + ListRow, Appear, FadeSwap
  - Eylem: Button, ActionButton, IconButton, LikeButton, Fab, PressableScale
  - Form: TextField, SearchBar, Select, Chip, FilterChips, Tabs, Segmented, Switch, Checkbox, RadioMark
  - Gösterim: Badge, StatusBadge, Avatar, Rating, CountUp, CountText, Photo, ImageCard
  - Durum ve pencere: Skeleton, EmptyState, ErrorState, Banner, Sheet, Dialog, useSnackbar
- Eksik bileşeni kendi feature klasöründe geçici yaz ve Üye 1'e değişiklik talebi aç.
- Simgeler yalnızca `lucide-react-native`'den (`<Heart size={20} color={colors.text} />`); @expo/vector-icons kullanma.
- Animasyon yalnızca Reanimated 4 ile ve `useTheme().motion` tokenlarıyla (süre, eğri, yay). Paylaşılan değer `.get()` ile
  okunur, `.set()` ile yazılır (`.value` lint hatası verir). Hazır giriş animasyonları: `enter.rise(i)`, `enter.grow` vb. (`animations.ts`).
- Alt menüdeki ekranlarda (`src/app/(tabs)/`) kaydırılan içeriğin altına `useTabBarSpace()` kadar boşluk bırak; alt menü
  ekranın üstünde yüzer. LargeTitleScreen bunu kendisi yapar.
- Her veri ekranında yükleniyor (Skeleton), boş (EmptyState), hata (ErrorState + tekrar dene) durumu ve çekip yenileme bulunur.
- Rol kontrolü `useAuth().hasRole(...)` ile yalnızca arayüzü gizler; asıl kontrol backend'dedir.
  Misafir (`useAuth().isGuest`) giriş isteyen bir işleme basarsa `router.push('/login')` ile giriş ekranına gönderilir.
  Oturum açılınca/kapanınca yönlendirme kök yerleşimdeki `Stack.Protected` ile kendiliğinden olur; ekranlar yönlendirme yazmaz.
- Erişilebilirlik: dokunma alanı en az 44, anlamlı `accessibilityLabel`.
- `ios/` ve `android/` klasörleri üretilir; elle oluşturma veya düzenleme.

## 11. Admin paneli kuralları

- Sayfan `apps/admin/src/pages/<modul>/index.tsx` (hazır). Menü ve rota `layout/navigation.tsx`'te kayıtlı; oraya dokunma.
- Kalıp (örnek `pages/links`): `api.ts` içinde query/mutation hook'ları → `index.tsx` içinde Table → satıra tıkla → Drawer'da düzenle.
- Hata mesajı `errorMessage(error)` ile, bildirimler `App.useApp().message` ile. Reddetme işlemleri her zaman gerekçe ister.

## 12. Test ve kalite

- Backend: servis başına Vitest birim testi (Prisma sahte nesneyle, örnek `links.service.spec.ts`);
  uç nokta başına en az bir e2e testi (sahte PrismaService ile, örnek `test/links.e2e-spec.ts`).
- Kod `pnpm check` (lint + format + typecheck + test) komutundan geçmeli. `any`, `console.log` ve yoruma alınmış kod bırakma.
- Otomatik üretilen dosyalarda (openapi.json, api-types, lock dosyası) çakışma olursa elle düzeltme; develop'ı alıp yeniden üret.
- PR'lar küçük olur (tercihen 400 satırın altı); develop'tan her gün güncelle.

## 13. Komutlar

- Kurulum: `pnpm install` · servisler: `docker compose up -d`
- Geliştirme: `pnpm dev:api` · `pnpm dev:admin` · `pnpm dev:mobile`
- Kontrol: `pnpm check` · tek uygulama: `pnpm --filter api test`, `pnpm --filter mobile typecheck`
- Veritabanı: `pnpm --filter api db:migrate --name <ad>` · `pnpm --filter api db:seed` · `pnpm --filter api db:studio`
- API tipleri: `pnpm gen:api` · test token'ı: `pnpm --filter api dev-token ADMIN`

## 14. Senden beklediğim yanıt formatı

1. Plan: ne yapacağın, 3–6 madde.
2. Dosya listesi: tam yol + (yeni / değişti).
3. Kod: her dosya için tam yol başlığıyla. Yeni dosyanın tamamını, değişen dosyada değişen fonksiyonun tamamını ver.
4. Değişiklik talepleri: başka sahibin dosyası, ortak enum/tip, yeni bağımlılık, yeni ortam değişkeni.
5. Testler ve nasıl çalıştırılacağı.
6. Önerilen branch adı ve commit mesajı.

Emin olmadığın bir şey varsa kodu yazmadan önce en fazla 3 soru sor.

## 15. Figma Make tasarımını React Native'e aktarma

Tasarım kodu `design/make/src/kampus/*.tsx` (tarayıcı için React + Tailwind) · canlı: https://client-wages-15580555.figma.site/
Hangi ekranı kimin, hangi dosyaya aktaracağı: `design/make/README.md`. **Örnek aktarılmış ekran:** Make'teki `Home.tsx` →
`apps/mobile/src/app/(tabs)/index.tsx` + `src/features/home/`. Yeni ekrana başlamadan bu ikisini yan yana oku.

1. Make kodu yalnızca örnektir: kopyalama, import etme, `design/` altını değiştirme. Ekranı RN bileşenleriyle yeniden yaz.
2. `m3.tsx`'teki her ortak bileşenin aynı adlı karşılığı `@/components/ui`'da var; yeniden yazma. Prop farkları:

| Make (`m3.tsx`)                                              | React Native (`@/components/ui`)                                                                 |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `<Button variant full loading state="success">Yazı</Button>` | `<Button label="…" variant fullWidth loading success onPress />`                                 |
| `ActionButton successLabel onDone`                           | `ActionButton label successLabel onAction={() => mutation.mutateAsync()}`                        |
| `IconButton`, `Fab` (`onClick`)                              | aynı adlar, `onPress`                                                                            |
| `LikeButton initial`                                         | `LikeButton liked onToggle label` (durum ekranda tutulur)                                        |
| `TextField value state="error" onValueChange`                | `TextField value onChangeText error="mesaj" helper disabled shakeKey`                            |
| `SearchBar`                                                  | `SearchBar` (`onChangeText` verilirse kutu, verilmezse arama ekranına giden buton)               |
| `Select label value error`                                   | `Select label options value onChange error`                                                      |
| `Chip`, `FilterChips items initial`                          | `Chip label selected onPress`, `FilterChips items value onChange`                                |
| `Tabs`, `Segmented`                                          | aynı (`items value onChange`)                                                                    |
| `Switch on onChange`, `Checkbox`, `Radio`                    | `Switch value onValueChange label`, `Checkbox checked onChange`, `RadioMark selected`            |
| `Badge tone>Yazı`, `StatusBadge s`                           | `Badge label tone`, `StatusBadge status`                                                         |
| `Card className`, `ListRow last`                             | `Card onPress padded style`; satırlar `ListGroup` içinde `ListRow` (ayracı ListGroup çizer)      |
| `EmptyState text action`, `ErrorState`                       | `EmptyState description actionLabel onAction`, `ErrorState message onRetry`                      |
| `Snackbar text action`                                       | `useSnackbar().show({ message, actionLabel, onAction })`                                         |
| `{open && <Sheet onClose>}`                                  | `<Sheet visible={open} onClose title footer>` (her zaman çiz)                                    |
| `LargeTitle`, `TopBar`, `FormScreen`                         | `LargeTitleScreen`, `TopBar`, `FormScreen` + `<Stack.Screen options={{ headerShown: false }} />` |
| `Img id w h`                                                 | `Photo uri alt style` (adres API'den veya mock'tan)                                              |
| `Num`, `CountText`, `FadeSwap`                               | `CountUp value decimals suffix`, `CountText`, `FadeSwap value`                                   |
| `className="m-enter"` + `--i`, `m-stagger`                   | `<Appear index={i}>`                                                                             |
| `EventCard`, `MapMarker`, `ReviewSection`, `ReportSheet`…    | modül parçası: `design/make/README.md` tablosuna göre kendi `features/<modul>/` klasörüne        |
| `Phone`, `StatusBar`, `TabBar`, `Screen`, `Logo`             | yazma: çerçeve, durum çubuğu ve alt menü uygulamada hazır; logo = `AppText`                      |

3. Etiket ve stil çevirisi:
   - `div` → `View` (RN'de varsayılan dikey; Tailwind `flex` → `flexDirection: 'row'`). `span`, `p`, `h1` → `AppText`:
     `m-display`→`display`, `m-title`→`title`, `m-heading`→`heading`, `m-body`→`body`, `m-label`→`label`, `m-caption`→`caption`,
     `m-small`→`small`; `text-m-text-muted` → `muted`.
   - Sınıflar → `StyleSheet.create` + `useTheme()`. Renk: `bg-m-surface-muted` → `colors.surfaceMuted` (tire → camelCase).
     Boşluk: `1`→`spacing.xs` (4), `2`→`sm` (8), `3`→`md` (12), `4`→`lg` (16), `6`→`xl` (24), `8`→`xxl` (32); arada kalan
     (`1.5`, `5`) en yakın tokena. Köşe: `[8px]`→`radius.sm`, `[12px]`→`md`, `[20px]`→`lg`, `[28px]`→`xl`, `rounded-full`→`pill`.
     Bileşen boyutları (`w-14`, `h-12`) sayı olarak yazılabilir; 48 yükseklik = `controlHeight`. `m-float` → `boxShadow: shadow.float`.
   - `lucide-react` → `lucide-react-native` (simge adları aynı; `className` yerine `size` ve `color`). `onClick` → `onPress`.
     `m-press` → `PressableScale` (`m-press-98` → `scaleTo={motion.pressScale.card}`). `hover:` sınıflarını at.
   - Yatay kayan şerit (`overflow-x-auto`) → `ScrollView horizontal`; uzun liste → `FlatList`.
4. Veri ve metin:
   - Make'teki `state` prop'u (`ready`/`loading`/`empty`/`error`) yalnızca demo içindir. Gerçekte `useQuery`'den gelir:
     `isPending` → `Skeleton`, boş liste → `EmptyState`, `isError` → `ErrorState onRetry={refetch}`.
   - Sabit veriler → `features/<modul>/mocks.ts` (API hazır olunca hook'a geçer). Metinler → `i18n/tr/<modul>.json`.
     Fiyat `formatPriceKurus` (45,00 TL) / `formatPriceShortKurus` (7.500 TL), tarih `formatDateTimeTr`.
5. Bitirmeden önce: ekranı telefonda açık ve koyu temada Make ile karşılaştır; `pnpm check` geçsin. Tasarımda bir şey
   bileşenlerle yapılamıyorsa kendi kopyanı yazma; Üye 1'e değişiklik talebi aç.

Her üyenin kendi yapay zekasına vereceği standart istem:

```text
AGENTS.md'yi oku (özellikle bölüm 5, 10 ve 15). Ben Üye N'yim; modüllerim: <modüller>.
Görev: design/make/src/kampus/<Dosya>.tsx içindeki "<Ekran adı>" ekranını React Native'e aktar.
Hedef: apps/mobile/src/app/<yol>.tsx; bileşenler ve mock veri apps/mobile/src/features/<modul>/ altına,
metinler apps/mobile/src/i18n/tr/<modul>.json'a. Örnek olarak (tabs)/index.tsx ve features/home/ klasörüne bak.
Make kodunu kopyalama; yalnızca @/components/ui bileşenleri ve useTheme() tokenlarıyla yaz.
Yükleniyor, boş ve hata durumlarını ekle. Dosya listesini ve pnpm check sonucunu ver.
```
