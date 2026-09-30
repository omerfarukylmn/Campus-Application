/**
 * Tasarım tokenları — Sahibi: Üye 1 (tasarım sistemi)
 * Renk kodu ve sabit ölçüler YALNIZCA bu dosyada yazılır. Ekranlar useTheme() ile bunları kullanır.
 * Figma kütüphanesindeki değerler değişirse sadece bu dosya güncellenir.
 */

export interface ColorTokens {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  success: string;
  warning: string;
  danger: string;
}

export const lightColors: ColorTokens = {
  background: '#FFFFFF',
  surface: '#F6F7F9',
  surfaceMuted: '#ECEEF2',
  border: '#DFE2E8',
  text: '#12151A',
  textMuted: '#5C6470',
  primary: '#1F5EFF',
  onPrimary: '#FFFFFF',
  success: '#1E9E5A',
  warning: '#B97A00',
  danger: '#D13B3B',
};

export const darkColors: ColorTokens = {
  background: '#0F1115',
  surface: '#181B21',
  surfaceMuted: '#22262E',
  border: '#2C313A',
  text: '#F2F4F7',
  textMuted: '#A0A7B3',
  primary: '#5B8BFF',
  onPrimary: '#0F1115',
  success: '#3CC47C',
  warning: '#E0A83A',
  danger: '#F06A6A',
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
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

export const typography = {
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700' },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
} as const;

/** Erişilebilirlik: dokunulabilir her öğe en az bu kadar yüksek/geniş olmalı */
export const minTouchSize = 44;
