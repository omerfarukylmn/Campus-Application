import type { MediaPurpose } from '@kampus/shared';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ImagePlus, RotateCcw, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  Badge,
  ListGroup,
  ListRow,
  Photo,
  PressableScale,
  Sheet,
  useSnackbar,
} from '@/components/ui';
import { useTheme } from '@/theme';
import { uploadPhoto } from './api';

const TILE = 88;

interface Item {
  key: string;
  /** Önizleme: yüklenene kadar telefondaki dosya, sonra sunucudaki adres */
  uri: string;
  url?: string;
  state: 'uploading' | 'done' | 'error';
  mimeType?: string | null;
}

let seq = 0;
const nextKey = () => `p${(seq += 1)}`;

/**
 * Fotoğraf ekleyici — Sahibi: Üye 7 · Tasarım: Ads.tsx → AdForm (Fotoğraflar)
 * Ekle → "Fotoğraf çek / Galeriden seç"; seçilenler hemen yüklenir (yüklenirken üstünde dönen
 * gösterge, hata olursa dokununca yeniden dener). İlk fotoğraf kapaktır; başka fotoğrafa dokununca
 * kapak olur. value yalnızca yüklemesi biten adreslerdir; busy yükleme sürerken true.
 */
export function PhotoUploader({
  value,
  onChange,
  onBusyChange,
  purpose,
  max,
  error,
  label,
  hint,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  onBusyChange?: (busy: boolean) => void;
  purpose: MediaPurpose;
  max: number;
  error?: string;
  /** Başlık; verilmezse "Fotoğraflar (1/5)" */
  label?: string;
  /** Alttaki açıklama; verilmezse "İlk fotoğraf kapak olarak görünür." */
  hint?: string;
}) {
  const { t } = useTranslation();
  const snackbar = useSnackbar();
  const { colors, spacing, radius } = useTheme();
  const [items, setItems] = useState<Item[]>(() =>
    value.map((url) => ({ key: nextKey(), uri: url, url, state: 'done' })),
  );
  const [picking, setPicking] = useState(false);
  const changed = useRef(false);
  const callbacks = useRef({ onChange, onBusyChange });
  useEffect(() => {
    callbacks.current = { onChange, onBusyChange };
  });
  const done = items.filter((i) => i.state === 'done' && i.url).map((i) => i.url as string);
  const doneKey = done.join('|');
  const busy = items.some((i) => i.state === 'uploading');

  // Bitmiş yüklemeleri ve yükleme durumunu forma bildir (yalnızca kullanıcı bir şey değiştirdiyse)
  useEffect(() => {
    callbacks.current.onBusyChange?.(busy);
  }, [busy]);
  useEffect(() => {
    if (changed.current) callbacks.current.onChange(doneKey ? doneKey.split('|') : []);
  }, [doneKey]);

  const update = (key: string, patch: Partial<Item>) => {
    changed.current = true;
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  };

  const start = (item: Item) => {
    uploadPhoto({ uri: item.uri, mimeType: item.mimeType }, purpose)
      .then((url) => update(item.key, { url, state: 'done' }))
      .catch(() => {
        update(item.key, { state: 'error' });
        snackbar.show(t('media.uploader.uploadFailed'));
      });
  };

  const add = (assets: ImagePicker.ImagePickerAsset[]) => {
    const room = max - items.length;
    const fresh: Item[] = assets.slice(0, room).map((a) => ({
      key: nextKey(),
      uri: a.uri,
      mimeType: a.mimeType,
      state: 'uploading',
    }));
    if (fresh.length === 0) return;
    changed.current = true;
    setItems((list) => [...list, ...fresh]);
    fresh.forEach(start);
  };

  const pick = async (source: 'camera' | 'library') => {
    setPicking(false);
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      quality: 0.7,
      exif: false,
    };
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        snackbar.show(t('media.uploader.cameraDenied'));
        return;
      }
      const result = await ImagePicker.launchCameraAsync(options);
      if (!result.canceled) add(result.assets);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      ...options,
      allowsMultipleSelection: true,
      selectionLimit: max - items.length,
      orderedSelection: true,
    });
    if (!result.canceled) add(result.assets);
  };

  const remove = (key: string) => {
    changed.current = true;
    setItems((list) => list.filter((i) => i.key !== key));
  };

  const makeCover = (key: string) => {
    changed.current = true;
    setItems((list) => {
      const item = list.find((i) => i.key === key);
      return item ? [item, ...list.filter((i) => i.key !== key)] : list;
    });
  };

  const full = items.length >= max;
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="label">
        {label ?? t('media.uploader.photos', { count: items.length, max })}
      </AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.sm }}
      >
        {full ? null : (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('media.uploader.pickTitle')}
            onPress={() => (Platform.OS === 'web' ? void pick('library') : setPicking(true))}
            style={[
              styles.tile,
              styles.add,
              {
                borderRadius: radius.lg,
                borderColor: error ? colors.danger : colors.outline,
                gap: spacing.xs,
              },
            ]}
          >
            <Camera size={24} color={error ? colors.danger : colors.primary} />
            <AppText variant="small" style={{ color: error ? colors.danger : colors.primary }}>
              {t('media.uploader.addPhoto')}
            </AppText>
          </PressableScale>
        )}
        {items.map((item, index) => (
          <View
            key={item.key}
            style={[styles.tile, { borderRadius: radius.lg, backgroundColor: colors.surfaceMuted }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                item.state === 'error'
                  ? t('common.retry')
                  : index === 0
                    ? t('media.uploader.cover')
                    : t('media.uploader.makeCover')
              }
              onPress={() => {
                if (item.state === 'error') {
                  update(item.key, { state: 'uploading' });
                  start(item);
                } else if (index > 0) {
                  makeCover(item.key);
                }
              }}
              style={StyleSheet.absoluteFill}
            >
              <Photo uri={item.uri} radius={radius.lg} style={StyleSheet.absoluteFill} />
            </Pressable>
            {item.state !== 'done' ? (
              <View pointerEvents="none" style={styles.overlay}>
                <View
                  style={[StyleSheet.absoluteFill, styles.scrim, { backgroundColor: colors.scrim }]}
                />
                {item.state === 'uploading' ? (
                  <ActivityIndicator color={colors.onImage} />
                ) : (
                  <RotateCcw size={22} color={colors.onImage} />
                )}
              </View>
            ) : null}
            {index === 0 && item.state === 'done' ? (
              <View
                pointerEvents="none"
                style={[styles.badge, { left: spacing.xs, bottom: spacing.xs }]}
              >
                <Badge label={t('media.uploader.cover')} tone="neutral" />
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('media.uploader.removePhoto')}
              hitSlop={4}
              onPress={() => remove(item.key)}
              style={styles.remove}
            >
              <View style={[styles.removeDot, { backgroundColor: colors.inverseSurface }]}>
                <X size={14} color={colors.inverseText} />
              </View>
            </Pressable>
          </View>
        ))}
      </ScrollView>
      <AppText variant="caption" style={{ color: error ? colors.danger : colors.textMuted }}>
        {error ??
          (full
            ? t('media.uploader.photosFull', { max })
            : (hint ?? t('media.uploader.photosHint')))}
      </AppText>

      <Sheet
        visible={picking}
        onClose={() => setPicking(false)}
        title={t('media.uploader.pickTitle')}
      >
        <ListGroup>
          <ListRow
            icon={Camera}
            title={t('media.uploader.takePhoto')}
            onPress={() => void pick('camera')}
          />
          <ListRow
            icon={ImagePlus}
            title={t('media.uploader.fromLibrary')}
            onPress={() => void pick('library')}
          />
        </ListGroup>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: TILE, height: TILE, overflow: 'hidden' },
  add: { borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: { opacity: 0.45 },
  badge: { position: 'absolute' },
  remove: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 44,
    height: 44,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    padding: 6,
  },
  removeDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
