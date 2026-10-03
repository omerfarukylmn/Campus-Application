import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Bell, Bus, ChevronRight, FileText, Megaphone, Search } from 'lucide-react-native';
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
  ListGroup,
  ListRow,
  SearchBar,
  type Tone,
} from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { announcements, deals, unreadNotifications, upcomingEvents } from '@/features/home/mocks';
import { WelcomeCard } from '@/features/home/welcome-card';
import { LinkGrid } from '@/features/links/link-grid';
import { linksKeys } from '@/features/links/use-links';
import { useTheme } from '@/theme';

const ANNOUNCEMENT_STYLE = {
  academic: { icon: Megaphone, tone: 'primary' as Tone },
  deadline: { icon: FileText, tone: 'warning' as Tone },
  transport: { icon: Bus, tone: 'success' as Tone },
};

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
 * Diğer modüllerin kartları (menü, etkinlik, kampanya) şimdilik features/home/mocks.ts'ten gelir.
 */
export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuth();
  const { spacing, colors } = useTheme();
  const queryClient = useQueryClient();

  return (
    <LargeTitleScreen
      title={t('common.appName')}
      onRefresh={() => void queryClient.invalidateQueries({ queryKey: linksKeys.all })}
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
            count={unreadNotifications}
            onPress={() => router.push('/notifications')}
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
          onSeeAll={() => router.push('/notifications')}
        >
          <ListGroup>
            {announcements.map((a) => (
              <ListRow
                key={a.id}
                icon={ANNOUNCEMENT_STYLE[a.kind].icon}
                tone={ANNOUNCEMENT_STYLE[a.kind].tone}
                title={a.title}
                subtitle={a.meta}
                onPress={() => router.push('/notifications')}
              />
            ))}
          </ListGroup>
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
