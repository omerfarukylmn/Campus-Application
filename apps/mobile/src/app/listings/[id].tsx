import { formatDateTimeTr, formatTrMobile } from '@kampus/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ChevronLeft,
  Clock,
  Eye,
  Flag,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  PackageSearch,
  Pencil,
  Phone,
  Share2,
  ShieldCheck,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  LikeButton,
  ListGroup,
  ListRow,
  Photo,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { ApiClientError } from '@/core/api/errors';
import { useAuth } from '@/core/auth/use-auth';
import {
  type ListingDetail,
  useListing,
  useListingInterest,
  useToggleListingSave,
} from '@/features/listings/api';
import { contactUrl } from '@/features/listings/contact';
import { listingPrice } from '@/features/listings/format';
import { LISTING_KIND_ICON } from '@/features/listings/kind';
import { ReportSheet } from '@/features/reports/report-sheet';
import { useTheme } from '@/theme';

const HERO = 340;
const CONTACT_ICON = { PHONE: Phone, WHATSAPP: MessageCircle, EMAIL: Mail } as const;

/**
 * İlan ayrıntısı — Sahibi: Üye 7 · Tasarım: design/make/src/kampus/Ads.tsx → AdDetail
 * Fotoğraflar, fiyat, açıklama, konum, ilan sahibi, iletişim (giriş yapanlara) ve şikayet.
 * Kapanan / kaldırılan ilanı yalnızca sahibi görür; başkasına "artık yayında değil".
 */
export default function ListingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const query = useListing(id);
  const gone = query.error instanceof ApiClientError && query.error.status === 404;

  if (query.isSuccess) return <Detail listing={query.data} />;
  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('listings.detailTitle')} />
      {query.isPending ? (
        <DetailSkeleton />
      ) : gone ? (
        <EmptyState
          icon={PackageSearch}
          title={t('listings.detail.notFoundTitle')}
          description={t('listings.detail.notFoundText')}
          actionLabel={t('listings.detail.browse')}
          onAction={() => router.replace('/listings')}
        />
      ) : (
        <ErrorState message={query.error?.message} onRetry={() => void query.refetch()} />
      )}
    </View>
  );
}

