import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import { AppText } from './app-text';
import { Badge, type Tone } from './badge';
import { Photo } from './photo';
import { PressableScale } from './pressable-scale';

export interface ImageCardProps {
  uri: string | null | undefined;
  title: string;
  /** Başlığın üstündeki küçük yazı (ör. topluluk adı) */
  overline?: string;
  /** Başlığın altındaki satırlar (ör. "22 Kas 2026, 19:00 · Kongre Merkezi") */
  lines?: string[];
  /** Sol üstteki rozet (ör. kategori) */
  badge?: { label: string; tone?: Tone };
  /** Sağ üst köşedeki öğe (ör. "Katılıyorsun" rozeti, kaydet butonu) */
  topRight?: ReactNode;
  width?: number;
  height?: number;
  onPress?: () => void;
}

/**
 * Degradeli fotoğraf kartı: 20 köşe, görselin altı %60 kararır, yazılar beyaz.
 * Etkinlik, tur ve yurt kartları bunu kullanır (Make: EventCard). Basınca 0,98'e küçülür.
 */
export function ImageCard({
  uri,
  title,
  overline,
  lines = [],
  badge,
  topRight,
  width,
  height = 220,
  onPress,
}: ImageCardProps) {
  const { colors, spacing, radius, motion } = useTheme();
  const white = { color: colors.onImage };
  return (
    <PressableScale
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={[overline, title, ...lines].filter(Boolean).join(', ')}
      onPress={onPress}
      disabled={!onPress}
      scaleTo={motion.pressScale.card}
      style={[styles.root, { width, height, borderRadius: radius.lg }, !width && styles.full]}
    >
      <Photo uri={uri} scrim style={StyleSheet.absoluteFill} radius={radius.lg} />
      {badge ? (
        <View style={[styles.topLeft, { top: spacing.md, left: spacing.md }]}>
          <Badge label={badge.label} tone={badge.tone ?? 'neutral'} />
        </View>
      ) : null}
      {topRight ? (
        <View style={[styles.topRight, { top: spacing.md, right: spacing.md }]}>{topRight}</View>
      ) : null}
      <View style={[styles.bottom, { left: spacing.lg, right: spacing.lg, bottom: spacing.lg }]}>
        {overline ? (
          <AppText variant="small" numberOfLines={1} style={white}>
            {overline}
          </AppText>
        ) : null}
        <AppText variant="heading" numberOfLines={2} style={white}>
          {title}
        </AppText>
        {lines.map((line, i) => (
          <AppText
            key={i}
            variant="caption"
            numberOfLines={1}
            style={[white, i === 0 && { marginTop: 4 }]}
          >
            {line}
          </AppText>
        ))}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
  full: { alignSelf: 'stretch' },
  topLeft: { position: 'absolute' },
  topRight: { position: 'absolute' },
  bottom: { position: 'absolute' },
});
