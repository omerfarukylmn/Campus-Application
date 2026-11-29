import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { Copy, IdCard, Lock, QrCode as QrIcon, Ticket } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card, Segmented } from '@/components/ui';
import { useTheme } from '@/theme';
import type { CampaignDetail } from './api';
import { QrCode } from './qr-code';

type Mode = 'qr' | 'code';

/**
 * İndirimi kullanma alanı — Tasarım: Dining.tsx → DealDetail (QR / indirim kodu)
 * Kod yoksa "öğrenci kimliği yeterli"; misafirse giriş daveti.
 */
export function CodePanel({ campaign }: { campaign: CampaignDetail }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing, radius } = useTheme();
  const [mode, setMode] = useState<Mode>('qr');
  const [copied, setCopied] = useState(false);

  if (campaign.codeHidden) {
    return (
      <Card>
        <View style={[styles.center, { gap: spacing.md }]}>
          <Lock size={28} color={colors.primary} />
          <AppText style={styles.text}>{t('campaigns.guestCode')}</AppText>
          <Button label={t('campaigns.guestCodeAction')} onPress={() => router.push('/login')} />
        </View>
      </Card>
    );
  }
  if (!campaign.code) {
    return (
      <Card>
        <View style={[styles.row, { gap: spacing.md }]}>
          <View
            style={[
              styles.icon,
              { backgroundColor: colors.successContainer, borderRadius: radius.pill },
            ]}
          >
            <IdCard size={22} color={colors.onSuccessContainer} />
          </View>
          <AppText style={styles.flex}>{t('campaigns.noCode')}</AppText>
        </View>
      </Card>
    );
  }

  const code = campaign.code;
  return (
    <Card>
      <View style={[styles.center, { gap: spacing.md }]}>
        <View style={styles.full}>
          <Segmented<Mode>
            items={[
              ['qr', t('campaigns.qr'), QrIcon],
              ['code', t('campaigns.code'), Ticket],
            ]}
            value={mode}
            onChange={setMode}
          />
        </View>
        {mode === 'qr' ? (
          <View
            style={{
              padding: spacing.md,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: '#FFFFFF',
            }}
          >
            <QrCode value={code} label={t('campaigns.qr')} />
          </View>
        ) : (
          <View
            style={[
              styles.full,
              styles.codeBox,
              {
                borderRadius: radius.lg,
                borderColor: colors.primary,
                backgroundColor: colors.primaryContainer,
              },
            ]}
          >
            <AppText
              variant="title"
              selectable
              style={[styles.code, { color: colors.onPrimaryContainer }]}
            >
              {code}
            </AppText>
          </View>
        )}
        <AppText variant="caption" muted style={styles.text}>
          {t(mode === 'qr' ? 'campaigns.qrHint' : 'campaigns.codeHint')}
        </AppText>
        {mode === 'code' ? (
          <View style={styles.full}>
            <Button
              fullWidth
              variant="tonal"
              icon={Copy}
              label={t('campaigns.copy')}
              success={copied}
              successLabel={t('campaigns.copied')}
              onPress={() => {
                void Clipboard.setStringAsync(code).then(() => setCopied(true));
              }}
            />
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  full: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center' },
  text: { textAlign: 'center' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  codeBox: {
    height: 100,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  code: { letterSpacing: 4 },
});
