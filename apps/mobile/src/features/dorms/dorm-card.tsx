import { formatDateTr } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { BedDouble, RefreshCw, Star } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, LikeButton, Photo, Skeleton, toneColors } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { useTheme } from '@/theme';
import { type DormSummary, useToggleDormSave } from './api';
import { DormBadges } from './dorm-badges';
import { campusDistance, priceRangeLabel } from './format';

const COVER = 140;

/**
 * Yurt kartı — Tasarım: design/make/src/kampus/Dorms.tsx → DormCard
 * Kapak (fotoğraf yoksa simge), tür ve cinsiyet, kaydet, ad, uzaklık, puan, aylık fiyat ve tarih.
 */
export function DormCard({ dorm, onPress }: { dorm: DormSummary; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const price = priceRangeLabel(dorm.price);
  const tone = toneColors(colors, dorm.type === 'KYK' ? 'primary' : 'neutral');
  const label = [
    dorm.name,
    t(`dorms.types.${dorm.type}`),
    t(`dorms.genders.${dorm.gender}`),
    price ?? t('dorms.callForPrice'),
  ].join(', ');

  return (
    <Card onPress={onPress} padded={false} accessibilityLabel={label} style={styles.clip}>
      {dorm.coverUrl ? (
        <View style={[styles.cover, { backgroundColor: colors.surfaceMuted }]}>
          <Photo uri={dorm.coverUrl} alt={dorm.name} radius={0} style={StyleSheet.absoluteFill} />
          <View style={[styles.overlay, { padding: spacing.md }]}>
            <DormBadges type={dorm.type} gender={dorm.gender} />
            <SaveButton dorm={dorm} tone="surface" />
          </View>
        </View>
      ) : null}
      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        {dorm.coverUrl ? null : (
          <View style={[styles.row, { gap: spacing.md }]}>
            <View style={[styles.icon, { backgroundColor: tone.bg, borderRadius: radius.md }]}>
              <BedDouble size={22} color={tone.fg} />
            </View>
            <View style={styles.flex}>
              <DormBadges type={dorm.type} gender={dorm.gender} />
            </View>
            <SaveButton dorm={dorm} tone="muted" />
          </View>
        )}
        <View style={[styles.row, { gap: spacing.md, alignItems: 'flex-start' }]}>
          <View style={styles.flex}>
            <AppText variant="heading" numberOfLines={2}>
              {dorm.name}
            </AppText>
            <AppText variant="caption" muted numberOfLines={1}>
              {t('dorms.fromCampus', { distance: campusDistance(dorm.distanceMeters) })}
            </AppText>
          </View>
          {dorm.rating !== null ? (
            <View style={[styles.row, { gap: 4 }]}>
              <Star size={16} color={colors.warning} fill={colors.warning} />
              <AppText variant="label">
                {dorm.rating.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}
              </AppText>
              <AppText variant="caption" muted>
                {t('dorms.ratingCount', { count: dorm.ratingCount })}
              </AppText>
            </View>
          ) : null}
        </View>
        <View
          style={[
            styles.row,
            styles.footer,
            { borderTopColor: colors.border, paddingTop: spacing.md, gap: spacing.md },
          ]}
        >
          <View style={styles.flex}>
            <AppText variant="caption" muted>
              {t('dorms.monthly')}
            </AppText>
            <AppText
              variant="label"
              numberOfLines={1}
              style={price ? undefined : { color: colors.textMuted }}
            >
              {price ?? t('dorms.callForPrice')}
            </AppText>
          </View>
          {dorm.priceUnofficial ? (
            <AppText variant="small" style={{ color: colors.warning }}>
              {t('dorms.unofficial')}
            </AppText>
          ) : dorm.pricesUpdatedAt ? (
            <View style={[styles.row, { gap: 4 }]}>
              <RefreshCw size={12} color={colors.textMuted} />
              <AppText variant="caption" muted>
                {formatDateTr(dorm.pricesUpdatedAt)}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

/** Kalp: misafiri girişe gönderir; dokununca hemen dolar, istek başarısızsa geri döner */
export function SaveButton({ dorm, tone }: { dorm: DormSummary; tone: 'muted' | 'surface' }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const toggle = useToggleDormSave(dorm.id);
  // Dokununca hemen dolar; sunucudan yeni değer gelince (dorm.saved değişince) o geçerli olur
  const [pending, setPending] = useState<{ value: boolean; base: boolean } | null>(null);
  const saved = pending && pending.base === dorm.saved ? pending.value : dorm.saved;
  return (
    <LikeButton
      liked={saved}
      tone={tone}
      label={saved ? t('dorms.unsave') : t('dorms.save')}
      onToggle={(next) => {
        if (!isSignedIn) {
          router.push('/login');
          return;
        }
        setPending({ value: next, base: dorm.saved });
        toggle.mutate(next, { onError: () => setPending(null) });
      }}
    />
  );
}

export function DormCardSkeleton() {
  const { spacing, radius } = useTheme();
  return (
    <Card padded={false} style={{ padding: spacing.lg, gap: spacing.md }}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <Skeleton width={44} height={44} radius={radius.md} />
        <Skeleton width="45%" height={24} radius={radius.sm} />
      </View>
      <Skeleton width="75%" height={22} />
      <Skeleton width="35%" height={14} />
      <Skeleton width="55%" height={18} />
    </Card>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  cover: { height: COVER },
  overlay: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
});
