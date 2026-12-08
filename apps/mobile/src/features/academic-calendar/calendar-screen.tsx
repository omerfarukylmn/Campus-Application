import {
  type AcademicCountdown,
  type AcademicOverview,
  formatDateRangeTr,
  Role,
} from '@kampus/shared';
import { useRouter } from 'expo-router';
import { CalendarRange, ExternalLink, Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Appear,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  Skeleton,
  TopBar,
  toneColors,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useAuth } from '@/core/auth/use-auth';
import { useTheme } from '@/theme';
import type { AcademicEvent } from './api';
import { relativeLabel } from './format';
import { ACADEMIC_CALENDAR_SOURCE_URL, ACADEMIC_KIND_STYLE } from './kind';
import { ProgressBar } from './progress-bar';
import { useAcademicOverview } from './use-overview';

type Overview = AcademicOverview<AcademicEvent>;
type Countdown = AcademicCountdown<AcademicEvent>;

/**
 * Akademik takvim ekranı — Sahibi: Üye 1
 * Üstte içinde bulunulan dönem (hafta, ilerleme, kalan gün), altında sıradaki sınav, tatil ve final
 * sayaçları, en altta yaklaşan bütün tarihler. Yönetici sağ üstteki kalemle düzenler.
 */
export function AcademicCalendarScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const { hasRole } = useAuth();
  const { query, overview, today } = useAcademicOverview();
  const refresh = usePullToRefresh(query.refetch);
  const [showPast, setShowPast] = useState(false);

  const renderBody = () => {
    if (query.isPending) {
      return (
        <View accessibilityLabel={t('common.loading')} style={{ gap: spacing.md }}>
          <Skeleton height={150} />
          <Skeleton height={140} />
          <Skeleton height={240} />
        </View>
      );
    }
    if (query.isError) {
      return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
    }
    if (!overview || query.data.events.length === 0) {
      return (
        <EmptyState
          icon={CalendarRange}
          title={t('calendar.emptyTitle')}
          description={t('calendar.emptyText')}
        />
      );
    }
    const past = query.data.events.filter((e) => e.endDate < today);
    return (
      <>
        <Appear index={0}>
          <TermCard overview={overview} />
        </Appear>
        <Appear index={1}>
          <View style={[styles.stretchRow, { gap: spacing.sm }]}>
            <CountdownCard label={t('calendar.cards.exam')} countdown={overview.nextExam} />
            <CountdownCard label={t('calendar.cards.holiday')} countdown={overview.nextHoliday} />
            <CountdownCard label={t('calendar.cards.final')} countdown={overview.nextFinal} />
          </View>
        </Appear>
        <Appear index={2}>
          <View style={{ gap: spacing.sm }}>
            <AppText variant="heading">{t('calendar.upcoming')}</AppText>
            {overview.upcoming.length === 0 ? (
              <AppText muted>{t('calendar.none')}</AppText>
            ) : (
              <Card padded={false}>
                {overview.upcoming.map((c, i) => (
                  <EventRow key={c.event.id} event={c.event} countdown={c} first={i === 0} />
                ))}
              </Card>
            )}
          </View>
        </Appear>
        {past.length > 0 ? (
          <Appear index={3}>
            <View style={{ gap: spacing.sm }}>
              <Button
                variant="text"
                label={
                  showPast ? t('calendar.hidePast') : t('calendar.showPast', { count: past.length })
                }
                onPress={() => setShowPast((v) => !v)}
              />
              {showPast ? (
                <Card padded={false}>
                  {past.map((event, i) => (
                    <EventRow key={event.id} event={event} first={i === 0} muted />
                  ))}
                </Card>
              ) : null}
            </View>
          </Appear>
        ) : null}
        <View style={{ gap: spacing.sm }}>
          <AppText variant="caption" muted>
            {t('calendar.source', { year: query.data.academicYear })}
          </AppText>
          <Button
            variant="text"
            label={t('calendar.openSource')}
            icon={ExternalLink}
            onPress={() => void Linking.openURL(ACADEMIC_CALENDAR_SOURCE_URL)}
          />
        </View>
      </>
    );
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar
        title={t('calendar.title')}
        right={
          hasRole(Role.ADMIN) ? (
            <IconButton
              icon={Pencil}
              label={t('calendar.edit')}
              onPress={() => router.push('/admin/academic-calendar')}
            />
          ) : undefined
        }
      />
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.lg,
          paddingBottom: insets.bottom + spacing.xl,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        {query.data ? (
          <AppText muted>{t('calendar.subtitle', { year: query.data.academicYear })}</AppText>
        ) : null}
        {renderBody()}
      </ScrollView>
    </View>
  );
}

