import { ChevronRight, Clock, Flame, Leaf, Star } from 'lucide-react-native';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Card, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import type { MenuDish, MenuMeal } from './api';

/**
 * Bir öğün kartı — Tasarım: design/make/src/kampus/Dining.tsx → Meal
 * Başlık, saat, fiyat ve toplam kalori; her yemekte kalori, vejetaryen işareti ve puan.
 * Yemeğe dokununca puan ve yorum ekranı açılır.
 */
export function MealCard({
  meal,
  price,
  onDish,
}: {
  meal: MenuMeal;
  price: string;
  onDish: (dish: MenuDish) => void;
}) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  return (
    <Card padded={false}>
      <View
        style={[
          styles.row,
          styles.header,
          { paddingHorizontal: spacing.lg, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.flex}>
          <AppText variant="heading" accessibilityRole="header">
            {t(`menu.meals.${meal.type}`)}
          </AppText>
          <View style={[styles.row, { gap: 4 }]}>
            <Clock size={13} color={colors.textMuted} />
            <AppText variant="caption" muted>
              {meal.hours}
            </AppText>
          </View>
        </View>
        <View style={styles.end}>
          <AppText variant="label">{price}</AppText>
          <AppText variant="caption" muted>
            {t('menu.kcal', { count: meal.totalCalories })}
          </AppText>
        </View>
      </View>
      {meal.items.map((dish, i) => (
        <Fragment key={dish.id}>
          {i > 0 ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={[
              dish.name,
              dish.calories ? t('menu.kcal', { count: dish.calories }) : '',
              dish.average !== null
                ? t('common.ratingOf', { value: dish.average.toLocaleString('tr-TR') })
                : '',
            ]
              .filter(Boolean)
              .join(', ')}
            onPress={() => onDish(dish)}
            style={({ pressed }) => [
              styles.row,
              styles.dish,
              {
                paddingHorizontal: spacing.lg,
                gap: spacing.md,
                backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
              },
            ]}
          >
            <View style={styles.flex}>
              <View style={[styles.row, { gap: 6 }]}>
                <AppText>{dish.name}</AppText>
                {dish.isVegetarian ? (
                  <Leaf
                    size={14}
                    color={colors.success}
                    accessibilityLabel={t('menu.vegetarian')}
                  />
                ) : null}
              </View>
              {dish.calories ? (
                <View style={[styles.row, { gap: 4 }]}>
                  <Flame size={12} color={colors.textMuted} />
                  <AppText variant="caption" muted>
                    {t('menu.kcal', { count: dish.calories })}
                  </AppText>
                </View>
              ) : null}
            </View>
            {dish.average !== null ? (
              <View style={[styles.row, { gap: 4 }]}>
                <Star size={14} color={colors.warning} fill={colors.warning} />
                <AppText variant="caption">
                  {dish.average.toLocaleString('tr-TR', { minimumFractionDigits: 1 })}
                </AppText>
              </View>
            ) : null}
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>
        </Fragment>
      ))}
    </Card>
  );
}

export function MealCardSkeleton() {
  const { spacing } = useTheme();
  return (
    <Card>
      <View style={{ gap: spacing.md }}>
        <View style={[styles.row, styles.between]}>
          <Skeleton width={110} height={20} />
          <Skeleton width={70} height={20} />
        </View>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.row, styles.between]}>
            <Skeleton width="60%" />
            <Skeleton width={50} />
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  flex: { flex: 1, minWidth: 0 },
  end: { alignItems: 'flex-end' },
  header: { paddingVertical: 12, borderBottomWidth: 1 },
  dish: { minHeight: 56, paddingVertical: 8 },
  divider: { height: 1 },
});
