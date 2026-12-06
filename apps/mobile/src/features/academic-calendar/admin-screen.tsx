import {
  ACADEMIC_CALENDAR_RULES,
  ACADEMIC_EVENT_KINDS,
  ACADEMIC_TERMS,
  type AcademicEventKind,
  type AcademicTerm,
  academicYearOf,
  formatDateRangeTr,
  istanbulToday,
} from '@kampus/shared';
import { CalendarRange, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  Badge,
  Banner,
  Button,
  Card,
  Dialog,
  EmptyState,
  ErrorState,
  Fab,
  Select,
  Sheet,
  Skeleton,
  Switch,
  TextField,
  TopBar,
  useSnackbar,
} from '@/components/ui';
import { usePullToRefresh } from '@/core/api/use-pull-to-refresh';
import { useTheme } from '@/theme';
import {
  type AcademicEvent,
  useAcademicCalendar,
  useDeleteAcademicEvent,
  useSaveAcademicEvent,
} from './api';
import { formatDateInput, parseDateInput, toDateInput } from './format';
import { ACADEMIC_KIND_STYLE } from './kind';

/** Formdaki "dönemsiz" seçeneği (resmi tatiller) */
const NO_TERM = 'NONE';
type TermOption = AcademicTerm | typeof NO_TERM;

/**
 * Akademik takvimi düzenleme (telefonda, yalnız yönetici) — Sahibi: Üye 1
 * Bütün tarihler sırayla; dokununca alt sayfada düzenlenir, sağ alttaki düğmeyle yenisi eklenir.
 * Yetki API'de denetlenir (/admin/academic-calendar).
 */
export function AcademicCalendarAdminScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const query = useAcademicCalendar();
  const refresh = usePullToRefresh(query.refetch);
  const [editing, setEditing] = useState<AcademicEvent | 'new' | null>(null);

  const renderBody = () => {
    if (query.isPending) {
      return [0, 1, 2, 3].map((i) => <Skeleton key={i} height={72} />);
    }
    if (query.isError) {
      return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
    }
    if (query.data.events.length === 0) {
      return (
        <EmptyState
          icon={CalendarRange}
          title={t('calendar.emptyTitle')}
          description={t('calendar.admin.intro')}
          actionLabel={t('calendar.admin.new')}
          onAction={() => setEditing('new')}
        />
      );
    }
    return query.data.events.map((event) => {
      const style = ACADEMIC_KIND_STYLE[event.kind];
      const Icon = style.icon;
      return (
        <Card key={event.id} onPress={() => setEditing(event)} accessibilityLabel={event.title}>
          <View style={[styles.row, { gap: spacing.md }]}>
            <Icon size={20} color={colors.primary} />
            <View style={styles.flex}>
              <AppText variant="label" numberOfLines={2}>
                {event.title}
              </AppText>
              <AppText variant="caption" muted>
                {formatDateRangeTr(event.startDate, event.endDate, { withYear: true })}
              </AppText>
            </View>
            <View style={{ alignItems: 'flex-end', gap: spacing.xs }}>
              <Badge label={t(`calendar.kinds.${event.kind}`)} tone={style.tone} />
              {event.estimated ? <Badge label={t('calendar.estimated')} tone="warning" /> : null}
            </View>
          </View>
        </Card>
      );
    });
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <TopBar title={t('calendar.admin.title')} />
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.md,
          paddingBottom: insets.bottom + 96,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl {...refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        <AppText variant="caption" muted>
          {t('calendar.admin.intro')}
        </AppText>
        {query.data ? (
          <AppText variant="heading">
            {t('calendar.subtitle', { year: query.data.academicYear })}
          </AppText>
        ) : null}
        {renderBody()}
      </ScrollView>
      <View
        pointerEvents="box-none"
        style={[styles.fab, { right: spacing.lg, bottom: insets.bottom + spacing.lg }]}
      >
        <Fab icon={Plus} label={t('calendar.admin.new')} onPress={() => setEditing('new')} />
      </View>
      <EventSheet
        editing={editing}
        academicYear={query.data?.academicYear ?? academicYearOf(istanbulToday())}
        onClose={() => setEditing(null)}
      />
    </View>
  );
}

interface FormValues {
  title: string;
  kind: AcademicEventKind | undefined;
  term: TermOption;
  start: string;
  end: string;
  estimated: boolean;
  note: string;
}

const emptyForm: FormValues = {
  title: '',
  kind: undefined,
  term: 'FALL',
  start: '',
  end: '',
  estimated: false,
  note: '',
};

const toForm = (event: AcademicEvent): FormValues => ({
  title: event.title,
  kind: event.kind,
  term: event.term ?? NO_TERM,
  start: toDateInput(event.startDate),
  end: event.endDate === event.startDate ? '' : toDateInput(event.endDate),
  estimated: event.estimated,
  note: event.note ?? '',
});

