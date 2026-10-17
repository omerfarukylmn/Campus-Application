import { useRouter } from 'expo-router';
import { Bell, BellRing } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Button, useSnackbar } from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { type CampaignDetail, type Reminder, useCampaignReminder } from './api';

/**
 * "Hatırlat" düğmesi — Sahibi: Üye 5
 * Açıkken kampanya başlayınca ve bitmesine bir gün kala bildirim gelir. Misafir giriş ekranına gider.
 */
export function RemindButton({ campaign }: { campaign: CampaignDetail }) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { isSignedIn } = useAuth();
  const reminder = useCampaignReminder(campaign.id);
  const on = campaign.reminding;

  const toggle = () => {
    if (!isSignedIn) {
      router.push('/login');
      return;
    }
    reminder.mutate(!on, {
      onSuccess: (result) => snackbar.show({ message: t(`campaigns.remind.${resultKey(result)}`) }),
      onError: (error) => snackbar.show({ message: error.message }),
    });
  };

  return (
    <Button
      label={t(on ? 'campaigns.remind.active' : 'campaigns.remind.on')}
      icon={on ? BellRing : Bell}
      variant={on ? 'tonal' : 'outline'}
      loading={reminder.isPending}
      onPress={toggle}
      fullWidth
      accessibilityLabel={`${t(on ? 'campaigns.remind.active' : 'campaigns.remind.on')}. ${t(
        on ? 'campaigns.remind.hintActive' : 'campaigns.remind.hintOn',
      )}`}
    />
  );
}

function resultKey(result: Reminder): 'off' | 'both' | 'startOnly' | 'endOnly' | 'none' {
  if (!result.reminding) return 'off';
  if (result.startReminder && result.endReminder) return 'both';
  if (result.startReminder) return 'startOnly';
  if (result.endReminder) return 'endOnly';
  return 'none';
}