/** İçinde bulunulan dönem: hafta, kalan gün ve ilerleme; dönem arasında sıradaki başlangıç */
function TermCard({ overview }: { overview: Overview }) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const { term } = overview;
  const phaseTone =
    overview.phase === 'EXAMS' ? 'warning' : overview.phase === 'CLASSES' ? 'tertiary' : 'neutral';

  if (!term) {
    const nextTerm = overview.upcoming.find((c) => c.event.kind !== 'HOLIDAY');
    return (
      <Card>
        <View style={[styles.row, styles.between, { gap: spacing.md }]}>
          <AppText variant="heading" style={styles.flex}>
            {t(`calendar.phase.${overview.phase}`)}
          </AppText>
          <Badge label={t(`calendar.phase.${overview.phase}`)} tone={phaseTone} />
        </View>
        {nextTerm ? (
          <AppText muted style={{ marginTop: spacing.xs }}>
            {t('calendar.breakNext', {
              title: nextTerm.event.title,
              date: `${formatDateRangeTr(nextTerm.event.startDate, nextTerm.event.endDate)} · ${relativeLabel(t, nextTerm)}`,
            })}
          </AppText>
        ) : null}
      </Card>
    );
  }

  const percent = Math.round(term.progress * 100);
  return (
    <Card>
      <View style={[styles.row, styles.between, { gap: spacing.md }]}>
        <AppText variant="heading" style={styles.flex}>
          {t('calendar.termWeek', {
            term: t(`calendar.terms.${term.term ?? 'FALL'}`),
            week: term.week,
          })}
        </AppText>
        <Badge label={t(`calendar.phase.${overview.phase}`)} tone={phaseTone} />
      </View>
      <AppText muted style={{ marginTop: spacing.xs }}>
        {term.daysLeft > 0
          ? t('calendar.daysLeftInTerm', { count: term.daysLeft })
          : t('calendar.lastDay')}
      </AppText>
      <View style={{ marginTop: spacing.lg }}>
        <ProgressBar value={term.progress} />
      </View>
      <View style={[styles.row, styles.between, { marginTop: spacing.sm }]}>
        <AppText variant="small" muted>
          {t('calendar.weekLabel', { week: 1 })}
        </AppText>
        <AppText variant="small" style={{ color: colors.primary }}>
          {t('calendar.percent', { value: percent })}
        </AppText>
        <AppText variant="small" muted>
          {t('calendar.weekLabel', { week: term.totalWeeks })}
        </AppText>
      </View>
    </Card>
  );
}

/** "Sıradaki sınav · 8 gün · Mazeret sınavları · 14–27 Aralık" */
function CountdownCard({ label, countdown }: { label: string; countdown: Countdown | null }) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const event = countdown?.event;
  const now = countdown ? countdown.ongoing || countdown.daysUntil === 0 : false;
  return (
    <View style={styles.flex}>
      <Card style={styles.fill}>
        <AppText variant="small" muted numberOfLines={1}>
          {label}
        </AppText>
        {countdown && event ? (
          <>
            <View style={[styles.row, styles.baseline, { gap: spacing.xs, marginTop: spacing.sm }]}>
              {now ? (
                <AppText variant="heading" style={{ color: colors.primary }}>
                  {relativeLabel(t, countdown)}
                </AppText>
              ) : (
                <>
                  <AppText variant="display" style={{ color: colors.primary }}>
                    {countdown.daysUntil}
                  </AppText>
                  <AppText variant="small" muted>
                    {t('calendar.days')}
                  </AppText>
                </>
              )}
            </View>
            <AppText variant="label" numberOfLines={2} style={{ marginTop: spacing.xs }}>
              {event.title}
            </AppText>
            <AppText variant="small" muted numberOfLines={2}>
              {formatDateRangeTr(event.startDate, event.endDate)}
            </AppText>
            {event.estimated ? (
              <View style={{ marginTop: spacing.xs, alignSelf: 'flex-start' }}>
                <Badge label={t('calendar.estimated')} tone="warning" />
              </View>
            ) : null}
          </>
        ) : (
          <AppText variant="caption" muted style={{ marginTop: spacing.sm }}>
            {t('calendar.none')}
          </AppText>
        )}
      </Card>
    </View>
  );
}

/** Listede bir tarih: tür simgesi, başlık (iki satıra kadar), tarih, not ve kalan gün */
function EventRow({
  event,
  countdown,
  first,
  muted = false,
}: {
  event: AcademicEvent;
  countdown?: Countdown;
  first: boolean;
  muted?: boolean;
}) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const style = ACADEMIC_KIND_STYLE[event.kind];
  const c = toneColors(colors, muted ? 'neutral' : style.tone);
  const Icon = style.icon;
  const date = formatDateRangeTr(event.startDate, event.endDate, { withYear: muted });
  return (
    <View
      style={[
        styles.row,
        {
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          borderTopWidth: first ? 0 : StyleSheet.hairlineWidth,
          borderTopColor: colors.outline,
        },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: c.bg }]}>
        <Icon size={18} color={c.fg} />
      </View>
      <View style={styles.flex}>
        <AppText variant="label" numberOfLines={2} muted={muted}>
          {event.title}
        </AppText>
        <AppText variant="caption" muted numberOfLines={2}>
          {[date, event.estimated ? t('calendar.estimated') : null].filter(Boolean).join(' · ')}
        </AppText>
        {event.note ? (
          <AppText variant="caption" muted numberOfLines={2}>
            {event.note}
          </AppText>
        ) : null}
      </View>
      {countdown ? (
        <Badge
          label={relativeLabel(t, countdown)}
          tone={countdown.ongoing || countdown.daysUntil <= 1 ? style.tone : 'neutral'}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  stretchRow: { flexDirection: 'row', alignItems: 'stretch' },
  baseline: { alignItems: 'baseline' },
  between: { justifyContent: 'space-between' },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
