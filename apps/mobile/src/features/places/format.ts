import { distanceMeters, formatDistanceTr, type LatLng, walkingMinutes } from '@kampus/shared';
import { Platform } from 'react-native';

/** Telefonun harita uygulamasında yürüyerek yol tarifi */
export function walkingDirectionsUrl(to: LatLng): string {
  const point = `${to.lat},${to.lng}`;
  return Platform.OS === 'ios'
    ? `https://maps.apple.com/?daddr=${point}&dirflg=w`
    : `https://www.google.com/maps/dir/?api=1&destination=${point}&travelmode=walking`;
}

/** Kullanıcının konumu biliniyorsa "300 m · yürüyerek 4 dk" için parçalar */
export function walkFrom(from: LatLng | null, to: LatLng) {
  if (!from) return null;
  const meters = distanceMeters(from, to);
  return { distance: formatDistanceTr(meters), minutes: walkingMinutes(meters) };
}
