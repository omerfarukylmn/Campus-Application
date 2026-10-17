import type { LatLng } from '@kampus/shared';
import type { Ref } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { PlaceCategory } from './api';

/** Haritadaki bir işaret: mekan (tür simgesi) veya tur durağı (numara) */
export interface MapPoint extends LatLng {
  id: string;
  /** Ekran okuyucu metni; name verilmezse işaretin altında da bu yazar */
  label: string;
  /** İşaretin altında yazan kısa ad (ör. tur durağında yalnızca mekanın adı) */
  name?: string;
  category?: PlaceCategory;
  number?: number;
}

export interface CampusMapHandle {
  /** Haritayı bir noktaya yaklaştırır */
  focus: (point: LatLng) => void;
  /** Bütün noktaları sığdırır */
  fit: (points: LatLng[]) => void;
}

export interface CampusMapProps {
  ref?: Ref<CampusMapHandle>;
  points: MapPoint[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  /** Boş yere dokununca (seçimi kaldırmak için) */
  onMapPress?: () => void;
  /** Tur rotası: durakları sırayla birleştiren çizgi */
  route?: LatLng[];
  showsUserLocation?: boolean;
  /** Üstteki arama ve alttaki kart/menü için boşluk: Apple/Google yazısı ve odak bunlara göre */
  padding?: { top: number; bottom: number };
  /** Küçük önizleme haritası: kaydırma ve yakınlaştırma kapalı */
  static?: boolean;
  /** İlk açılışta bu noktaya yakın */
  initialCenter?: LatLng;
  /** Harita hazır olunca bu noktaların hepsini sığdır (tur rotası) */
  initialFit?: LatLng[];
  style?: StyleProp<ViewStyle>;
}

/** Kampüsün tamamını gösteren ilk görünüm (yaklaşık 2,5 km; hastane ve yurtlar dahil) */
export const CAMPUS_DELTA = 0.024;
/** Bir noktaya odaklanınca (yaklaşık 500 m) */
export const FOCUS_DELTA = 0.005;
/** Bu kadar yakınlaşınca (yaklaşık 1 km) işaretlerin altında mekan adları yazar */
export const LABEL_DELTA = 0.01;
/** Haritada en fazla bu kadar işaret varsa (süzülmüş liste, tur durakları) adlar her zaman yazar */
export const LABEL_MAX_POINTS = 8;
