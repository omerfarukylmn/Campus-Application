import { useRouter } from 'expo-router';
import { ChevronRight, Clock, MapPin, Navigation, Phone } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';
import { Avatar, Button, ListGroup, ListRow } from '@/components/ui';
import { useCommentSummary } from '@/features/comments/api';
import { useTheme } from '@/theme';
import type { Business } from './api';
import { directionsUrl } from './format';

/** "★ 4,5 · 2 değerlendirme"; puan yoksa null */
export function useBusinessRatingText(businessId: string): string | null {
  const { t } = useTranslation();
  const summary = useCommentSummary({ type: 'BUSINESS', id: businessId });
  const rating = summary.data;
  if (!rating || rating.ratingCount === 0 || rating.average === null) return null;
  const average = rating.average.toLocaleString('tr-TR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `★ ${average} · ${t('campaigns.rating', { count: rating.ratingCount })}`;
}

/**
 * İşletmenin adresi, saatleri, telefonu ve yol tarifi — Tasarım: DealDetail → İşletmenin yeri
 * Kampanya sayfasında üstte işletmenin adı ve puanı da görünür (dokununca işletme sayfası);
 * işletme sayfasında (withHeader=false) ad ve puan zaten başlıkta olduğundan gizlenir.
 * Harita görünümü places modülüyle (6. adım) eklenecek.
 */
export function BusinessInfo({
  business,
  withHeader = true,
}: {
  business: Business;
  withHeader?: boolean;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing, colors } = useTheme();
  const ratingText = useBusinessRatingText(business.id);
  return (
    <View style={{ gap: spacing.md }}>
      <ListGroup>
        {withHeader ? (
          <ListRow
            title={business.name}
            subtitle={ratingText ?? t(`campaigns.categories.${business.category}`)}
            trailing={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <Avatar name={business.name} uri={business.logoUrl} size={40} />
                <ChevronRight size={18} color={colors.textMuted} />
              </View>
            }
            onPress={() =>
              router.push({ pathname: '/businesses/[id]', params: { id: business.id } })
            }
          />
        ) : null}
        <ListRow icon={MapPin} title={business.address} subtitle={t('campaigns.address')} />
        {business.openingHours ? (
          <ListRow
            icon={Clock}
            title={business.openingHours}
            subtitle={t('campaigns.openingHours')}
          />
        ) : null}
        {business.phone ? (
          <ListRow
            icon={Phone}
            title={business.phone}
            subtitle={t('campaigns.phone')}
            onPress={() => void Linking.openURL(`tel:${business.phone?.replace(/\s/g, '')}`)}
          />
        ) : null}
      </ListGroup>
      <Button
        fullWidth
        icon={Navigation}
        label={t('campaigns.directions')}
        onPress={() => void Linking.openURL(directionsUrl(business))}
      />
    </View>
  );
}
