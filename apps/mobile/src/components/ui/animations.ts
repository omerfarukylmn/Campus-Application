/**
 * Ortak giriş/çıkış hareketleri — Sahibi: Üye 1
 * Make'teki m-rise, m-drop, m-slide-l, m-grow sınıflarının React Native karşılıkları.
 * Kullanım: <Animated.View entering={enter.rise(index)} />
 * Telefonda "Hareketi azalt" açıksa Reanimated bu hareketleri kendiliğinden atlar.
 *
 * Web sürümü (pnpm sinif): Reanimated 4 web'de özel (Keyframe ya da fonksiyon) giriş hareketi
 * bittikten sonra öğeyi ilk ölçüsüyle position: absolute yapıyor; altındaki öğeler onun üstüne
 * biniyor ve düğmelere basılamıyordu (ör. giriş ekranındaki "Giriş yap"). Web'de bu yüzden
 * Reanimated'in hazır FadeIn hareketi kullanılır; telefonda hareketler aynen kalır.
 */
import { Platform } from 'react-native';
import {
  Easing,
  type EntryExitAnimationFunction,
  FadeIn,
  FadeOut,
  Keyframe,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const EASE_IN = Easing.bezier(0.05, 0.7, 0.1, 1);
const EASE_OUT = Easing.bezier(0.3, 0, 0.8, 0.15);
const NORMAL = 250;
const STAGGER = 40;
const STAGGER_MAX = 11;
const WEB = Platform.OS === 'web';
const webFade = (delay = 0) => FadeIn.duration(NORMAL).delay(delay);

/** Büyüyerek belirme: ölçek 0,6 → 1 (yay), opaklık 0 → 1 */
const grow: EntryExitAnimationFunction = () => {
  'worklet';
  return {
    initialValues: { opacity: 0, transform: [{ scale: 0.6 }] },
    animations: {
      opacity: withTiming(1, { duration: 150 }),
      transform: [{ scale: withSpring(1, { stiffness: 300, damping: 20, mass: 1 }) }],
    },
  };
};

export const enter = {
  /** Aşağıdan 12 px kayarak belirme; listede index ile 40 ms arayla (en fazla 12 öğe) */
  rise: (index = 0) =>
    WEB
      ? webFade(Math.min(index, STAGGER_MAX) * STAGGER)
      : new Keyframe({
          0: { opacity: 0, transform: [{ translateY: 12 }] },
          100: { opacity: 1, transform: [{ translateY: 0 }], easing: EASE_IN },
        })
          .duration(NORMAL)
          .delay(Math.min(index, STAGGER_MAX) * STAGGER),
  /** Yukarıdan 6 px düşerek belirme (hata yazısı) */
  drop: () =>
    WEB
      ? webFade()
      : new Keyframe({
          0: { opacity: 0, transform: [{ translateY: -6 }] },
          100: { opacity: 1, transform: [{ translateY: 0 }], easing: EASE_IN },
        }).duration(NORMAL),
  /** Soldan 8 px kayarak belirme (chip tik işareti) */
  slideLeft: () =>
    WEB
      ? webFade()
      : new Keyframe({
          0: { opacity: 0, transform: [{ translateX: -8 }] },
          100: { opacity: 1, transform: [{ translateX: 0 }], easing: EASE_IN },
        }).duration(NORMAL),
  grow: WEB ? FadeIn.duration(150) : grow,
  fade: () => FadeIn.duration(200),
};

export const exit = {
  fade: () => FadeOut.duration(150).easing(EASE_OUT),
};
