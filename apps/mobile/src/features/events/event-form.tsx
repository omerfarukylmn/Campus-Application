import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, Banner, Button, FormScreen, Select, TextField } from '@/components/ui';
import { PhotoUploader } from '@/features/media/photo-uploader';
import { usePlaces } from '@/features/places/api';
import { useTheme } from '@/theme';
import type { CreateEventInput, EventCategory, EventDetail } from './api';
import { EVENT_CATEGORIES } from './category';
import { formatTimeTr, istanbulDate, toIso } from './format';

/** Formun ham değerleri (metin kutuları yazı tutar) */
interface Values {
  title: string;
  category: EventCategory | undefined;
  date: string | undefined;
  start: string | undefined;
  end: string | undefined;
  location: string;
  /** Haritadaki nokta; NO_PLACE: haritada gösterme */
  placeId: string;
  /** Kapak fotoğrafı (en fazla 1, yüklenmiş adres) */
  cover: string[];
  capacity: string;
  price: string;
  description: string;
}

const NO_PLACE = 'none';
const DAYS_AHEAD = 180;
const pad = (n: number) => String(n).padStart(2, '0');

/** 06:00 – 23:45 arası 15 dakikalık seçenekler; bitişe 23:59 da eklenir */
const TIMES = Array.from({ length: (24 - 6) * 4 }, (_, i) => {
  const minutes = 6 * 60 + i * 15;
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
});

function valuesOf(event?: EventDetail): Values {
  if (!event) {
    return {
      title: '',
      category: undefined,
      date: undefined,
      start: undefined,
      end: undefined,
      location: '',
      placeId: NO_PLACE,
      cover: [],
      capacity: '',
      price: '',
      description: '',
    };
  }
  return {
    title: event.title,
    category: event.category,
    date: istanbulDate(new Date(event.startsAt)),
    start: formatTimeTr(event.startsAt),
    end: formatTimeTr(event.endsAt),
    location: event.location,
    placeId: event.place?.id ?? NO_PLACE,
    cover: event.coverUrl ? [event.coverUrl] : [],
    capacity: event.capacity ? String(event.capacity) : '',
    price: event.priceKurus ? String(event.priceKurus / 100).replace('.', ',') : '',
    description: event.description,
  };
}

type Errors = Partial<Record<keyof Values, string>>;

/** Yazıları API girdisine çevirir; hatalıysa alan alan Türkçe hata döner */
function validate(
  v: Values,
  t: (key: string) => string,
): { errors: Errors; input?: Omit<CreateEventInput, 'communityId'> } {
  const errors: Errors = {};
  if (v.title.trim().length < 5) errors.title = t('events.form.errors.title');
  if (v.description.trim().length < 20) errors.description = t('events.form.errors.description');
  if (v.location.trim().length < 3) errors.location = t('events.form.errors.location');
  if (!v.category) errors.category = t('events.form.errors.category');
  if (!v.date || !v.start || !v.end) errors.date = t('events.form.errors.date');

  const capacity = v.capacity.trim() ? Number(v.capacity) : null;
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000)) {
    errors.capacity = t('events.form.errors.capacity');
  }
  const price = v.price.trim() ? Number(v.price.replace(',', '.')) : null;
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 10000)) {
    errors.price = t('events.form.errors.price');
  }

  let startsAt = '';
  let endsAt = '';
  if (v.date && v.start && v.end) {
    startsAt = toIso(v.date, v.start);
    endsAt = toIso(v.date, v.end);
    if (Date.parse(endsAt) <= Date.parse(startsAt))
      errors.end = t('events.form.errors.endBeforeStart');
    else if (Date.parse(startsAt) <= Date.now()) errors.start = t('events.form.errors.past');
  }
  if (Object.keys(errors).length > 0) return { errors };
  return {
    errors,
    input: {
      title: v.title.trim(),
      description: v.description.trim(),
      category: v.category as EventCategory,
      startsAt,
      endsAt,
      location: v.location.trim(),
      placeId: v.placeId === NO_PLACE ? null : v.placeId,
      coverUrl: v.cover[0] ?? null,
      capacity,
      priceKurus: price ? Math.round(price * 100) : null,
    },
  };
}

/**
 * Etkinlik formu (oluştur ve düzenle) — Sahibi: Üye 3 · Tasarım: Events.tsx → EventForm
 * İki eylem: "Taslak kaydet" ve "Onaya gönder" (reddedilmişse "Yeniden gönder").
 * Kapak fotoğrafı media modülüyle yüklenir; yer haritadaki bir noktaya bağlanırsa etkinlik
 * sayfasında "Haritada göster" ve "Yol tarifi" çalışır.
 */
