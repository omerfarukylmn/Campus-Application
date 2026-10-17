import { formatRelativeTr } from '@kampus/shared';
import { type Href, useRouter } from 'expo-router';
import { CircleX, Eye, EyeOff, ExternalLink, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Badge, Banner, ListGroup, ListRow, Sheet, useSnackbar } from '@/components/ui';
import { queryClient } from '@/core/api/query-client';
import { HideSheet } from '@/features/reports/hide-sheet';
import { useTheme } from '@/theme';
import { adminKeys, type ReportGroup, useResolveReport } from './api';

/**
 * Şikayet edilen içerik üzerinde işlemler — Sahibi: Üye 2
 * İçeriğe git, yazarın profili, yayından kaldır (gerekçeyle), şikayeti kapat, yeniden yayına al.
 */
export function ReportActionsSheet({
  group,
  onClose,
}: {
  group: ReportGroup | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const resolve = useResolveReport();
  const [hiding, setHiding] = useState<ReportGroup | null>(null);
  const preview = group?.preview ?? null;

  const go = (href: Href) => {
    onClose();
    router.push(href);
  };

  const act = (action: 'dismiss' | 'restore') => {
    if (!group) return;
    resolve.mutate(
      { targetType: group.targetType, targetId: group.targetId, action },
      {
        onSuccess: () => {
          onClose();
          snackbar.show(
            t(
              action === 'dismiss' ? 'reports.moderation.dismissed' : 'reports.moderation.restored',
            ),
          );
        },
        onError: (error) => snackbar.show(error.message),
      },
    );
  };

  return (
    <>
      <Sheet
        visible={group !== null && hiding === null}
        onClose={onClose}
        title={group ? t(`reports.moderation.types.${group.targetType}`) : undefined}
      >
        {group ? (
          <ScrollView style={styles.scroll} contentContainerStyle={{ gap: spacing.md }}>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="label">{preview?.title ?? t('reports.moderation.removed')}</AppText>
              {preview ? (
                <AppText variant="caption" muted>
                  {`${t('reports.moderation.by', { name: preview.authorName ?? '—' })} · ${formatRelativeTr(preview.createdAt)}`}
                </AppText>
              ) : null}
              {preview?.body ? <AppText selectable>{preview.body}</AppText> : null}
            </View>
            {preview?.state === 'HIDDEN' ? (
              <Banner
                tone="warning"
                message={
                  preview.autoHidden
                    ? t('reports.moderation.autoHidden')
                    : t('reports.moderation.hiddenReason', { reason: preview.hiddenReason ?? '' })
                }
              />
            ) : null}
            <View style={{ gap: spacing.xs }}>
              <AppText variant="small" muted>
                {t('reports.moderation.reasons')}
              </AppText>
              <View style={[styles.wrap, { gap: spacing.xs }]}>
                {group.reasons.map((r) => (
                  <Badge
                    key={r.reason}
                    tone="danger"
                    label={`${t(`reports.reasons.${r.reason}`)} · ${r.count}`}
                  />
                ))}
              </View>
            </View>
            <ListGroup>
              {preview?.route ? (
                <ListRow
                  icon={ExternalLink}
                  title={t('reports.moderation.open')}
                  onPress={() => go(preview.route as Href)}
                />
              ) : null}
              {preview?.authorId ? (
                <ListRow
                  icon={UserRound}
                  title={preview.authorName ?? '—'}
                  onPress={() =>
                    go({ pathname: '/users/[id]', params: { id: preview.authorId as string } })
                  }
                />
              ) : null}
              {preview?.state === 'VISIBLE' ? (
                <ListRow
                  icon={EyeOff}
                  tone="danger"
                  title={t('reports.hide.title')}
                  onPress={() => setHiding(group)}
                />
              ) : null}
              {preview?.state === 'HIDDEN' ? (
                <ListRow
                  icon={Eye}
                  tone="success"
                  title={t('reports.moderation.restore')}
                  onPress={() => act('restore')}
                />
              ) : null}
              {group.status === 'OPEN' ? (
                <ListRow
                  icon={CircleX}
                  title={t('reports.moderation.dismiss')}
                  subtitle={t('reports.moderation.dismissHint')}
                  onPress={() => act('dismiss')}
                />
              ) : null}
            </ListGroup>
          </ScrollView>
        ) : null}
      </Sheet>
      <HideSheet
        visible={hiding !== null}
        onClose={() => setHiding(null)}
        onHidden={() => {
          setHiding(null);
          onClose();
          void queryClient.invalidateQueries({ queryKey: adminKeys.all });
        }}
        targetType={hiding?.targetType ?? 'COMMENT'}
        targetId={hiding?.targetId ?? null}
      />
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { maxHeight: 520 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
