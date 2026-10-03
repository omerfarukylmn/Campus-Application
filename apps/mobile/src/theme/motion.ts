/**
 * Hareket tokenları — Sahibi: Üye 1 (tasarım sistemi)
 * Figma Make'teki "Hareket" bölümüyle birebir aynı. Süre, eğri veya yay değerini ekranda elle yazmayın;
 * buradan alın: import { motion } from '@/theme';
 */
import { Easing } from 'react-native-reanimated';

export const motion = {
  duration: {
    /** renk, opaklık */
    fast: 150,
    /** öğe girişi, chip, sekme */
    normal: 250,
    /** alt sayfa, ekran geçişi — bundan uzun hareket yok */
    slow: 400,
  },
  easing: {
    /** ekrana giren öğeler */
    enter: Easing.bezier(0.05, 0.7, 0.1, 1),
    /** ekrandan çıkan öğeler */
    exit: Easing.bezier(0.3, 0, 0.8, 0.15),
    /** genel geçişler */
    standard: Easing.bezier(0.2, 0, 0, 1),
  },
  /** Dokunma geri bildirimi: withSpring(değer, motion.spring) */
  spring: { stiffness: 300, damping: 20, mass: 1 },
  /** Liste ve ızgara öğeleri arasındaki giriş gecikmesi; 12. öğeden sonra artmaz */
  stagger: 40,
  staggerMax: 11,
  /** Basınca küçülme oranı */
  pressScale: { button: 0.96, card: 0.98, tab: 0.85, fab: 0.92 },
} as const;

export type Motion = typeof motion;
