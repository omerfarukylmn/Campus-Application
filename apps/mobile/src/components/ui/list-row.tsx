import type { LucideIcon } from 'lucide-react-native';
import { ChevronRight } from 'lucide-react-native';
import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import { AppText } from './app-text';
import { type Tone, toneColors } from './badge';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  /** İkon dairesinin tonu */
  tone?: Tone;
  /** Sağdaki öğe; verilmezse ve onPress varsa ok işareti */
  trailing?: ReactNode;
  onPress?: () => void;
}

/** Liste satırı: en az 64 px. ListGroup içinde kullanın; satırlar arasındaki çizgiyi ListGroup çizer. */
export function ListRow({
  title,
  subtitle,
  icon: Icon,
  tone = 'primary',
  trailing,
  onPress,
}: ListRowProps) {
  const { colors, spacing } = useTheme();
  const c = toneColors(colors, tone);
  const content = (
    <>
      {Icon ? (
        <View style={[styles.icon, { backgroundColor: c.bg }]}>
          <Icon size={20} color={c.fg} />
        </View>
      ) : null}
      <View style={styles.text}>
        <AppText variant="label" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" muted numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing ?? (onPress ? <ChevronRight size={20} color={colors.textMuted} /> : null)}
    </>
  );
  const pad = { paddingHorizontal: spacing.lg, gap: spacing.md };

  if (!onPress) return <View style={[styles.row, pad]}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pad,
        pressed && { backgroundColor: colors.surfaceMuted },
      ]}
    >
      {content}
    </Pressable>
  );
}

/** Satırları tek kartta toplar; aralarına ince border çizer (iOS gruplu liste) */
export function ListGroup({ children }: { children: ReactNode }) {
  const { colors, radius, spacing } = useTheme();
  const items = Children.toArray(children);
  return (
    <View
      style={[
        styles.group,
        { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg },
      ]}
    >
      {items.map((child, i) => (
        <Fragment key={i}>
          {child}
          {i < items.length - 1 ? (
            <View
              style={[styles.divider, { backgroundColor: colors.border, marginLeft: spacing.lg }]}
            />
          ) : null}
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  group: { borderWidth: 1, overflow: 'hidden', alignSelf: 'stretch' },
  divider: { height: 1 },
});