function Detail({ listing }: { listing: ListingDetail }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const { isSignedIn } = useAuth();
  const toggleSave = useToggleListingSave(listing.id);
  const interest = useListingInterest(listing.id);
  const [reporting, setReporting] = useState(false);
  const price = listingPrice(listing, t, true);
  const KindIcon = LISTING_KIND_ICON[listing.kind];
  const ownerMeta = [
    listing.owner.department,
    listing.owner.classYear ? t(`profile.classYear.${listing.owner.classYear}`) : null,
    t('listings.detail.ownerMeta', { count: listing.owner.activeListingCount }),
  ]
    .filter(Boolean)
    .join(' · ');
  const badges = [
    { label: t(`listings.kinds.${listing.kind}`), tone: 'neutral' as const },
    listing.condition
      ? { label: t(`listings.conditions.${listing.condition}`), tone: 'success' as const }
      : null,
    listing.lostType
      ? {
          label: t(`listings.lostTypes.${listing.lostType}`),
          tone: listing.lostType === 'LOST' ? ('danger' as const) : ('success' as const),
        }
      : null,
    listing.roommateGender
      ? { label: t(`listings.roommateGenders.${listing.roommateGender}`), tone: 'neutral' as const }
      : null,
  ].filter((b) => b !== null);

  const contact = listing.contact;
  const ContactIcon = contact ? CONTACT_ICON[contact.method] : Lock;
  const contactValue = contact
    ? contact.method === 'EMAIL'
      ? contact.email
      : contact.phone
        ? formatTrMobile(contact.phone)
        : null
    : null;

  const onContact = () => {
    if (!isSignedIn || !contact) {
      router.push('/login');
      return;
    }
    const url = contactUrl(listing, t('listings.detail.whatsappText', { title: listing.title }));
    if (!url) return;
    interest.mutate();
    void Linking.openURL(url);
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
        <View style={[styles.hero, { backgroundColor: colors.surfaceHigh }]}>
          {listing.photos.length > 0 ? (
            <Gallery title={listing.title} photos={listing.photos} />
          ) : (
            <View style={styles.placeholder}>
              <KindIcon size={56} color={colors.textMuted} />
            </View>
          )}
          <View
            pointerEvents="box-none"
            style={[styles.heroBar, { paddingTop: insets.top + spacing.sm, padding: spacing.md }]}
          >
            <IconButton
              icon={ChevronLeft}
              tone="surface"
              label={t('common.back')}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/listings'))}
            />
            <View style={[styles.row, { gap: spacing.sm }]}>
              <IconButton
                icon={Share2}
                tone="surface"
                label={t('listings.detail.share')}
                onPress={() =>
                  void Share.share({
                    message: t('listings.detail.shareText', { title: listing.title }),
                  })
                }
              />
              {listing.isMine ? null : (
                <LikeButton
                  tone="surface"
                  liked={listing.saved}
                  label={listing.saved ? t('listings.unsave') : t('listings.save')}
                  onToggle={(next) =>
                    isSignedIn ? toggleSave.mutate(next) : router.push('/login')
                  }
                />
              )}
            </View>
          </View>
        </View>

        <View style={{ padding: spacing.lg, gap: spacing.xl }}>
          {listing.isMine && listing.status !== 'ACTIVE' ? (
            <Banner
              tone={listing.status === 'REMOVED' ? 'danger' : 'warning'}
              message={t(`listings.detail.statusBanner.${listing.status}`, {
                reason: listing.hiddenReason ?? '',
              })}
            />
          ) : null}

          <Appear index={0} style={{ gap: spacing.xs }}>
            <View style={[styles.row, styles.wrap, { gap: spacing.xs }]}>
              {badges.map((badge) => (
                <Badge key={badge.label} label={badge.label} tone={badge.tone} />
              ))}
            </View>
            {price ? (
              <AppText variant="title" style={{ marginTop: spacing.sm }}>
                {price}
              </AppText>
            ) : null}
            <AppText variant="heading" accessibilityRole="header">
              {listing.title}
            </AppText>
            <View style={[styles.row, styles.wrap, { gap: spacing.md }]}>
              <View style={[styles.row, { gap: 4 }]}>
                <Clock size={12} color={colors.textMuted} />
                <AppText variant="caption" muted>
                  {formatDateTimeTr(listing.publishedAt)}
                </AppText>
              </View>
              <View style={[styles.row, { gap: 4 }]}>
                <Eye size={12} color={colors.textMuted} />
                <AppText variant="caption" muted>
                  {t('listings.detail.views', { count: listing.viewCount })}
                </AppText>
              </View>
            </View>
            {listing.isMine && listing.status !== 'REMOVED' ? (
              <View style={{ marginTop: spacing.md }}>
                <Button
                  variant="tonal"
                  icon={Pencil}
                  label={t('listings.detail.edit')}
                  onPress={() =>
                    router.push({ pathname: '/listings/edit/[id]', params: { id: listing.id } })
                  }
                />
              </View>
            ) : null}
          </Appear>

          {listing.description ? (
            <Appear index={1} style={{ gap: spacing.xs }}>
              <AppText variant="label">{t('listings.detail.description')}</AppText>
              <AppText muted selectable>
                {listing.description}
              </AppText>
            </Appear>
          ) : null}

          <Appear index={2} style={{ gap: spacing.sm }}>
            <AppText variant="label">{t('listings.detail.location')}</AppText>
            <ListGroup>
              <ListRow icon={MapPin} title={listing.location} />
            </ListGroup>
          </Appear>

          <Appear index={3} style={{ gap: spacing.sm }}>
            <AppText variant="label">{t('listings.detail.owner')}</AppText>
            <Card style={[styles.row, { gap: spacing.md }]}>
              <Avatar name={listing.owner.fullName} uri={listing.owner.avatarUrl} size={48} />
              <View style={styles.flex}>
                <View style={[styles.row, { gap: 4 }]}>
                  <AppText variant="label" numberOfLines={1}>
                    {listing.owner.fullName}
                  </AppText>
                  <ShieldCheck
                    size={16}
                    color={colors.primary}
                    accessibilityLabel={t('listings.detail.verified')}
                  />
                </View>
                <AppText variant="caption" muted numberOfLines={2}>
                  {ownerMeta}
                </AppText>
              </View>
            </Card>
            <View style={[styles.row, { gap: 4 }]}>
              <ContactIcon size={12} color={colors.textMuted} />
              <AppText variant="caption" muted>
                {contactValue
                  ? t('listings.detail.contactVia', { value: contactValue })
                  : t('listings.detail.loginToContact')}
              </AppText>
            </View>
          </Appear>

          {listing.isMine ? null : (
            <View style={styles.start}>
              <Button
                variant="text"
                icon={Flag}
                label={t('listings.detail.report')}
                onPress={() => (isSignedIn ? setReporting(true) : router.push('/login'))}
              />
            </View>
          )}
        </View>
      </ScrollView>

      {listing.isMine || listing.status !== 'ACTIVE' ? null : (
        <View
          style={[
            styles.bar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: insets.bottom + spacing.md,
            },
          ]}
        >
          <Button
            fullWidth
            icon={ContactIcon}
            label={
              contact
                ? t(`listings.detail.contact.${contact.method}`)
                : t('listings.detail.loginToContact')
            }
            onPress={onContact}
          />
        </View>
      )}

      <ReportSheet
        visible={reporting}
        onClose={() => setReporting(false)}
        targetType="LISTING"
        targetId={listing.id}
      />
    </View>
  );
}

/** Fotoğraflar: yatay sayfalı kaydırma ve noktalar */
function Gallery({ title, photos }: { title: string; photos: string[] }) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const { colors, spacing } = useTheme();
  const [index, setIndex] = useState(0);
  return (
    <>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {photos.map((uri, i) => (
          <Photo
            key={uri}
            uri={uri}
            radius={0}
            alt={t('listings.detail.photo', { index: i + 1 }) + ` · ${title}`}
            style={{ width, height: HERO }}
          />
        ))}
      </ScrollView>
      {photos.length > 1 ? (
        <View
          pointerEvents="none"
          style={[
            styles.dots,
            {
              backgroundColor: colors.inverseSurface,
              gap: 6,
              bottom: spacing.md,
              paddingHorizontal: spacing.sm,
            },
          ]}
        >
          {photos.map((uri, i) => (
            <View
              key={uri}
              style={[
                styles.dot,
                {
                  width: i === index ? 16 : 6,
                  backgroundColor: i === index ? colors.inverseText : colors.outline,
                },
              ]}
            />
          ))}
        </View>
      ) : null}
    </>
  );
}

function DetailSkeleton() {
  const { t } = useTranslation();
  const { spacing, radius } = useTheme();
  return (
    <View accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
      <Skeleton height={HERO - 100} radius={0} />
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <Skeleton width="40%" height={28} />
        <Skeleton width="80%" height={24} />
        <Skeleton height={14} />
        <Skeleton height={14} />
        <Skeleton height={72} radius={radius.lg} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  start: { alignItems: 'flex-start' },
  hero: { height: HERO, overflow: 'hidden' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dots: {
    position: 'absolute',
    alignSelf: 'center',
    height: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: { height: 6, borderRadius: 3 },
  bar: { borderTopWidth: StyleSheet.hairlineWidth },
});
