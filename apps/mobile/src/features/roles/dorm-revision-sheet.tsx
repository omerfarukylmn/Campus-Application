import { formatDateTr, formatPriceKurus } from '@kampus/shared';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Sheet } from '@/components/ui';
import { useTheme } from '@/theme';
import type { DormRevision, DormSnapshot } from './api';
import { ReviewButtons } from './review-panel';

type Field = keyof DormSnapshot;
const FIELDS: Field[] = [
  'description',
  'phone',
  'email',
  'website',
  'amenities',
  'priceNote',
  'hasVacancy',
  'photos',
  'rooms',
];

/** Alanın ekranda okunacak hali (eski ve yeni değer aynı biçimde) */
function show(t: TFunction, field: Field, snapshot: DormSnapshot): string {
  const empty = t('roles.approvals.dorm.empty');
  switch (field) {
    case 'amenities':
      return snapshot.amenities.map((a) => t(`dorms.amenities.${a}`)).join(', ') || empty;
    case 'hasVacancy':
      return snapshot.hasVacancy === null
        ? t('roles.approvals.dorm.unknown')
        : t(snapshot.hasVacancy ? 'roles.approvals.dorm.yes' : 'roles.approvals.dorm.no');
    case 'photos':
      return t('roles.approvals.dorm.photos', { count: snapshot.photos.length });
    case 'rooms':
      return (
        snapshot.rooms
          .map((room) =>
            t('roles.approvals.dorm.room', {
              name: room.name,
              price:
                room.priceKurus === null
                  ? t('roles.approvals.dorm.callForPrice')
                  : formatPriceKurus(room.priceKurus),
            }),
          )
          .join('\n') || empty
      );
    default:
      return snapshot[field]?.trim() || empty;
  }
}

/** Odalar karşılaştırılırken kimlik dikkate alınmaz (talepte boş gelir) */
const comparable = (field: Field, snapshot: DormSnapshot) =>
  JSON.stringify(
    field === 'rooms' ? snapshot.rooms.map(({ id: _id, ...room }) => room) : snapshot[field],
  );

/**
 * Yurt güncellemesini inceleme alt sayfası — Sahibi: Üye 2
 * Yalnızca değişen alanlar "Şu an → Önerilen" olarak listelenir; altta Onayla / Reddet.
 */
export function DormRevisionSheet({
  revision,
  onClose,
}: {
  revision: DormRevision | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const changed = revision
    ? FIELDS.filter(
        (field) => comparable(field, revision.changes) !== comparable(field, revision.current),
      )
    : [];

  return (
    <Sheet
      visible={revision !== null}
      onClose={onClose}
      title={revision?.dormName ?? t('roles.approvals.dorm.title')}
      footer={revision ? <ReviewButtons kind="dorms" id={revision.id} onDone={onClose} /> : null}
    >
      {revision ? (
        <ScrollView style={styles.scroll} contentContainerStyle={{ gap: spacing.md }}>
          <AppText variant="caption" muted>
            {t('roles.approvals.dorm.by', {
              name: revision.author?.fullName ?? '—',
              date: formatDateTr(revision.createdAt),
            })}
          </AppText>
          <AppText variant="label">{t('roles.approvals.dorm.changed')}</AppText>
          {changed.length === 0 ? (
            <AppText muted>{t('roles.approvals.dorm.noChange')}</AppText>
          ) : (
            changed.map((field) => (
              <View
                key={field}
                style={{
                  gap: spacing.xs,
                  padding: spacing.md,
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceMuted,
                }}
              >
                <AppText variant="label">{t(`roles.approvals.dorm.fields.${field}`)}</AppText>
                <AppText variant="caption" muted>
                  {`${t('roles.approvals.dorm.before')}: ${show(t, field, revision.current)}`}
                </AppText>
                <AppText variant="caption">
                  {`${t('roles.approvals.dorm.after')}: ${show(t, field, revision.changes)}`}
                </AppText>
              </View>
            ))
          )}
        </ScrollView>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { maxHeight: 420 },
});
