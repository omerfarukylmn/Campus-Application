import type { LucideIcon } from 'lucide-react-native';
import { CalendarClock, Utensils } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, PressableScale } from '@/components/ui';
import { useTheme } from '@/theme';
import type { EventSummary } from '@/features/events/api';
import { formatEventShort } from '@/features/events/format';
import type { TodayMenu } from '@/features/menu/use-today-menu';

/** "Pazartesi, 23 Kasım" biçiminde bugünün tarihi */
const todayLabel = () => {
  const now = new Date();
  const weekday = now.toLocaleDateString('tr-TR', { weekday: 'long' });
  const dayMonth = now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  return `${weekday.charAt(0).toLocaleUpperCase('tr-TR')}${weekday.slice(1)}, ${dayMonth}`;
};

interface TileProps {
  icon: LucideIcon;
  corner: string;
  caption: string;
  title: string;
  onPress: () => void;
}

/** Karşılama alanındaki özet kutusu: surface zemin, 20 köşe; basınca 0,98 */
function SummaryTile({ icon: Icon, corner, caption, title, onPress }: TileProps) {
  const { colors, spacing, radius, motion } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${caption}, ${corner}`}
      onPress={onPress}
      scaleTo={motion.pressScale.card}
      style={[
        styles.tile,
        { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md },
      ]}
    >
      <View style={styles.tileTop}>
        <View style={[styles.tileIcon, { backgroundColor: colors.surfaceMuted }]}>
          <Icon size={18} color={colors.primary} />
        </View>
        <AppText variant="small" muted numberOfLines={1}>
          {corner}
        </AppText>
      </View>
      <AppText variant="small" muted numberOfLines={1} style={{ marginTop: spacing.md }}>
        {caption}
      </AppText>
      <AppText variant="label" numberOfLines={1}>
        {title}
      </AppText>
    </PressableScale>
  );
}

export interface WelcomeCardProps {
  name?: string;
  /** Sıradaki etkinlik: katıldığı ilk etkinlik, yoksa ilk yaklaşan etkinlik */
  nextEvent?: EventSummary | null;
  /** Bugünün menüsü (features/menu → useTodayMenu) */
  todayMenu: TodayMenu;
  onMenuPress: () => void;
  onEventPress: () => void;
}

/** Anasayfa karşılama alanı: primaryContainer zemin, 28 köşe, display selam + iki özet kutusu */
export function WelcomeCard({
  name,
  nextEvent,
  todayMenu,
  onMenuPress,
  onEventPress,
}: WelcomeCardProps) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const fg = { color: colors.onPrimaryContainer };
  const menu =
    todayMenu.state === 'meal' && todayMenu.meal
      ? {
          corner: todayMenu.meal.hours,
          caption: t('common.home.todayMenu', {
            meal: t(todayMenu.meal.type === 'LUNCH' ? 'common.home.lunch' : 'common.home.dinner'),
            price: todayMenu.price,
          }),
          title: todayMenu.dish ?? '',
        }
      : {
          corner: '',
          caption: t('menu.title'),
          title: todayMenu.state === 'loading' ? '…' : t(`menu.home.${todayMenu.state}`),
        };
  const greeting = name
    ? `${t('common.home.greeting')}, ${name.split(' ')[0]}`
    : t('common.home.greeting');

  return (
    <View
      style={{
        backgroundColor: colors.primaryContainer,
        borderRadius: radius.xl,
        padding: spacing.xl - 4,
      }}
    >
      <AppText variant="caption" style={fg}>
        {todayLabel()}
      </AppText>
      <AppText variant="display" style={[fg, { marginTop: spacing.xs }]} accessibilityRole="header">
        {greeting}
      </AppText>
      <View style={[styles.tiles, { gap: spacing.sm, marginTop: spacing.xl - 4 }]}>
        <SummaryTile
          icon={Utensils}
          corner={menu.corner}
          caption={menu.caption}
          title={menu.title}
          onPress={onMenuPress}
        />
        <SummaryTile
          icon={CalendarClock}
          corner={
            nextEvent
              ? formatEventShort(nextEvent.startsAt, {
                  today: t('common.home.today'),
                  tomorrow: t('common.home.tomorrow'),
                })
              : ''
          }
          caption={nextEvent ? nextEvent.location : t('common.home.noEventCaption')}
          title={nextEvent ? nextEvent.title : t('common.home.noEvent')}
          onPress={onEventPress}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row' },
  tile: { flex: 1, minWidth: 0 },
  tileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  tileIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
