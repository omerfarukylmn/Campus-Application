Bu bir Expo / React Native mobil uygulamasıdır ve bir pnpm monoreposunun parçasıdır.
**Önce depo kökündeki `AGENTS.md` dosyasını oku**; oradaki sahiplik ve değiştirme kuralları burada da geçerlidir.
Bu dosya yalnızca mobile özgü ek kuralları içerir. Mobil-öncelikli kalıpları, performansı ve iOS/Android uyumunu gözet.

## Expo değişti — eğitim verine güvenme

Expo her SDK sürümünde kırıcı değişiklikler yapar. Hatırladığın API'ler adı değişmiş, taşınmış veya kaldırılmış olabilir.
Expo, EAS veya React Native API'sine dokunan kod yazmadan önce:

1. `package.json` içindeki `expo` ana sürümüne bak (şu an **57**).
2. O sürümün belgesini aç: `https://docs.expo.dev/versions/v57.0.0/`
3. Diğer her şey için https://docs.expo.dev/llms.txt dizinine bak; oradan ilgili sayfaya git, ezberden yanıt verme.

## Komutlar (monorepo içinde)

```bash
pnpm --filter mobile start                        # geliştirme sunucusu (Expo Go ile QR okut)
pnpm --filter mobile typecheck                    # tip kontrolü
pnpm lint                                         # kökten oxlint
pnpm --filter mobile exec expo install <paket>    # SDK ile uyumlu sürümü kurar — yalnızca onaylı bağımlılık talebinde (Üye 4)
pnpm --filter mobile exec expo install --fix      # uyumsuz sürümleri düzeltir
pnpm --filter mobile doctor                       # bağımlılık ve yapılandırma teşhisi
```

Bir görevi bitti saymadan önce lint ve typecheck çalıştır.

## Yönlendirme

- Tüm gezinme **Expo Router** ile. Rotalar `src/app/` altında — oradaki her dosya bir ekran, `_layout.tsx` dosyaları gezginleri tanımlar.
  Rota olmayan kod (bileşen, hook, yardımcı) `src/app/` dışında, `src/features/<modul>/` altında durur.
- `Link`, `router`, `useLocalSearchParams` `expo-router`'dan alınır. Ekran başlığı: `<Stack.Screen options={{ title: t('...') }} />`
- Belge: https://docs.expo.dev/router/introduction.md

## Kurallar

- `ios/` ve `android/` klasörleri üretilir (Continuous Native Generation). Elle oluşturma veya düzenleme; yerel ayarları
  `app.json` ve config plugin'leriyle yap (app.json sahibi: Üye 4).
- Expo Go yalnızca kendi paketlediği yerel modülleri içerir. Yerel kod içeren bir kütüphane eklenirse development build gerekir:
  `npx expo run:ios|android` veya `eas build --profile development`.
- Üçüncü taraf kütüphane yerine önerilen Expo modüllerini tercih et. Hazır kurulu olanlar: expo-router, expo-image,
  expo-image-picker, expo-notifications, expo-secure-store, expo-haptics, expo-linear-gradient, react-native-maps,
  react-native-reanimated 4 (+ react-native-worklets), react-native-gesture-handler, react-native-svg, lucide-react-native.
  Simgeler lucide-react-native'den; animasyonlar Reanimated ile `useTheme().motion` tokenlarıyla (kök AGENTS.md bölüm 10 ve 15).
- Telefonda denerken `apps/mobile/.env` içindeki `EXPO_PUBLIC_API_URL` bilgisayarın yerel IP adresini göstermeli.

## EAS ile derleme

Derleme, imzalama ve mağazaya gönderme EAS ile yapılır (`eas build`, `eas submit`, `eas update`); yerel Xcode veya Android Studio
gerekmez. EAS CLI'ı `npx eas-cli@latest <komut>` ile çalıştır. Belge: https://docs.expo.dev/eas/index.md
