import { formatDateTr, formatPriceKurus } from '@kampus/shared';
import { AlertTriangle, BadgeCheck, BedDouble, Phone } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Badge, Button, Card, toneColors } from '@/components/ui';
import { useTheme } from '@/theme';
import type { DormRoom, KykTariff } from './api';
import { isDormAmenity } from '@kampus/shared';
import { DORM_AMENITY_ICON } from './amenity';

const COLUMNS = 4;

/** İmkânlar: 4 sütunlu simge ızgarası (tasarım: DormDetail) */
export function AmenityGrid({ amenities }: { amenities: string[] }) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const [width, setWidth] = useState(0);
  const known = amenities.filter(isDormAmenity);
  const cell = width > 0 ? (width - spacing.sm * (COLUMNS - 1)) / COLUMNS : 0;
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.grid, { gap: spacing.sm }]}
    >
      {known.map((amenity) => {
        const Icon = DORM_AMENITY_ICON[amenity];
        return (
          <View
            key={amenity}
            accessible
            accessibilityLabel={t(`dorms.amenities.${amenity}`)}
            style={[
              styles.amenity,
              {
                width: cell || '23%',
                backgroundColor: colors.surfaceMuted,
                borderRadius: radius.lg,
                gap: spacing.xs,
                paddingHorizontal: spacing.xs,
              },
            ]}
          >
            <Icon size={20} color={colors.primary} />
            <AppText
              variant="caption"
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={styles.center}
            >
              {t(`dorms.amenities.${amenity}`)}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

/** Özel yurdun oda tipleri: ad, açıklama, aylık fiyat, müsait/dolu */
export function RoomList({ rooms }: { rooms: DormRoom[] }) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  return (
    <Card padded={false}>
      {rooms.map((room, i) => {
        const sub = [
          room.capacity ? t('dorms.detail.roomCapacity', { count: room.capacity }) : null,
          room.description || null,
        ]
          .filter(Boolean)
          .join(' · ');
        return (
          <View
            key={room.id}
            style={[
              styles.room,
              { paddingHorizontal: spacing.lg, gap: spacing.md },
              i < rooms.length - 1
                ? { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }
                : null,
            ]}
          >
            <BedDouble size={20} color={colors.textMuted} />
            <View style={styles.flex}>
              <AppText variant="label">{room.name}</AppText>
              {sub ? (
                <AppText variant="caption" muted>
                  {sub}
                </AppText>
              ) : null}
            </View>
            <View style={styles.end}>
              <AppText variant="label">
                {room.priceKurus !== null
                  ? formatPriceKurus(room.priceKurus)
                  : t('dorms.callForPrice')}
              </AppText>
              {room.isAvailable !== null ? (
                <AppText
                  variant="caption"
                  style={{ color: room.isAvailable ? colors.success : colors.danger }}
                >
                  {room.isAvailable ? t('dorms.detail.available') : t('dorms.detail.full')}
                </AppText>
              ) : null}
            </View>
          </View>
        );
      })}
    </Card>
  );
}

/** Fiyatı olmayan yurt: "Fiyat için arayın" + Ara */
export function NoPricesCard({ phone, onCall }: { phone: string | null; onCall: () => void }) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  return (
    <Card style={{ gap: spacing.sm }}>
      <AppText variant="label">{t('dorms.detail.noPricesTitle')}</AppText>
      <AppText variant="caption" muted>
        {t('dorms.detail.noPricesText')}
      </AppText>
      {phone ? (
        <View style={{ marginTop: spacing.xs }}>
          <Button variant="tonal" icon={Phone} label={t('dorms.detail.call')} onPress={onCall} />
        </View>
      ) : null}
    </Card>
  );
}

/**
 * KYK tarifesi: Tip 1–6 aylık ücretleri. Resmî değilse uyarı rozeti ve not; yurdun tipi
 * biliniyorsa o satır vurgulanır.
 */
export function KykTariffCard({ tariff, ownTier }: { tariff: KykTariff; ownTier: number | null }) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const warn = toneColors(colors, 'warning');
  return (
    <Card padded={false}>
      <View style={{ padding: spacing.lg, gap: spacing.sm }}>
        <AppText variant="label">{t('dorms.tariff.title', { period: tariff.period })}</AppText>
        <View style={styles.row}>
          {tariff.isOfficial ? (
            <Badge label={t('dorms.tariff.official')} tone="success" icon={BadgeCheck} />
          ) : (
            <Badge label={t('dorms.tariff.unofficial')} tone="warning" icon={AlertTriangle} />
          )}
        </View>
        {!tariff.isOfficial && tariff.note ? (
          <View
            style={[{ backgroundColor: warn.bg, borderRadius: radius.md, padding: spacing.md }]}
          >
            <AppText variant="caption" style={{ color: warn.fg }}>
              {tariff.note}
            </AppText>
          </View>
        ) : null}
      </View>
      {tariff.tiers.map((tier) => {
        const own = ownTier === tier.tier;
        return (
          <View
            key={tier.tier}
            style={[
              styles.tier,
              {
                paddingHorizontal: spacing.lg,
                borderTopColor: colors.border,
                backgroundColor: own ? colors.primaryContainer : undefined,
              },
            ]}
          >
            <AppText variant="body" style={styles.flex}>
              {t('dorms.tariff.tier', { tier: tier.tier })}
              {own ? ` · ${t('dorms.tariff.ownTier')}` : ''}
            </AppText>
            <AppText variant="label">{formatPriceKurus(tier.priceKurus)}</AppText>
            <AppText variant="caption" muted>
              {` ${t('dorms.tariff.monthly')}`}
            </AppText>
          </View>
        );
      })}
      <View
        style={{
          padding: spacing.lg,
          gap: spacing.xs,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
        }}
      >
        <AppText variant="caption" muted>
          {t('dorms.tariff.tiersHelp')}
        </AppText>
        <AppText variant="caption" muted>
          {t('dorms.tariff.source', { source: tariff.source })}
        </AppText>
        <AppText variant="caption" muted>
          {t('dorms.tariff.updated', { date: formatDateTr(tariff.updatedAt) })}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  center: { textAlign: 'center' },
  end: { alignItems: 'flex-end' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  amenity: {
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  room: { minHeight: 64, flexDirection: 'row', alignItems: 'center' },
  tier: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
