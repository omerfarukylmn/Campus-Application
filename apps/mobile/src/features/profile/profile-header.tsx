import { Role } from '@kampus/shared';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Camera, ChevronLeft, Pencil, Settings } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Appear, Avatar, Badge, Button, Chip, IconButton, Photo } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Duties } from './api';
import type { ProfilePhotoKind } from './profile-photo';

/** Başlıkta gösterilenler: kendi profilin (ProfileDto) ya da başkasının (PublicProfileDto) */
export interface ProfileHeaderData {
  fullName: string;
  departmentName?: string | null;
  classYear?: string | null;
  interests: string[];
  avatarUrl?: string | null;
  coverUrl?: string | null;
  roles: Role[];
  duties: Duties;
}

const COVER_HEIGHT = 150;
/** Görev rozetleri (rol değil): yönettiği kayıt varsa görünür */
const DUTY_KEYS = ['communities', 'businesses', 'dorms'] as const;
const AVATAR_SIZE = 84;
const CAMERA_DOT = 30;

/**
 * Profil başlığı: kapak (kaydırınca 0,4× hızla kayıp hafifçe büyür, aşağı çekince esner), avatar,
 * ad, bölüm · sınıf, özel roller, görevler ve ilgi alanları. Kendi profilinde "Düzenle", ayarlar ve
 * fotoğraf değiştirme (avatardaki ve kapaktaki kamera), başkasının profilinde geri butonu görünür.
 */
export function ProfileHeader({
  profile,
  scrollY,
  editable = true,
  onChangePhoto,
  photoBusy,
}: {
  profile: ProfileHeaderData;
  scrollY: SharedValue<number>;
  /** false: başkasının profili (düzenle ve ayarlar yerine geri butonu) */
  editable?: boolean;
  /** Verilirse avatara ve kapağa dokununca fotoğraf değiştirilir */
  onChangePhoto?: (kind: ProfilePhotoKind) => void;
  /** Yüklenmekte olan fotoğraf */
  photoBusy?: ProfilePhotoKind | null;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const canChange = editable && !!onChangePhoto;
  const coverHeight = COVER_HEIGHT + insets.top;

  const coverStyle = useAnimatedStyle(() => {
    const y = scrollY.get();
    return y < 0
      ? { transform: [{ translateY: y / 2 }, { scale: 1 + -y / coverHeight }] }
      : {
          transform: [
            { translateY: Math.min(y, COVER_HEIGHT) * 0.4 },
            { scale: 1 + interpolate(y, [0, COVER_HEIGHT], [0, 0.15], 'clamp') },
          ],
        };
  });

  const subtitle = [
    profile.departmentName,
    profile.classYear ? t(`profile.classYear.${profile.classYear}`) : undefined,
  ]
    .filter(Boolean)
    .join(' · ');
  const badges = [
    ...profile.roles
      .filter((role) => role !== Role.STUDENT)
      .map((role) => t(`profile.roles.${role}`)),
    ...DUTY_KEYS.filter((key) => profile.duties[key] > 0).map((key) => t(`profile.duties.${key}`)),
  ];

  return (
    <View>
      <View style={[styles.cover, { height: coverHeight, backgroundColor: colors.surfaceMuted }]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.origin, coverStyle]}>
          {profile.coverUrl ? (
            <Photo uri={profile.coverUrl} radius={0} style={StyleSheet.absoluteFill} />
          ) : (
            <LinearGradient
              colors={[colors.primaryContainer, colors.tertiaryContainer]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          )}
        </Animated.View>
        {canChange ? (
          <View style={[styles.coverActions, { bottom: spacing.sm, right: spacing.sm }]}>
            {photoBusy === 'cover' ? (
              <View style={[styles.busy, { backgroundColor: colors.surface }]}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : (
              <IconButton
                icon={Camera}
                tone="surface"
                label={t('profile.photo.changeCover')}
                onPress={() => onChangePhoto('cover')}
              />
            )}
          </View>
        ) : null}
        {editable ? (
          <View style={[styles.coverActions, { top: insets.top + spacing.sm, right: spacing.sm }]}>
            <IconButton
              icon={Settings}
              tone="surface"
              label={t('profile.settings')}
              onPress={() => router.push('/profile/settings')}
            />
          </View>
        ) : (
          <View style={[styles.coverActions, { top: insets.top + spacing.sm, left: spacing.sm }]}>
            <IconButton
              icon={ChevronLeft}
              tone="surface"
              label={t('common.back')}
              onPress={() => router.back()}
            />
          </View>
        )}
      </View>

      <View
        style={[styles.avatarRow, { paddingHorizontal: spacing.lg, marginTop: -AVATAR_SIZE / 2 }]}
      >
        <Pressable
          disabled={!canChange || photoBusy === 'avatar'}
          accessibilityRole={canChange ? 'button' : 'image'}
          accessibilityLabel={canChange ? t('profile.photo.changeAvatar') : profile.fullName}
          onPress={() => onChangePhoto?.('avatar')}
          style={[styles.avatarRing, { backgroundColor: colors.background }]}
        >
          <Avatar name={profile.fullName} uri={profile.avatarUrl} size={AVATAR_SIZE} />
          {photoBusy === 'avatar' ? (
            <View style={[styles.avatarBusy, { backgroundColor: colors.scrim }]}>
              <ActivityIndicator color={colors.onImage} />
            </View>
          ) : null}
          {canChange ? (
            <View
              style={[
                styles.cameraDot,
                { backgroundColor: colors.primary, borderColor: colors.background },
              ]}
            >
              <Camera size={15} color={colors.onPrimary} />
            </View>
          ) : null}
        </Pressable>
        {editable ? (
          <Button
            variant="tonal"
            icon={Pencil}
            label={t('profile.edit')}
            onPress={() => router.push('/profile/edit')}
          />
        ) : null}
      </View>

      <Appear index={0} style={{ paddingHorizontal: spacing.lg, marginTop: spacing.md, gap: 2 }}>
        <AppText variant="title" accessibilityRole="header">
          {profile.fullName}
        </AppText>
        <AppText muted>{subtitle || t('profile.noDepartment')}</AppText>
        {badges.length > 0 ? (
          <View style={[styles.badges, { gap: spacing.xs, marginTop: spacing.sm }]}>
            {badges.map((label) => (
              <Badge key={label} tone="tertiary" label={label} />
            ))}
          </View>
        ) : null}
      </Appear>

      {profile.interests.length > 0 ? (
        <Appear index={1}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: spacing.lg,
              gap: spacing.sm,
              marginTop: spacing.lg,
            }}
          >
            {profile.interests.map((interest) => (
              <Chip key={interest} label={t(`profile.interests.${interest}`)} />
            ))}
          </ScrollView>
        </Appear>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { overflow: 'hidden' },
  origin: { transformOrigin: 'bottom' },
  coverActions: { position: 'absolute', flexDirection: 'row' },
  avatarRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  avatarRing: { borderRadius: 999, padding: 3 },
  avatarBusy: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.8,
  },
  cameraDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: CAMERA_DOT,
    height: CAMERA_DOT,
    borderRadius: CAMERA_DOT / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  busy: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap' },
});
