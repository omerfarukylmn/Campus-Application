import { useRouter } from 'expo-router';
import { AlertTriangle, BedDouble, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Card, ListGroup, ListRow, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import { useHomeDorms } from './api';
import { DormBadges } from './dorm-badges';
import { campusDistance, priceRangeLabel } from './format';

const CARD_WIDTH = 248;

/** Anasayfadaki yatay "Yurtlar" şeridi: kampüse en yakın yurtlar ve aylık fiyatları. Sahibi: Üye 6 */
export function HomeDormsStrip() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing, radius } = useTheme();
  const query = useHomeDorms(6);

  if (query.isError) {
    return (
      <ListGroup>
        <ListRow
          icon={AlertTriangle}
          tone="danger"
          title={t('dorms.homeError')}
          subtitle={t('announcements.homeRetry')}
          onPress={() => void query.refetch()}
        />
      </ListGroup>
    );
  }
  if (query.data?.length === 0) {
    return (
      <ListGroup>
        <ListRow icon={BedDouble} tone="neutral" title={t('dorms.homeEmpty')} />
      </ListGroup>
    );
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={CARD_WIDTH + spacing.md}
      decelerationRate="fast"
      style={{ marginHorizontal: -spacing.lg }}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
    >
      {query.data
        ? query.data.map((dorm) => {
            const price = priceRangeLabel(dorm.price);
            return (
              <Card
                key={dorm.id}
                style={[styles.card, { gap: spacing.sm }]}
                onPress={() => router.push({ pathname: '/dorms/[id]', params: { id: dorm.id } })}
                accessibilityLabel={`${dorm.name}, ${price ?? t('dorms.callForPrice')}`}
              >
                <DormBadges type={dorm.type} gender={dorm.gender} />
                <AppText variant="label" numberOfLines={2} style={styles.name}>
                  {dorm.name}
                </AppText>
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <AppText variant="caption" muted numberOfLines={1}>
                      {price ? `${t('dorms.monthly')} ${price}` : t('dorms.callForPrice')}
                    </AppText>
                    <AppText variant="caption" muted numberOfLines={1}>
                      {t('dorms.fromCampus', { distance: campusDistance(dorm.distanceMeters) })}
                    </AppText>
                  </View>
                  <ChevronRight size={16} color={colors.primary} />
                </View>
              </Card>
            );
          })
        : [0, 1].map((i) => (
            <Skeleton key={i} width={CARD_WIDTH} height={128} radius={radius.lg} />
          ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: { width: CARD_WIDTH },
  name: { minHeight: 40 },
});
