import { RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { ErrorState, Skeleton, useTabBarSpace } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { MyAnnouncementsSection } from '@/features/announcements/my-announcements-section';
import { ManagedBusinesses } from '@/features/campaigns/managed-businesses';
import { MyCommentsSection } from '@/features/comments/my-comments-section';
import { ManagedCommunities } from '@/features/communities/managed-communities';
import { ManagedDorms } from '@/features/dorms/managed-dorms';
import { MyListingsSection } from '@/features/listings/my-listings-section';
import { useMyProfile } from '@/features/profile/api';
import { GuestProfile } from '@/features/profile/guest-profile';
import { ProfileHeader } from '@/features/profile/profile-header';
import { useProfilePhoto } from '@/features/profile/profile-photo';
import { AdminSection } from '@/features/roles/admin-section';
import { useTheme } from '@/theme';

/**
 * Profil sekmesi — Sahibi: Üye 2
 * Giriş yapılmadıysa misafir ekranı. Moderatör ve yöneticiye "Yönetim", personele "Bölüm
 * duyurularım", topluluk yöneticisine "Yönettiğim topluluklar", işletme sahibine "İşletmelerim",
 * yurt yetkilisine "Yurtlarım" görünür; herkese "İlanlarım", yorum yazana "Yorumlarım".
 */
export default function ProfileScreen() {
  const { isSignedIn } = useAuth();
  return isSignedIn ? <SignedInProfile /> : <GuestProfile />;
}

function SignedInProfile() {
  const { colors, spacing } = useTheme();
  const bottom = useTabBarSpace();
  const profile = useMyProfile();
  const photos = useProfilePhoto();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.set(e.contentOffset.y);
  });

  if (profile.isPending) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background }]}>
        <Skeleton height={190} radius={0} />
        <View style={{ padding: spacing.lg, gap: spacing.md, marginTop: -42 }}>
          <Skeleton width={90} height={90} radius={45} />
          <Skeleton width="60%" height={24} />
          <Skeleton width="45%" height={16} />
        </View>
      </View>
    );
  }

  if (profile.isError) {
    return (
      <View style={[styles.flex, styles.center, { backgroundColor: colors.background }]}>
        <ErrorState message={profile.error.message} onRetry={() => profile.refetch()} />
      </View>
    );
  }

  return (
    <Animated.ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: bottom }}
      onScroll={onScroll}
      scrollEventThrottle={16}
      refreshControl={
        <RefreshControl
          refreshing={profile.isRefetching}
          onRefresh={() => profile.refetch()}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <ProfileHeader
        profile={{ ...profile.data, departmentName: profile.data.department?.name ?? null }}
        scrollY={scrollY}
        onChangePhoto={photos.open}
        photoBusy={photos.busy}
      />
      <View style={{ marginTop: spacing.lg, gap: spacing.xl }}>
        <AdminSection />
        <MyAnnouncementsSection />
        <ManagedCommunities />
        <ManagedBusinesses />
        <ManagedDorms />
        <MyListingsSection />
        <MyCommentsSection />
      </View>
      {photos.element}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { justifyContent: 'center' },
});
