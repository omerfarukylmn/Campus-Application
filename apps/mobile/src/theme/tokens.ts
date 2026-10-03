/**
 * Tasarım tokenları — Sahibi: Üye 1 (tasarım sistemi)
 * Renk kodu ve sabit ölçüler YALNIZCA bu dosyada yazılır. Ekranlar useTheme() ile bunları kullanır.
 * Figma kütüphanesindeki değerler değişirse sadece bu dosya güncellenir.
 *
 * Renkler Material 3 "Tonal Spot" şemasıyla üretildi: tohum #B5E0EF (HCT ton açısı 220),
 * ana renk Chroma 36, ikincil 16, üçüncül 24 (+60°), nötr 4, nötr varyant 8.
 * Başarı ve uyarı renkleri kendi tonal paletlerinden (yeşil #1E9E5A, turuncu #B97A00) alındı.
 */

export interface ColorTokens {
  /** Ekran zemini */
  background: string;
  /** Kart, liste grubu, alt sayfa zemini */
  surface: string;
  /** Doldurulmuş metin kutusu, seçili olmayan chip, arama çubuğu */
  surfaceMuted: string;
  /** Yükleniyor iskeleti, basılı satır, ayırıcı bloklar */
  surfaceHigh: string;
  /** İnce ayırıcı çizgiler ve kart kenarı */
  border: string;
  /** Kenarlıklı buton ve chip çizgisi */
  outline: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  /** Tonal buton, vurgulu kart, seçili öğe zemini */
  primaryContainer: string;
  onPrimaryContainer: string;
  /** Seçili chip, alt menüde etkin sekmenin hap göstergesi */
  secondaryContainer: string;
  onSecondaryContainer: string;
  /** İkinci vurgu rengi: kampanya ve indirim rozetleri */
  tertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  success: string;
  successContainer: string;
  onSuccessContainer: string;
  warning: string;
  warningContainer: string;
  onWarningContainer: string;
  danger: string;
  dangerContainer: string;
  onDangerContainer: string;
  /** Kısa bildirim (snackbar) zemini ve metni */
  inverseSurface: string;
  inverseText: string;
  /** Alt sayfa arkasındaki karartma; %32 opaklıkla kullanılır */
  scrim: string;
  /** Fotoğraf ve degradenin üstündeki yazı (iki temada da beyaz) */
  onImage: string;
}

export const lightColors: ColorTokens = {
  background: '#F8F9FB',
  surface: '#FFFFFF',
  surfaceMuted: '#ECEEEF',
  surfaceHigh: '#E7E8EA',
  border: '#E1E3E4',
  outline: '#BFC8CC',
  text: '#191C1D',
  textMuted: '#40484B',
  primary: '#00677C',
  onPrimary: '#FFFFFF',
  primaryContainer: '#B2EBFF',
  onPrimaryContainer: '#004E5E',
  secondaryContainer: '#CEE7F0',
  onSecondaryContainer: '#344A51',
  tertiary: '#585C7E',
  tertiaryContainer: '#DFE0FF',
  onTertiaryContainer: '#404565',
  success: '#006D3A',
  successContainer: '#85FAAC',
  onSuccessContainer: '#00522A',
  warning: '#825500',
  warningContainer: '#FFDDB4',
  onWarningContainer: '#633F00',
  danger: '#BA1A1A',
  dangerContainer: '#FFDAD6',
  onDangerContainer: '#93000A',
  inverseSurface: '#2E3132',
  inverseText: '#EFF1F2',
  scrim: '#000000',
  onImage: '#FFFFFF',
};

export const darkColors: ColorTokens = {
  background: '#111415',
  surface: '#1D2021',
  surfaceMuted: '#272A2C',
  surfaceHigh: '#323536',
  border: '#323536',
  outline: '#40484B',
  text: '#E1E3E4',
  textMuted: '#BFC8CC',
  primary: '#86D1E9',
  onPrimary: '#003642',
  primaryContainer: '#004E5E',
  onPrimaryContainer: '#B2EBFF',
  secondaryContainer: '#344A51',
  onSecondaryContainer: '#CEE7F0',
  tertiary: '#C1C4EB',
  tertiaryContainer: '#404565',
  onTertiaryContainer: '#DFE0FF',
  success: '#69DD92',
  successContainer: '#00522A',
  onSuccessContainer: '#85FAAC',
  warning: '#FFB953',
  warningContainer: '#633F00',
  onWarningContainer: '#FFDDB4',
  danger: '#FFB4AB',
  dangerContainer: '#93000A',
  onDangerContainer: '#FFDAD6',
  inverseSurface: '#E1E3E4',
  inverseText: '#2E3132',
  scrim: '#000000',
  onImage: '#FFFFFF',
};

/** 8 px tabanlı aralık sistemi */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  /** rozet, küçük etiket */
  xs: 4,
  /** küçük görsel, iskelet çizgisi */
  sm: 8,
  /** metin kutusu, liste satırı */
  md: 12,
  /** kart, görsel */
  lg: 20,
  /** alt sayfa üst köşeleri, büyük vurgu kartı */
  xl: 28,
  /** buton, chip, avatar */
  pill: 999,
} as const;

/** Inter yazı tipi ailesi; kök yerleşimde useFonts ile yüklenir (Android'de kalınlık aileden gelir). */
export const fontFamily = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const typography = {
  /** büyük karşılama başlığı, büyük puan rakamı */
  display: {
    fontFamily: fontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  heading: { fontFamily: fontFamily.semibold, fontSize: 18, lineHeight: 24, fontWeight: '600' },
  body: { fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 22, fontWeight: '400' },
  label: { fontFamily: fontFamily.semibold, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  caption: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18, fontWeight: '400' },
  /** rozet ve chip içi kısa metin */
  small: { fontFamily: fontFamily.semibold, fontSize: 12, lineHeight: 16, fontWeight: '600' },
  /** alt menü sekme yazısı */
  tab: { fontFamily: fontFamily.semibold, fontSize: 11, lineHeight: 14, fontWeight: '600' },
} as const;

/** Erişilebilirlik: dokunulabilir her öğe en az bu kadar yüksek/geniş olmalı */
export const minTouchSize = 44;

/**
 * Yalnızca yüzen öğelerde (alt sayfa, yüzen buton, kısa bildirim) gölge. Koyu temada gölge yok, ton farkı var.
 * boxShadow yeni mimaride (Expo SDK 57 varsayılanı) iOS ve Android'de çalışır.
 */
export const shadows = {
  light: { float: '0px 8px 24px rgba(0, 0, 0, 0.08)' },
  dark: { float: undefined },
} as const;

/** Buton ve metin kutusu yüksekliği */
export const controlHeight = 48;
