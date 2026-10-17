import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { mediaUri } from '@/core/api/media-url';
import { useTheme } from '@/theme';

export interface AvatarProps {
  name: string;
  /** Fotoğraf adresi; yoksa baş harfler gösterilir */
  uri?: string | null;
  size?: number;
}

/** Yuvarlak avatar: fotoğraf veya (fotoğraf yoksa ya da açılmazsa) secondaryContainer zeminde baş harfler */
export function Avatar({ name, uri, size = 40 }: AvatarProps) {
  const { colors, typography } = useTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const fontFamily = typography.label.fontFamily;
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0]?.toLocaleUpperCase('tr-TR'))
    .slice(0, size < 32 ? 1 : 2)
    .join('');
  const box = { width: size, height: size, borderRadius: size / 2 };

  if (uri && uri !== failedUri) {
    return (
      <Image
        source={{ uri: mediaUri(uri) ?? undefined }}
        onError={() => setFailedUri(uri)}
        accessibilityLabel={name}
        style={[box, { backgroundColor: colors.surfaceMuted }]}
        transition={200}
      />
    );
  }
  return (
    <View
      accessibilityLabel={name}
      style={[styles.center, box, { backgroundColor: colors.secondaryContainer }]}
    >
      <Text
        style={{
          color: colors.onSecondaryContainer,
          fontFamily,
          fontWeight: '600',
          fontSize: Math.round(size * 0.38),
        }}
      >
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
