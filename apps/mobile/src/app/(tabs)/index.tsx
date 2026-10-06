import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Bell, ChevronRight, Search } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AppText,
  Appear,
  Badge,
  Button,
  Card,
  IconButton,
  ImageCard,
  LargeTitleScreen,
  SearchBar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useAuth } from '@/core/auth/use-auth';
import { announcementsKeys } from '@/features/announcements/api';
import { LatestAnnouncements } from '@/features/announcements/latest-announcements';
import { deals, upcomingEvents } from '@/features/home/mocks';
import { WelcomeCard } from '@/features/home/welcome-card';
import { LinkGrid } from '@/features/links/link-grid';
import { linksKeys } from '@/features/links/use-links';
import { notificationsKeys, useUnreadCount } from '@/features/notifications/api';
import { useTheme } from '@/theme';

/** Bölüm: başlık + isteğe bağlı "Tümü" bağlantısı */
function Section({
  title,
  onSeeAll,
  children,
}: {
  title: string;
  onSeeAll?: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <View>
      <View style={styles.sectionHead}>
        <AppText variant="heading">{title}</AppText>
        {onSeeAll ? (
          <Button label={t('common.home.seeAll')} variant="text" onPress={onSeeAll} />
        ) : null}
      </View>
      {children}
    </View>
  );
}

/**
 * Anasayfa — Sahibi: Üye 1 · ÖRNEK EKRAN (Figma Make → React Native aktarımı)
 * Kaynak tasarım: design/make/src/kampus/Home.tsx. Ekran yalnızca @/components/ui bileşenleri ve tema tokenlarıyla kurulur.
 * Duyurular, linkler ve bildirim sayısı API'den; menü, etkinlik ve kampanya kartları o modüller
 * bitene kadar features/home/mocks.ts'ten gelir.
 */
export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, isSignedIn } = useAuth();
  const { spacing, colors } = useTheme();
  const queryClient = useQueryClient();
  const unread = useUnreadCount(isSignedIn);
  const refresh = usePullToRefresh(() =>
    Promise.all(
      [linksKeys.all, announcementsKeys.all, notificationsKeys.all].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    ),
  );

  return (
    <LargeTitleScreen
      title={t('common.appName')}
      refreshing={refresh.refreshing}
      onRefresh={refresh.onRefresh}
      right={
        <>
          <IconButton
            icon={Search}
            label={t('search.title')}
            onPress={() => router.push('/search')}
          />
          <IconButton
            icon={Bell}
            label={t('notifications.title')}
            count={unread.data}
            onPress={() => router.push(isSignedIn ? '/notifications' : '/login')}
          />
        </>
      }
    >
      <Appear index={0}>
        <WelcomeCard
          name={user?.fullName}
          onMenuPress={() => router.push('/menu')}
          onEventPress={() => router.push('/events')}
        />
      </Appear>

      <Appear index={1}>
        <SearchBar
          placeholder={t('common.home.searchPlaceholder')}
          onPress={() => router.push('/search')}
        />
      </Appear>

      <Appear index={2}>
        <Section title={t('common.home.upcomingEvents')} onSeeAll={() => router.push('/events')}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={272 + spacing.md}
            decelerationRate="fast"
            style={{ marginHorizontal: -spacing.lg }}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
          >
            {upcomingEvents.map((e) => (
              <ImageCard
                key={e.id}
                width={272}
                uri={e.image}
                badge={{ label: e.tag }}
                title={e.title}
                lines={[`${e.date} · ${e.place}`]}
                onPress={() => router.push('/events')}
              />
            ))}
          </ScrollView>
        </Section>
      </Appear>

      <Appear index={3}>
        <Section title={t('common.home.importantLinks')}>
          <LinkGrid />
        </Section>
      </Appear>

      <Appear index={4}>
        <Section title={t('common.home.campaigns')} onSeeAll={() => router.push('/campaigns')}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -spacing.lg }}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
          >
            {deals.map((d) => (
              <Card
                key={d.id}
                style={styles.deal}
                onPress={() => router.push('/campaigns')}
                accessibilityLabel={`${d.brand}, ${d.badge}`}
              >
                <View style={styles.dealHead}>
                  <AppText variant="label" numberOfLines={1} style={styles.flex}>
                    {d.brand}
                  </AppText>
                  <Badge label={d.badge} tone="tertiary" />
                </View>
                <AppText
                  muted
                  numberOfLines={2}
                  style={[styles.dealText, { marginTop: spacing.sm }]}
                >
                  {d.offer}
                </AppText>
                <View style={[styles.dealHead, { marginTop: spacing.md }]}>
                  <AppText variant="caption" muted numberOfLines={1} style={styles.flex}>
                    {d.where}
                  </AppText>
                  <ChevronRight size={16} color={colors.primary} />
                </View>
              </Card>
            ))}
          </ScrollView>
        </Section>
      </Appear>

      <Appear index={5}>
        <Section
          title={t('common.home.announcements')}
          onSeeAll={() => router.push('/announcements')}
        >
          <LatestAnnouncements />
        </Section>
      </Appear>

      {__DEV__ ? (
        <Button
          label="Bileşen vitrini (geliştirme)"
          variant="outline"
          onPress={() => router.push('/dev/components')}
        />
      ) : null}
    </LargeTitleScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  deal: { width: 264 },
  dealHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dealText: { minHeight: 44 },
});
