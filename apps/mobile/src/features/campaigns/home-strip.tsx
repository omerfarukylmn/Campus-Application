import { useRouter } from 'expo-router';
import { AlertTriangle, ChevronRight, TicketX } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Badge, Card, ListGroup, ListRow, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import { useHomeCampaigns } from './api';

const CARD_WIDTH = 264;

/** Anasayfadaki yatay "Kampanyalar" şeridi — Sahibi: Üye 5 · Tasarım: Home.tsx → Kampanyalar */
export function HomeCampaignsStrip() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing, radius } = useTheme();
  const query = useHomeCampaigns(6);

  if (query.isError) {
    return (
      <ListGroup>
        <ListRow
          icon={AlertTriangle}
          tone="danger"
          title={t('campaigns.homeError')}
          subtitle={t('announcements.homeRetry')}
          onPress={() => void query.refetch()}
        />
      </ListGroup>
    );
  }
  if (query.data?.length === 0) {
    return (
      <ListGroup>
        <ListRow icon={TicketX} tone="neutral" title={t('campaigns.emptyAllTitle')} />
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
        ? query.data.map((campaign) => (
            <Card
              key={campaign.id}
              style={styles.card}
              onPress={() =>
                router.push({ pathname: '/campaigns/[id]', params: { id: campaign.id } })
              }
              accessibilityLabel={`${campaign.business.name}, ${campaign.discountLabel}, ${campaign.title}`}
            >
              <View style={styles.head}>
                <AppText variant="label" numberOfLines={1} style={styles.flex}>
                  {campaign.business.name}
                </AppText>
                <Badge label={campaign.discountLabel} tone="tertiary" />
              </View>
              <AppText muted numberOfLines={2} style={[styles.text, { marginTop: spacing.sm }]}>
                {campaign.title}
              </AppText>
              <View style={[styles.head, { marginTop: spacing.md }]}>
                <AppText variant="caption" muted numberOfLines={1} style={styles.flex}>
                  {campaign.business.address}
                </AppText>
                <ChevronRight size={16} color={colors.primary} />
              </View>
            </Card>
          ))
        : [0, 1].map((i) => (
            <Skeleton key={i} width={CARD_WIDTH} height={132} radius={radius.lg} />
          ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { width: CARD_WIDTH },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { minHeight: 44 },
});
