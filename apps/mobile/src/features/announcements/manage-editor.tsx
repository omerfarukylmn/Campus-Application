import { formatDateTimeTr } from '@kampus/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Bell, GraduationCap, Pin, Trash2, UserPen } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import {
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  FormScreen,
  IconButton,
  ListGroup,
  ListRow,
  Select,
  Skeleton,
  Switch,
  TextField,
  useSnackbar,
} from '@/components/ui';
import { useMyProfile } from '@/features/profile/api';
import { useTheme } from '@/theme';
import type { AnnouncementCategory } from './api';
import { ANNOUNCEMENT_CATEGORIES } from './category';
import {
  type AnnouncementInput,
  type ManagedAnnouncement,
  type ManageMode,
  useDeleteManagedAnnouncement,
  useManagedAnnouncement,
  useSaveManagedAnnouncement,
} from './manage-api';

/** API'deki CreateAnnouncementDto sınırları */
const RULES = { titleMin: 5, titleMax: 140, unitMin: 2, unitMax: 80, bodyMin: 10, bodyMax: 10_000 };

interface Values {
  title: string;
  category: AnnouncementCategory | undefined;
  unit: string;
  body: string;
  isPinned: boolean;
  notify: boolean;
}

const initial = (a: ManagedAnnouncement | undefined): Values => ({
  title: a?.title ?? '',
  category: a?.category,
  unit: a?.unit ?? '',
  body: a?.body ?? '',
  isPinned: a?.isPinned ?? false,
  notify: a?.notify ?? false,
});

/**
 * Duyuru yaz / düzenle — Sahibi: Üye 1. id = "new" ise yeni duyuru.
 * admin: herkese duyuru; birim yazılır, sabitlenebilir, bildirim herkese gider.
 * staff: bölüm duyurusu; birim profildeki bölümdür, bildirim yalnızca o bölümün öğrencilerine.
 * Taslak kaydedilebilir ya da hemen yayımlanır. Önemli tarihler, ekler ve zamanlama panelde.
 */
export function AnnouncementEditorScreen({ mode }: { mode: ManageMode }) {
  const { id = 'new' } = useLocalSearchParams<{ id: string }>();
  const creating = id === 'new';
  const query = useManagedAnnouncement(mode, creating ? undefined : id);
  const profile = useMyProfile(mode === 'staff');
  const { t } = useTranslation();
  const router = useRouter();
  const { spacing } = useTheme();
  const title = t(creating ? 'announcements.manage.new' : 'announcements.manage.edit');

  if ((!creating && query.isPending) || (mode === 'staff' && profile.isPending)) {
    return (
      <FormScreen title={title}>
        <View style={{ gap: spacing.md }}>
          <Skeleton height={56} />
          <Skeleton height={56} />
          <Skeleton height={200} />
        </View>
      </FormScreen>
    );
  }
  if (!creating && !query.data) {
    return (
      <FormScreen title={title}>
        <ErrorState message={query.error?.message} onRetry={() => void query.refetch()} />
      </FormScreen>
    );
  }
  // Personelin duyurusu bölümüne gider: düzenlemede duyurunun bölümü, yenide profildeki bölüm
  const department =
    mode === 'staff' ? (query.data?.department ?? profile.data?.department ?? null) : null;
  if (mode === 'staff' && !department) {
    return (
      <FormScreen title={title}>
        <EmptyState
          icon={UserPen}
          title={t('announcements.staff.noDepartmentTitle')}
          description={t('announcements.staff.noDepartmentText')}
          actionLabel={t('announcements.staff.chooseDepartment')}
          onAction={() => router.push('/profile/edit')}
        />
      </FormScreen>
    );
  }
  return (
    <Editor
      key={id}
      mode={mode}
      announcement={creating ? undefined : query.data}
      departmentName={department?.name}
    />
  );
}