export function EventForm({
  title,
  subtitle,
  event,
  saving,
  serverError,
  onSave,
}: {
  title: string;
  subtitle: string;
  event?: EventDetail;
  saving: 'draft' | 'submit' | null;
  serverError?: string;
  onSave: (input: Omit<CreateEventInput, 'communityId'>, submit: boolean) => void;
}) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const [values, setValues] = useState<Values>(() => valuesOf(event));
  const [errors, setErrors] = useState<Errors>({});
  const [uploading, setUploading] = useState(false);
  const places = usePlaces();
  const placeOptions = [
    [NO_PLACE, t('events.form.noPlace')] as const,
    ...(places.data ?? [])
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
      .map((place) => [place.id, place.name] as const),
  ];
  const pickPlace = (placeId: string) => {
    const place = places.data?.find((p) => p.id === placeId);
    setValues((current) => ({
      ...current,
      placeId,
      // Yer adı boşsa seçilen noktanın adı yazılır; kişi sonra ayrıntı ekleyebilir (Amfi 2 ...)
      location: current.location.trim() || !place ? current.location : place.name,
    }));
    setErrors((current) => ({ ...current, location: undefined }));
  };
  const set =
    <K extends keyof Values>(key: K) =>
    (value: Values[K]) => {
      setValues((current) => ({ ...current, [key]: value }));
      setErrors((current) => ({ ...current, [key]: undefined }));
    };

  const [dateOptions] = useState(() => {
    const label = new Intl.DateTimeFormat('tr-TR', {
      timeZone: 'Europe/Istanbul',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const now = Date.now();
    return Array.from({ length: DAYS_AHEAD }, (_, i) => {
      const date = new Date(now + i * 86_400_000);
      return [istanbulDate(date), label.format(date)] as const;
    });
  });
  const timeOptions = TIMES.map((time) => [time, time] as const);
  const endOptions = [...timeOptions, ['23:59', '23:59'] as const];

  const save = (submit: boolean) => {
    const result = validate(values, t);
    setErrors(result.errors);
    if (result.input) onSave(result.input, submit);
  };

  return (
    <FormScreen
      title={title}
      footer={
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              fullWidth
              variant="tonal"
              label={t('events.form.saveDraft')}
              loading={saving === 'draft'}
              disabled={saving !== null || uploading}
              onPress={() => save(false)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              fullWidth
              label={
                event?.status === 'REJECTED' ? t('events.form.resubmit') : t('events.form.submit')
              }
              loading={saving === 'submit'}
              disabled={saving !== null || uploading}
              onPress={() => save(true)}
            />
          </View>
        </View>
      }
    >
      <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
        <AppText variant="caption" muted>
          {subtitle}
        </AppText>
        {serverError ? <Banner message={serverError} /> : null}
        {event?.status === 'REJECTED' && event.rejectReason ? (
          <Banner message={`${t('events.rejectReason')}: ${event.rejectReason}`} />
        ) : null}
        <PhotoUploader
          purpose="EVENT"
          max={1}
          label={t('events.form.cover')}
          hint={t('events.form.coverHint')}
          value={values.cover}
          onChange={set('cover')}
          onBusyChange={setUploading}
        />
        <TextField
          label={t('events.form.title')}
          placeholder={t('events.form.titlePlaceholder')}
          value={values.title}
          onChangeText={set('title')}
          error={errors.title}
          maxLength={100}
        />
        <Select
          label={t('events.form.category')}
          options={EVENT_CATEGORIES.map((c) => [c, t(`events.categories.${c}`)] as const)}
          value={values.category}
          onChange={set('category')}
          error={errors.category}
        />
        <Select
          label={t('events.form.date')}
          options={dateOptions}
          value={values.date}
          onChange={set('date')}
          error={errors.date}
        />
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Select
              label={t('events.form.start')}
              options={timeOptions}
              value={values.start}
              onChange={set('start')}
              error={errors.start}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Select
              label={t('events.form.end')}
              options={endOptions}
              value={values.end}
              onChange={set('end')}
              error={errors.end}
            />
          </View>
        </View>
        <Select
          label={t('events.form.place')}
          options={placeOptions}
          value={values.placeId}
          onChange={pickPlace}
        />
        <TextField
          label={t('events.form.location')}
          placeholder={t('events.form.locationPlaceholder')}
          helper={t('events.form.locationHint')}
          value={values.location}
          onChangeText={set('location')}
          error={errors.location}
          maxLength={120}
        />
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <TextField
              label={t('events.form.capacity')}
              helper={t('events.form.capacityHint')}
              keyboardType="number-pad"
              value={values.capacity}
              onChangeText={set('capacity')}
              error={errors.capacity}
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextField
              label={t('events.form.price')}
              helper={t('events.form.priceHint')}
              keyboardType="decimal-pad"
              value={values.price}
              onChangeText={set('price')}
              error={errors.price}
            />
          </View>
        </View>
        <TextField
          label={t('events.form.description')}
          placeholder={t('events.form.descriptionPlaceholder')}
          value={values.description}
          onChangeText={set('description')}
          error={errors.description}
          multiline
          maxLength={3000}
        />
      </View>
    </FormScreen>
  );
}
