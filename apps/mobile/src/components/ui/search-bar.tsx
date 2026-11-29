import { Search, X } from 'lucide-react-native';
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';

export interface SearchBarProps extends Pick<TextInputProps, 'autoFocus' | 'onSubmitEditing'> {
  placeholder: string;
  /** Verilirse gerçek arama kutusu olur; verilmezse dokununca onPress çalışan buton olur */
  value?: string;
  onChangeText?: (v: string) => void;
  onPress?: () => void;
  /** Haritanın üstünde: surface zemin ve yüzen gölge */
  floating?: boolean;
}

/**
 * Arama çubuğu: 48 px, surfaceMuted, 12 köşe. Anasayfada buton, arama ekranında gerçek kutu.
 * floating: haritanın üstünde surface zemin + shadow.float.
 */
export function SearchBar({
  placeholder,
  value,
  onChangeText,
  onPress,
  autoFocus,
  onSubmitEditing,
  floating,
}: SearchBarProps) {
  const { t } = useTranslation();
  const { colors, spacing, radius, typography, controlHeight, motion, shadow } = useTheme();
  const box = {
    minHeight: controlHeight,
    borderRadius: radius.md,
    backgroundColor: floating ? colors.surface : colors.surfaceMuted,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    ...(floating ? { boxShadow: shadow.float } : {}),
  };

  if (!onChangeText) {
    return (
      <PressableScale
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        onPress={onPress}
        scaleTo={motion.pressScale.card}
        style={[styles.row, box]}
      >
        <Search size={22} color={colors.textMuted} />
        <AppText muted numberOfLines={1} style={styles.flex}>
          {placeholder}
        </AppText>
      </PressableScale>
    );
  }

  return (
    <View style={[styles.row, box]}>
      <Search size={22} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        cursorColor={colors.primary}
        selectionColor={colors.primary}
        autoFocus={autoFocus}
        onSubmitEditing={onSubmitEditing}
        returnKeyType="search"
        accessibilityLabel={placeholder}
        style={[styles.input, typography.body, { color: colors.text, paddingVertical: 12 }]}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.clear')}
          onPress={() => onChangeText('')}
          hitSlop={12}
        >
          <X size={20} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  flex: { flex: 1 },
  // minWidth 0: dar alanda simge değil yazı kutusu küçülsün
  // Web'de tarayıcının kendi odak çerçevesi çizilmesin
  input: { flex: 1, minWidth: 0, ...(Platform.OS === 'web' ? { outlineWidth: 0 } : null) },
});
