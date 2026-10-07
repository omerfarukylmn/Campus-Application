import { useRouter } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton, Tabs, TopBar } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { DepartmentFeedList } from '@/features/announcements/department-feed';
import { UniversityFeedList } from '@/features/announcements/university-feed';
import { useTheme } from '@/theme';

type Tab = 'department' | 'university';

/**
 * Duyurular — Sahibi: Üye 1 · Tasarım: design/make/src/kampus/Inbox.tsx → Announcements
 * İki sekme: "Bölümüm" (öğrencinin bölüm sitesindeki duyurular, açılışta seçili) ve "Üniversite"
 * (www.firat.edu.tr + panelden yayımlanan uygulama duyuruları). Misafir "Üniversite" ile açılır.
 */
export default function AnnouncementsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { colors } = useTheme();
  const [tab, setTab] = useState<Tab>(isSignedIn ? 'department' : 'university');

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <TopBar
        title={t('announcements.title')}
        right={
          <IconButton
            icon={Search}
            label={t('announcements.search')}
            onPress={() => router.push('/search')}
          />
        }
      />
      <Tabs<Tab>
        items={[
          ['department', t('announcements.tabs.department')],
          ['university', t('announcements.tabs.university')],
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'department' ? <DepartmentFeedList /> : <UniversityFeedList />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
