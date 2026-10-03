# Figma Make tasarım kodu (yalnızca örnek)

Bu klasördeki kod Figma Make'in ürettiği **tarayıcı (React + Tailwind)** kodudur. Uygulamaya girmez,
derlenmez, lint ve testlerden geçmez. React Native'e **kopyalanmaz ve import edilmez**; yalnızca her ekranın
yerleşimini, boşluklarını, metinlerini ve hareketlerini görmek için okunur. Aktarma kuralları: kök `AGENTS.md` → bölüm 15.

Canlı tasarım: https://client-wages-15580555.figma.site/ · Değişiklik isteği: Üye 1 (Ömer)

## Hangi dosya kimin, nereye aktarılacak

| Make dosyası              | İçindeki ekranlar                                                                              | Sahibi | React Native hedefi                                                          |
| ------------------------- | ---------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------- |
| `kampus/m3.tsx`           | Ortak bileşenler, alt menü                                                                     | Üye 1  | `apps/mobile/src/components/ui` (aktarıldı; ad eşleşmesi AGENTS.md bölüm 15) |
| `kampus/DesignSystem.tsx` | Tasarım sistemi sayfası                                                                        | Üye 1  | `apps/mobile/src/app/dev/components.tsx` (aktarıldı)                         |
| `kampus/Home.tsx`         | Anasayfa                                                                                       | Üye 1  | `src/app/(tabs)/index.tsx` (aktarıldı, **örnek ekran**)                      |
| `kampus/Inbox.tsx`        | Bildirimler, Arama, Duyurular, Duyuru detayı                                                   | Üye 1  | `src/app/notifications.tsx`, `src/app/search.tsx`, `src/app/announcements/`  |
| `kampus/Auth.tsx`         | Açılış, Tanıtım, Giriş, Kayıt, Doğrulama, Şifre sıfırlama                                      | Üye 2  | `src/app/(auth)/`                                                            |
| `kampus/Profile.tsx`      | Profil, Profili düzenle, Ayarlar, Misafir profili                                              | Üye 2  | `src/app/(tabs)/profile.tsx`, `src/app/profile/`                             |
| `kampus/Events.tsx`       | Etkinlikler, Detay, Topluluklar, Topluluk profili, Etkinlik formu, Etkinliklerim, Katılımcılar | Üye 3  | `src/app/(tabs)/events.tsx`, `src/app/events/`, `src/app/communities/`       |
| `kampus/Map.tsx`          | Harita, Turlar, Tur detayı                                                                     | Üye 4  | `src/app/(tabs)/map.tsx`, `src/app/tours/`                                   |
| `kampus/Dining.tsx`       | Yemekhane, Yemek yorumları, Kampanyalar, Kampanya detayı                                       | Üye 5  | `src/app/menu/`, `src/app/campaigns/`                                        |
| `kampus/Dorms.tsx`        | Yurt listesi, Yurt detayı, Yorumlar                                                            | Üye 6  | `src/app/dorms/`                                                             |
| `kampus/Ads.tsx`          | İlanlar, İlan detayı, İlan ver, İlanlarım                                                      | Üye 7  | `src/app/(tabs)/listings.tsx`, `src/app/listings/`                           |

`m3.tsx` içindeki modüle özel parçalar, modül sahibinin `features/<modul>/` klasörüne aktarılır:

| Parça                                                                            | Sahibi | Hedef                            | Temel alacağı ortak bileşen                |
| -------------------------------------------------------------------------------- | ------ | -------------------------------- | ------------------------------------------ |
| `EventCard`                                                                      | Üye 3  | `features/events/event-card.tsx` | `ImageCard`                                |
| `BaseMap`, `MapMarker`, `PriceMarker`, `MiniMap`                                 | Üye 4  | `features/places/`               | `react-native-maps`, `Card`                |
| `ReviewSummary`, `ReviewItem`, `ReviewSection`, `WriteReviewSheet`, `CommentRow` | Üye 6  | `features/comments/`             | `Rating`, `Avatar`, `Sheet`, `FilterChips` |
| `ReportSheet`                                                                    | Üye 6  | `features/reports/`              | `Sheet`, `ListGroup`, `RadioMark`          |
| `PhotoUploader`                                                                  | Üye 7  | `features/media/`                | `Photo`, `expo-image-picker`               |
