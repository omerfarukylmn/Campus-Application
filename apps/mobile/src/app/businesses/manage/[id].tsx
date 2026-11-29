import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronRight, Eye, Pencil, Plus, TicketPlus } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  ListGroup,
  ListRow,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useBusiness, useManagedCampaigns } from '@/features/campaigns/api';
import { formatUntil } from '@/features/campaigns/format';
import { STAGE_TONE, stageOf } from '@/features/campaigns/status';
import { useTheme } from '@/theme';

/**
 * İşletmeni yönet (işletme sahibi) — Sahibi: Üye 5
 * Bilgileri düzenleme, işletme sayfası ve bütün kampanyalar (taslak, onayda, yayında, biten).
 */
export default function ManageBusinessScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing, radius } = useTheme();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const business = useBusiness(id);
  const query = useManagedCampaigns(id);
  const refresh = usePullToRefresh(() => Promise.all([business.refetch(), query.refetch()]));
  // Ekran açıldığı an; her çizimde saat okunmasın (React Compiler saflık kuralı)
  const [openedAt] = useState(Date.now);
  const create = () => router.push({ pathname: '/campaigns/new', params: { businessId: id } });

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar
        title={business.data?.name ?? t('campaigns.manage.title')}
        right={<IconButton icon={Plus} label={t('campaigns.manage.new')} onPress={create} />}
      />
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.md,
          paddingBottom: insets.bottom + spacing.xl,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        <ListGroup>
          <ListRow
            icon={Pencil}
            title={t('campaigns.manage.editInfo')}
            onPress={() => router.push({ pathname: '/businesses/edit/[id]', params: { id } })}
          />
          <ListRow
            icon={Eye}
            title={t('campaigns.manage.viewPage')}
            onPress={() => router.push({ pathname: '/businesses/[id]', params: { id } })}
          />
        </ListGroup>

        <View style={[styles.row, { marginTop: spacing.md }]}>
          <AppText variant="heading" accessibilityRole="header" style={styles.flex}>
            {t('campaigns.manage.campaigns')}
          </AppText>
          {query.data && query.data.items.length > 0 ? (
            <Button variant="text" icon={Plus} label={t('campaigns.manage.new')} onPress={create} />
          ) : null}
        </View>

        {query.isPending ? (
          [0, 1, 2].map((i) => <Skeleton key={i} height={92} radius={radius.lg} />)
        ) : query.isError ? (
          <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            icon={TicketPlus}
            title={t('campaigns.manage.empty')}
            description={t('campaigns.manage.emptyText')}
            actionLabel={t('campaigns.manage.new')}
            onAction={create}
          />
        ) : (
          <>
            {query.data.items.map((campaign, i) => {
              const stage = stageOf(campaign, openedAt);
              const status = t(`campaigns.manage.status.${stage}`);
              return (
                <Appear key={campaign.id} index={Math.min(i, 8)}>
                  <Card
                    accessibilityLabel={`${campaign.title}, ${status}`}
                    onPress={() =>
                      router.push({ pathname: '/campaigns/[id]', params: { id: campaign.id } })
                    }
                  >
                    <View style={[styles.row, { gap: spacing.md }]}>
                      <View style={[styles.flex, { gap: spacing.xs }]}>
                        <View style={[styles.row, { gap: spacing.sm }]}>
                          <Badge tone={STAGE_TONE[stage]} label={status} />
                          <AppText variant="small" muted>
                            {campaign.discountLabel}
                          </AppText>
                        </View>
                        <AppText
                          variant="label"
                          numberOfLines={2}
                          style={{ marginTop: spacing.xs }}
                        >
                          {campaign.title}
                        </AppText>
                        <AppText variant="caption" muted>
                          {`${formatUntil(campaign.startsAt)} – ${formatUntil(campaign.endsAt)}`}
                        </AppText>
                        {stage === 'REJECTED' && campaign.rejectReason ? (
                          <AppText variant="caption" style={{ color: colors.danger }}>
                            {t('campaigns.manage.rejectedText', { reason: campaign.rejectReason })}
                          </AppText>
                        ) : null}
                      </View>
                      <ChevronRight size={20} color={colors.textMuted} />
                    </View>
                  </Card>
                </Appear>
              );
            })}
            {query.hasNextPage ? (
              <Button
                variant="text"
                label={t('common.loadMore')}
                loading={query.isFetchingNextPage}
                onPress={() => void query.fetchNextPage()}
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