/** Ekle / düzenle alt sayfası */
function EventSheet({
  editing,
  academicYear,
  onClose,
}: {
  editing: AcademicEvent | 'new' | null;
  academicYear: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const snackbar = useSnackbar();
  const save = useSaveAcademicEvent();
  const remove = useDeleteAcademicEvent();
  const existing = editing && editing !== 'new' ? editing : null;
  const [values, setValues] = useState<FormValues>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [prevEditing, setPrevEditing] = useState(editing);
  if (editing !== prevEditing) {
    // Her açılışta form seçilen kayıttan (ya da boş) yeniden başlar
    setPrevEditing(editing);
    if (editing) {
      setValues(existing ? toForm(existing) : emptyForm);
      setErrors({});
      save.reset();
    }
  }

  const set =
    <K extends keyof FormValues>(key: K) =>
    (value: FormValues[K]) => {
      setValues((v) => ({ ...v, [key]: value }));
      setErrors((e) => ({ ...e, [key]: undefined }));
    };

  const submit = () => {
    const start = parseDateInput(values.start);
    const end = values.end.trim() ? parseDateInput(values.end) : start;
    const next: typeof errors = {
      title:
        values.title.trim().length < ACADEMIC_CALENDAR_RULES.TITLE_MIN
          ? t('calendar.admin.errors.title')
          : undefined,
      kind: values.kind ? undefined : t('calendar.admin.errors.kind'),
      start: start ? undefined : t('calendar.admin.errors.date'),
      end:
        values.end.trim() && !end
          ? t('calendar.admin.errors.date')
          : start && end && end < start
            ? t('calendar.admin.errors.order')
            : undefined,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean) || !start || !end || !values.kind) return;
    save.mutate(
      {
        id: existing?.id,
        input: {
          academicYear: existing?.academicYear ?? academicYear,
          term: values.term === NO_TERM ? null : values.term,
          kind: values.kind,
          title: values.title.trim(),
          startDate: start,
          endDate: end,
          estimated: values.estimated,
          note: values.note.trim() || null,
        },
      },
      {
        onSuccess: () => {
          onClose();
          snackbar.show(t('calendar.admin.saved'));
        },
      },
    );
  };

  const kindOptions = ACADEMIC_EVENT_KINDS.map((k) => [k, t(`calendar.kinds.${k}`)] as const);
  const termOptions = [
    ...ACADEMIC_TERMS.map((term) => [term, t(`calendar.terms.${term}`)] as const),
    [NO_TERM, t('calendar.admin.fields.noTerm')] as const,
  ];

  return (
    <>
      <Sheet
        visible={editing !== null}
        onClose={onClose}
        title={existing ? t('calendar.admin.editTitle') : t('calendar.admin.newTitle')}
        footer={
          <View style={{ gap: spacing.sm }}>
            <Button
              fullWidth
              label={t('calendar.admin.save')}
              loading={save.isPending}
              onPress={submit}
            />
            {existing ? (
              <Button
                fullWidth
                variant="text"
                icon={Trash2}
                label={t('calendar.admin.delete')}
                onPress={() => setConfirmDelete(true)}
              />
            ) : null}
          </View>
        }
      >
        <View style={{ gap: spacing.lg }}>
          {save.isError ? <Banner message={save.error.message} /> : null}
          <TextField
            label={t('calendar.admin.fields.title')}
            placeholder={t('calendar.admin.fields.titlePlaceholder')}
            value={values.title}
            onChangeText={set('title')}
            error={errors.title}
            maxLength={ACADEMIC_CALENDAR_RULES.TITLE_MAX}
          />
          <Select
            label={t('calendar.admin.fields.kind')}
            options={kindOptions}
            value={values.kind}
            onChange={set('kind')}
            error={errors.kind}
          />
          <Select
            label={t('calendar.admin.fields.term')}
            options={termOptions}
            value={values.term}
            onChange={set('term')}
          />
          <View style={[styles.row, { gap: spacing.md, alignItems: 'flex-start' }]}>
            <View style={styles.flex}>
              <TextField
                label={t('calendar.admin.fields.start')}
                placeholder={t('calendar.admin.fields.datePlaceholder')}
                keyboardType="number-pad"
                value={values.start}
                onChangeText={(text) => set('start')(formatDateInput(text))}
                error={errors.start}
                maxLength={10}
              />
            </View>
            <View style={styles.flex}>
              <TextField
                label={t('calendar.admin.fields.end')}
                placeholder={t('calendar.admin.fields.datePlaceholder')}
                keyboardType="number-pad"
                value={values.end}
                onChangeText={(text) => set('end')(formatDateInput(text))}
                error={errors.end}
                helper={t('calendar.admin.fields.endHelper')}
                maxLength={10}
              />
            </View>
          </View>
          <View style={[styles.row, { gap: spacing.md }]}>
            <AppText style={styles.flex}>{t('calendar.admin.fields.estimated')}</AppText>
            <Switch
              label={t('calendar.admin.fields.estimated')}
              value={values.estimated}
              onValueChange={set('estimated')}
            />
          </View>
          <TextField
            label={t('calendar.admin.fields.note')}
            placeholder={t('calendar.admin.fields.notePlaceholder')}
            value={values.note}
            onChangeText={set('note')}
            multiline
            maxLength={ACADEMIC_CALENDAR_RULES.NOTE_MAX}
          />
        </View>
      </Sheet>
      <Dialog
        visible={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={t('calendar.admin.deleteTitle')}
        description={t('calendar.admin.deleteText', { title: existing?.title ?? '' })}
        icon={Trash2}
        tone="danger"
        actions={
          <>
            <Button
              variant="text"
              label={t('calendar.admin.keep')}
              onPress={() => setConfirmDelete(false)}
            />
            <Button
              label={t('calendar.admin.delete')}
              loading={remove.isPending}
              onPress={() => {
                if (!existing) return;
                remove.mutate(existing.id, {
                  onSuccess: () => {
                    setConfirmDelete(false);
                    onClose();
                    snackbar.show(t('calendar.admin.deleted'));
                  },
                  onError: (error) => snackbar.show(error.message),
                });
              }}
            />
          </>
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  fab: { position: 'absolute' },
});
