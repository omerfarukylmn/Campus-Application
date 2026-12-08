import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Bell, Search } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Appear, Button, IconButton, LargeTitleScreen, SearchBar } from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useAuth } from '@/core/auth/use-auth';
import { announcementsKeys } from '@/features/announcements/api';
import { LatestAnnouncements } from '@/features/announcements/latest-announcements';
import { campaignsKeys } from '@/features/campaigns/api';
import { HomeCampaignsStrip } from '@/features/campaigns/home-strip';
import { dormsKeys } from '@/features/dorms/api';
import { HomeDormsStrip } from '@/features/dorms/home-strip';
import { eventsKeys } from '@/features/events/api';
import { UpcomingEventsStrip } from '@/features/events/upcoming-strip';
import { useNextEvent } from '@/features/events/use-next-event';
import { WelcomeCard } from '@/features/home/welcome-card';
import { LinkGrid } from '@/features/links/link-grid';
import { linksKeys } from '@/features/links/use-links';
import { academicCalendarKeys } from '@/features/academic-calendar/api';
import { AcademicCalendarHomeCard } from '@/features/academic-calendar/home-card';
import { menuKeys } from '@/features/menu/api';
import { useTodayMenu } from '@/features/menu/use-today-menu';
import { notificationsKeys, useUnreadCount } from '@/features/notifications/api';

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
 * Bütün bloklar API'den: menü (menu), akademik takvim, etkinlikler, linkler, kampanyalar (campaigns),
 * yurtlar, duyurular ve bildirim sayısı.
 */
export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const unread = useUnreadCount(isSignedIn);
  const nextEvent = useNextEvent(isSignedIn);
  const todayMenu = useTodayMenu();
  const refresh = usePullToRefresh(() =>
    Promise.all(
      [
        linksKeys.all,
        announcementsKeys.all,
        eventsKeys.all,
        notificationsKeys.all,
        menuKeys.all,
        campaignsKeys.all,
        dormsKeys.all,
        academicCalendarKeys.all,
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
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
          nextEvent={nextEvent}
          todayMenu={todayMenu}
          onMenuPress={() => router.push('/menu')}
          onEventPress={() =>
            nextEvent
              ? router.push({ pathname: '/events/[id]', params: { id: nextEvent.id } })
              : router.push('/events')
          }
        />
      </Appear>

      <Appear index={1}>
        <SearchBar
          placeholder={t('common.home.searchPlaceholder')}
          onPress={() => router.push('/search')}
        />
      </Appear>

      <Appear index={2}>
        <AcademicCalendarHomeCard />
      </Appear>

      <Appear index={3}>
        <Section title={t('common.home.upcomingEvents')} onSeeAll={() => router.push('/events')}>
          <UpcomingEventsStrip />
        </Section>
      </Appear>

      <Appear index={4}>
        <Section title={t('common.home.importantLinks')}>
          <LinkGrid />
        </Section>
      </Appear>

      <Appear index={5}>
        <Section title={t('common.home.campaigns')} onSeeAll={() => router.push('/campaigns')}>
          <HomeCampaignsStrip />
        </Section>
      </Appear>

      <Appear index={6}>
        <Section title={t('common.home.dorms')} onSeeAll={() => router.push('/dorms')}>
          <HomeDormsStrip />
        </Section>
      </Appear>

      <Appear index={7}>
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
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
});
