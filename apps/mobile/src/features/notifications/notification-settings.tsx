import type { PermissionStatus } from 'expo-notifications';
import { BellOff, BellRing } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Linking, View } from 'react-native';
import { AppText, ListGroup, ListRow, Switch, useSnackbar } from '@/components/ui';
import { useTheme } from '@/theme';
import {
  type ConfigurableNotificationType,
  useNotificationSettings,
  useUpdateNotificationSettings,
} from './api';
import { getNotifications } from './native';
import { registerPushDevice } from './push';
import { CONFIGURABLE_TYPES, NOTIFICATION_STYLE } from './type-style';

const Notifications = getNotifications();

/**
 * Telefonun bildirim izni; Ayarlar uygulamasından dönünce yeniden okunur.
 * Push olmayan ortamda (Expo Go Android, web) durum null kalır ve izin satırı gösterilmez.
 */
function usePushPermission() {
  const [status, setStatus] = useState<PermissionStatus | null>(null);
  const read = useCallback(() => {
    if (!Notifications) return;
    Notifications.getPermissionsAsync()
      .then((result) => setStatus(result.status))
      .catch(() => setStatus(null));
  }, []);

  useEffect(() => {
    if (!Notifications) return;
    read();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') read();
    });
    return () => subscription.remove();
  }, [read]);

  const enable = async () => {
    if (!Notifications) return;
    if (status === Notifications.PermissionStatus.UNDETERMINED) {
      const result = await Notifications.requestPermissionsAsync();
      setStatus(result.status);
      if (result.granted) void registerPushDevice();
    } else {
      void Linking.openSettings();
    }
  };
  return { status, enable };
}

/**
 * Ayarlar → Bildirimler — Sahibi: Üye 1 (ekran) · API: Üye 3
 * Telefon izni satırı + tür başına aç/kapat. Kapatılan tür ne kutuya ne telefona gelir.
 */
export function NotificationSettingsGroup() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const snackbar = useSnackbar();
  const settings = useNotificationSettings();
  const update = useUpdateNotificationSettings();
  const permission = usePushPermission();
  const disabled = settings.data?.disabledTypes ?? [];
  const granted = permission.status === Notifications?.PermissionStatus.GRANTED;

  const toggle = (type: ConfigurableNotificationType, on: boolean) => {
    const disabledTypes = on ? disabled.filter((x) => x !== type) : [...disabled, type];
    update.mutate(
      { disabledTypes },
      { onError: () => snackbar.show(t('notifications.settings.saveError')) },
    );
  };

  return (
    <View style={{ gap: spacing.md }}>
      {permission.status ? (
        <ListGroup>
          <ListRow
            icon={granted ? BellRing : BellOff}
            tone={granted ? 'success' : 'warning'}
            title={t(
              granted ? 'notifications.settings.phoneOn' : 'notifications.settings.phoneOff',
            )}
            subtitle={granted ? undefined : t('notifications.settings.phoneOffHint')}
            onPress={granted ? undefined : () => void permission.enable()}
          />
        </ListGroup>
      ) : null}
      <ListGroup>
        {CONFIGURABLE_TYPES.map((type) => {
          const title = t(`notifications.settings.types.${type}`);
          return (
            <ListRow
              key={type}
              icon={NOTIFICATION_STYLE[type].icon}
              tone={NOTIFICATION_STYLE[type].tone}
              title={title}
              subtitle={t(`notifications.settings.hints.${type}`)}
              trailing={
                <Switch
                  label={title}
                  value={!disabled.includes(type)}
                  disabled={!settings.data}
                  onValueChange={(on) => toggle(type, on)}
                />
              }
            />
          );
        })}
      </ListGroup>
      <AppText variant="caption" muted style={{ paddingHorizontal: spacing.xs }}>
        {t('notifications.settings.system')}
      </AppText>
    </View>
  );
}
