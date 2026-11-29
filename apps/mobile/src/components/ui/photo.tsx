import { Image, type ImageProps } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { mediaUri } from '@/core/api/media-url';
import { useTheme } from '@/theme';

export interface PhotoProps {
  uri: string | null | undefined;
  /** Ekran okuyucu açıklaması; süs görseli ise boş bırakın */
  alt?: string;
  style?: StyleProp<ViewStyle>;
  /** Köşe yarıçapı; varsayılan 20 (kart ve görsel) */
  radius?: number;
  /** Üstüne yazı gelecekse alttan kararan degrade (siyah %0 → %60) */
  scrim?: boolean;
  contentFit?: ImageProps['contentFit'];
}

/** Fotoğraf: yüklenemezse surfaceMuted zemin kalır, kırık görsel veya alt metin görünmez */
export function Photo({ uri, alt, style, radius, scrim, contentFit = 'cover' }: PhotoProps) {
  const { colors, radius: r } = useTheme();
  const [failed, setFailed] = useState(false);
  return (
    <View
      accessible={!!alt}
      accessibilityLabel={alt}
      accessibilityRole={alt ? 'image' : undefined}
      style={[
        styles.root,
        { borderRadius: radius ?? r.lg, backgroundColor: colors.surfaceMuted },
        style,
      ]}
    >
      {uri && !failed ? (
        <Image
          source={{ uri: mediaUri(uri) ?? undefined }}
          contentFit={contentFit}
          transition={200}
          onError={() => setFailed(true)}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {scrim ? (
        <LinearGradient
          colors={[`${colors.scrim}00`, `${colors.scrim}99`]}
          locations={[0.35, 1]}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
});