function Editor({
  mode,
  announcement,
  departmentName,
}: {
  mode: ManageMode;
  announcement: ManagedAnnouncement | undefined;
  departmentName: string | undefined;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const save = useSaveManagedAnnouncement(mode);
  const remove = useDeleteManagedAnnouncement(mode);
  const [values, setValues] = useState<Values>(() => initial(announcement));
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const staff = mode === 'staff';
  const draft = !announcement?.publishedAt;
  const alreadyNotified = !!announcement?.notifiedAt;

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (values.title.trim().length < RULES.titleMin)
      next.title = t('announcements.manage.errors.title', { min: RULES.titleMin });
    if (!values.category) next.category = t('announcements.manage.errors.category');
    if (!staff && values.unit.trim().length < RULES.unitMin)
      next.unit = t('announcements.manage.errors.unit', { min: RULES.unitMin });
    if (values.body.trim().length < RULES.bodyMin)
      next.body = t('announcements.manage.errors.body', { min: RULES.bodyMin });
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  /** publish: true → şimdi yayımla; false → taslak (yayındaysa olduğu gibi kalır) */
  const submit = (publish: boolean) => {
    if (!validate() || !values.category) return;
    const common = {
      title: values.title.trim(),
      category: values.category,
      body: values.body.trim(),
      notify: values.notify,
      ...(publish && draft ? { publishedAt: new Date().toISOString() } : {}),
    };
    // Personelde birim (bölüm adı) API'de profilden gelir; sabitleme yalnızca yöneticide
    const input: Partial<AnnouncementInput> = staff
      ? common
      : { ...common, unit: values.unit.trim(), isPinned: values.isPinned };
    save.mutate(
      { id: announcement?.id, input },
      {
        onSuccess: (saved) => {
          const notifiedNow = !!saved.notifiedAt && !announcement?.notifiedAt;
          snackbar.show(
            t(
              notifiedNow
                ? 'announcements.manage.publishedNotified'
                : publish && draft
                  ? 'announcements.manage.published'
                  : 'announcements.manage.saved',
            ),
          );
          router.back();
        },
        onError: (error) => snackbar.show(error.message),
      },
    );
  };

  const onDelete = () => {
    if (!announcement) return;
    remove.mutate(announcement.id, {
      onSuccess: () => {
        setConfirmDelete(false);
        snackbar.show(t('announcements.manage.deleted'));
        router.back();
      },
      onError: (error) => snackbar.show(error.message),
    });
  };

  const notifyHint = announcement?.notifiedAt
    ? t('announcements.manage.notifyDone', { date: formatDateTimeTr(announcement.notifiedAt) })
    : t('announcements.manage.notifyHint');

  return (
    <FormScreen
      title={t(announcement ? 'announcements.manage.edit' : 'announcements.manage.new')}
      right={
        announcement ? (
          <IconButton
            icon={Trash2}
            label={t('announcements.manage.delete')}
            onPress={() => setConfirmDelete(true)}
          />
        ) : undefined
      }
      footer={
        draft ? (
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Button
                fullWidth
                variant="outline"
                label={t('announcements.manage.saveDraft')}
                disabled={save.isPending}
                onPress={() => submit(false)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                fullWidth
                label={t('announcements.manage.publish')}
                loading={save.isPending}
                onPress={() => submit(true)}
              />
            </View>
          </View>
        ) : (
          <Button
            fullWidth
            label={t('announcements.manage.save')}
            loading={save.isPending}
            onPress={() => submit(false)}
          />
        )
      }
    >
      <TextField
        label={t('announcements.manage.fields.title')}
        value={values.title}
        onChangeText={(text) => set('title', text)}
        error={errors.title}
        maxLength={RULES.titleMax}
      />
      <Select
        label={t('announcements.manage.fields.category')}
        options={ANNOUNCEMENT_CATEGORIES.map(
          (c) => [c, t(`announcements.categories.${c}`)] as const,
        )}
        value={values.category}
        onChange={(c) => set('category', c)}
        error={errors.category}
      />
      {staff ? null : (
        <TextField
          label={t('announcements.manage.fields.unit')}
          placeholder={t('announcements.manage.fields.unitPlaceholder')}
          value={values.unit}
          onChangeText={(text) => set('unit', text)}
          error={errors.unit}
          maxLength={RULES.unitMax}
        />
      )}
      <TextField
        label={t('announcements.manage.fields.body')}
        helper={t('announcements.manage.fields.bodyHelper')}
        value={values.body}
        onChangeText={(text) => set('body', text)}
        error={errors.body}
        multiline
        maxLength={RULES.bodyMax}
      />
      <ListGroup>
        {staff ? (
          <ListRow
            icon={GraduationCap}
            title={departmentName ?? ''}
            subtitle={t('announcements.staff.audience')}
          />
        ) : (
          <ListRow
            icon={Pin}
            title={t('announcements.manage.pinSwitch')}
            trailing={
              <Switch
                value={values.isPinned}
                onValueChange={(on) => set('isPinned', on)}
                label={t('announcements.manage.pinSwitch')}
              />
            }
          />
        )}
        <ListRow
          icon={Bell}
          title={t(
            staff ? 'announcements.staff.notifySwitch' : 'announcements.manage.notifySwitch',
          )}
          subtitle={notifyHint}
          trailing={
            <Switch
              value={values.notify}
              onValueChange={(on) => set('notify', on)}
              label={t(
                staff ? 'announcements.staff.notifySwitch' : 'announcements.manage.notifySwitch',
              )}
              disabled={alreadyNotified}
            />
          }
        />
      </ListGroup>
      <Dialog
        visible={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        icon={Trash2}
        tone="danger"
        title={t('announcements.manage.deleteTitle')}
        description={t('announcements.manage.deleteText')}
        actions={
          <>
            <Button
              fullWidth
              variant="tonal"
              label={t('announcements.manage.keep')}
              onPress={() => setConfirmDelete(false)}
            />
            <Button
              fullWidth
              variant="danger"
              label={t('announcements.manage.delete')}
              loading={remove.isPending}
              onPress={onDelete}
            />
          </>
        }
      />
    </FormScreen>
  );
}
