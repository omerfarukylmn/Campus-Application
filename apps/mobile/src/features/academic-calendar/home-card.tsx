import { useRouter } from 'expo-router';
import { ChevronRight, GraduationCap } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText, Badge, Card, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme';
import { relativeLabel } from './format';
import { ACADEMIC_KIND_STYLE } from './kind';
import { ProgressBar } from './progress-bar';
import { useAcademicOverview } from './use-overview';

/**
 * Anasayfadaki akademik takvim kartı — Sahibi: Üye 1
 * "Güz dönemi · 11. hafta", dönem ilerlemesi ve sıradaki önemli tarih; dokununca takvim ekranı.
 * Takvim yoksa ya da yüklenemezse anasayfada yer kaplamaz.
 */
export function AcademicCalendarHomeCard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, spacing, radius } = useTheme();
  const { query, overview } = useAcademicOverview();

  if (query.isPending) return <Skeleton height={112} radius={radius.lg} />;
  if (!overview || !query.data || query.data.events.length === 0) return null;

  const { term } = overview;
  const next = overview.upcoming[0];
  const title = term
    ? t('calendar.termWeek', { term: t(`calendar.terms.${term.term ?? 'FALL'}`), week: term.week })
    : t(`calendar.phase.${overview.phase}`);
  const NextIcon = next ? ACADEMIC_KIND_STYLE[next.event.kind].icon : null;

  return (
    <Card onPress={() => router.push('/calendar')} accessibilityLabel={t('calendar.home.a11y')}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: colors.primaryContainer }]}>
          <GraduationCap size={20} color={colors.onPrimaryContainer} />
        </View>
        <View style={styles.flex}>
          <AppText variant="small" muted>
            {t('calendar.title')}
          </AppText>
          <AppText variant="label" numberOfLines={1}>
            {title}
          </AppText>
        </View>
        {term ? (
          <AppText variant="label" style={{ color: colors.primary }}>
            {t('calendar.percent', { value: Math.round(term.progress * 100) })}
          </AppText>
        ) : null}
        <ChevronRight size={20} color={colors.textMuted} />
      </View>
      {term ? (
        <View style={{ marginTop: spacing.md }}>
          <ProgressBar value={term.progress} height={6} />
        </View>
      ) : null}
      {next && NextIcon ? (
        <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.md }]}>
          <NextIcon size={16} color={colors.textMuted} />
          <AppText variant="caption" muted numberOfLines={1} style={styles.flex}>
            {t('calendar.home.next', { title: next.event.title })}
          </AppText>
          <Badge label={relativeLabel(t, next)} tone={ACADEMIC_KIND_STYLE[next.event.kind].tone} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
