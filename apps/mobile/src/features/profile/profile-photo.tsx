import { Camera, ImagePlus, Trash2 } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';
import { ListGroup, ListRow, Sheet, useSnackbar } from '@/components/ui';
import { queryClient } from '@/core/api/query-client';
import { uploadPhoto } from '@/features/media/api';
import {
  afterSheetClose,
  type PhotoSource,
  pickPhotos,
  uploadErrorMessage,
} from '@/features/media/pick';
import { useMyProfile, useUpdateProfile } from './api';

export type ProfilePhotoKind = 'avatar' | 'cover';

const PURPOSE = { avatar: 'AVATAR', cover: 'COVER' } as const;

/**
 * Kırpma oranı: profil 1:1, kapak 3:1. iPhone'un kırpma ekranı yalnız kare kırptığı için kapak
 * orada kırpılmadan alınır (ekranda zaten ortadan kesilerek gösterilir).
 */
const cropFor = (kind: ProfilePhotoKind): [number, number] | undefined =>
  kind === 'avatar' ? [1, 1] : Platform.OS === 'ios' ? undefined : [3, 1];

/**
 * Profil ve kapak fotoğrafı — Sahibi: Üye 2
 * open('avatar' | 'cover') → "Fotoğraf çek / Galeriden seç / Fotoğrafı kaldır". Seçilen fotoğraf
 * yüklenir (media, purpose AVATAR/COVER) ve hemen profile kaydedilir. busy: yüklenen fotoğrafın türü.
 * element ekranda bir kez çizilir.
 */
export function useProfilePhoto(): {
  open: (kind: ProfilePhotoKind) => void;
  busy: ProfilePhotoKind | null;
  element: ReactNode;
} {
  const { t } = useTranslation();
  const snackbar = useSnackbar();
  const profile = useMyProfile();
  const update = useUpdateProfile();
  const [sheet, setSheet] = useState<ProfilePhotoKind | null>(null);
  const [lastKind, setLastKind] = useState<ProfilePhotoKind>('avatar');
  const [busy, setBusy] = useState<ProfilePhotoKind | null>(null);
  const current = lastKind === 'avatar' ? profile.data?.avatarUrl : profile.data?.coverUrl;

  const open = (kind: ProfilePhotoKind) => {
    setLastKind(kind);
    setSheet(kind);
  };

  const save = async (kind: ProfilePhotoKind, url: string | null) => {
    await update.mutateAsync(kind === 'avatar' ? { avatarUrl: url } : { coverUrl: url });
    // Yorumlarda, ilanlarda ve profil sayfasında yeni fotoğraf görünsün
    for (const key of ['comments', 'users', 'listings', 'events']) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };

  const choose = async (source: PhotoSource) => {
    const kind = lastKind;
    setSheet(null);
    await afterSheetClose();
    const assets = await pickPhotos(source, { crop: cropFor(kind) });
    if (assets === 'denied') {
      snackbar.show(t('media.uploader.cameraDenied'));
      return;
    }
    const asset = assets[0];
    if (!asset) return;
    setBusy(kind);
    try {
      const url = await uploadPhoto(asset, PURPOSE[kind]);
      await save(kind, url);
      snackbar.show(
        t(kind === 'avatar' ? 'profile.photo.avatarSaved' : 'profile.photo.coverSaved'),
      );
    } catch (error) {
      snackbar.show(uploadErrorMessage(t, error));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    const kind = lastKind;
    setSheet(null);
    setBusy(kind);
    try {
      await save(kind, null);
      snackbar.show(t('profile.photo.removed'));
    } catch (error) {
      snackbar.show(uploadErrorMessage(t, error));
    } finally {
      setBusy(null);
    }
  };

  const element = (
    <Sheet
      visible={sheet !== null}
      onClose={() => setSheet(null)}
      title={t(lastKind === 'avatar' ? 'profile.photo.avatarTitle' : 'profile.photo.coverTitle')}
    >
      <ListGroup>
        {Platform.OS === 'web' ? null : (
          <ListRow
            icon={Camera}
            title={t('profile.photo.take')}
            onPress={() => void choose('camera')}
          />
        )}
        <ListRow
          icon={ImagePlus}
          title={t('profile.photo.library')}
          onPress={() => void choose('library')}
        />
        {current ? (
          <ListRow
            icon={Trash2}
            tone="danger"
            title={t('profile.photo.remove')}
            onPress={() => void remove()}
          />
        ) : null}
      </ListGroup>
    </Sheet>
  );

  return { open, busy, element };
}
