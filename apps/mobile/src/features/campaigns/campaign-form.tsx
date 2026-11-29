import { CAMPAIGN_RULES } from '@kampus/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText, Banner, Button, FormScreen, Select, TextField } from '@/components/ui';
import { istanbulDate, toIso } from '@/features/events/format';
import { useTheme } from '@/theme';
import type { CampaignDetail, UpdateCampaignInput } from './api';

/** Kampanya girdisi (işletme kimliği ve onaya gönderme ekranda eklenir) */
export type CampaignFormInput = Required<
  Pick<
    UpdateCampaignInput,
    'title' | 'discountLabel' | 'description' | 'conditions' | 'startsAt' | 'endsAt'
  >
> & { code: string | null };

interface Values {
  title: string;
  discount: string;
  description: string;
  conditions: string;
  code: string;
  start: string | undefined;
  end: string | undefined;
}

type Errors = Partial<Record<keyof Values, string>>;

const DAY = 86_400_000;
const CODE = new RegExp(CAMPAIGN_RULES.CODE_PATTERN);

/** Yeni kampanya bugün başlar ve 30 gün sürer */
const DEFAULT_DAYS = 30;

function valuesOf(dates: DateOptions, campaign?: CampaignDetail): Values {
  return {
    title: campaign?.title ?? '',
    discount: campaign?.discountLabel ?? '',
    description: campaign?.description ?? '',
    conditions: campaign?.conditions.join('\n') ?? '',
    code: campaign?.code ?? '',
    start: campaign ? istanbulDate(new Date(campaign.startsAt)) : dates.today,
    end: campaign ? istanbulDate(new Date(campaign.endsAt)) : dates.options[DEFAULT_DAYS]?.[0],
  };
}

interface DateOptions {
  today: string;
  options: (readonly [string, string])[];
}

/** Bugünden 180 gün sonrasına kadar seçilebilir günler */
function dateOptions(now: number): DateOptions {
  const weekday = new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    weekday: 'short',
  });
  const day = new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    day: 'numeric',
    month: 'short',
  });
  const year = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', year: 'numeric' });
  const thisYear = year.format(now);
  return {
    today: istanbulDate(new Date(now)),
    options: Array.from({ length: CAMPAIGN_RULES.MAX_DAYS + 1 }, (_, i) => {
      const date = new Date(now + i * DAY);
      // Yıl yalnızca gelecek yıla geçince yazılır: "Per, 8 Eki" · "Cum, 8 Oca 2027"
      const label = `${weekday.format(date)}, ${day.format(date)}`;
      const y = year.format(date);
      return [istanbulDate(date), y === thisYear ? label : `${label} ${y}`] as const;
    }),
  };
}

/** Yazıları API girdisine çevirir; hatalıysa alan alan Türkçe hata */
function validate(
  v: Values,
  today: string,
  t: (key: string) => string,
): { errors: Errors; input?: CampaignFormInput } {
  const errors: Errors = {};
  const title = v.title.trim();
  const discount = v.discount.trim();
  const code = v.code.trim().toLocaleUpperCase('tr-TR');
  const conditions = v.conditions
    .split('\n')
    .map((c) => c.trim())
    .filter(Boolean);
  if (title.length < CAMPAIGN_RULES.TITLE_MIN) errors.title = t('campaigns.form.errors.title');
  if (!discount || discount.length > CAMPAIGN_RULES.DISCOUNT_MAX) {
    errors.discount = t('campaigns.form.errors.discount');
  }
  if (code && !CODE.test(code)) errors.code = t('campaigns.form.errors.code');
  if (conditions.length > CAMPAIGN_RULES.CONDITIONS_MAX) {
    errors.conditions = t('campaigns.form.errors.conditions');
  }
  if (!v.start || !v.end || v.end < v.start) errors.end = t('campaigns.form.errors.dates');
  else if (Date.parse(v.end) - Date.parse(v.start) > CAMPAIGN_RULES.MAX_DAYS * DAY) {
    errors.end = t('campaigns.form.errors.tooLong');
  }
  if (Object.keys(errors).length > 0 || !v.start || !v.end) return { errors };
  return {
    errors,
    input: {
      title,
      discountLabel: discount,
      description: v.description.trim(),
      conditions,
      code: code || null,
      // Bugün başlıyorsa hemen; sonraki günlerde gün başında. Bitiş günün sonunda.
      startsAt: v.start === today ? new Date().toISOString() : toIso(v.start, '00:00'),
      endsAt: toIso(v.end, '23:59'),
    },
  };
}

/**
 * Kampanya formu (oluştur ve düzenle) — Sahibi: Üye 5
 * "Taslak kaydet" ve "Onaya gönder" (reddedildiyse "Yeniden gönder"). Görsel yükleme media
 * modülüyle (8. adım) eklenecek.
 */
export function CampaignForm({
  title,
  subtitle,
  campaign,
  saving,
  serverError,
  onSave,
}: {
  title: string;
  subtitle: string;
  campaign?: CampaignDetail;
  saving: 'draft' | 'submit' | null;
  serverError?: string;
  onSave: (input: CampaignFormInput, submit: boolean) => void;
}) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const [dates] = useState(() => dateOptions(Date.now()));
  const [values, setValues] = useState<Values>(() => valuesOf(dates, campaign));
  const [errors, setErrors] = useState<Errors>({});
  const set =
    <K extends keyof Values>(key: K) =>
    (value: Values[K]) => {
      setValues((current) => ({ ...current, [key]: value }));
      setErrors((current) => ({ ...current, [key]: undefined }));
    };

  // Düzenlenen kampanya geçmişte başlamış olabilir: kendi başlangıç günü de seçeneklerde kalsın
  const startOptions =
    values.start && !dates.options.some(([d]) => d === values.start)
      ? [[values.start, values.start] as const, ...dates.options]
      : dates.options;

  const save = (submit: boolean) => {
    const result = validate(values, dates.today, t);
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
              label={t('campaigns.form.saveDraft')}
              loading={saving === 'draft'}
              disabled={saving !== null}
              onPress={() => save(false)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              fullWidth
              label={
                campaign?.status === 'REJECTED'
                  ? t('campaigns.manage.resubmit')
                  : t('campaigns.form.submit')
              }
              loading={saving === 'submit'}
              disabled={saving !== null}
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
        {campaign?.status === 'REJECTED' && campaign.rejectReason ? (
          <Banner message={t('campaigns.manage.rejectedText', { reason: campaign.rejectReason })} />
        ) : null}
        <TextField
          label={t('campaigns.form.title')}
          placeholder={t('campaigns.form.titlePlaceholder')}
          value={values.title}
          onChangeText={set('title')}
          error={errors.title}
          maxLength={CAMPAIGN_RULES.TITLE_MAX}
        />
        <TextField
          label={t('campaigns.form.discount')}
          helper={t('campaigns.form.discountHelper')}
          value={values.discount}
          onChangeText={set('discount')}
          error={errors.discount}
          maxLength={CAMPAIGN_RULES.DISCOUNT_MAX}
        />
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Select
              label={t('campaigns.form.start')}
              options={startOptions}
              value={values.start}
              onChange={set('start')}
              error={errors.start}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Select
              label={t('campaigns.form.end')}
              options={dates.options}
              value={values.end}
              onChange={set('end')}
              error={errors.end}
            />
          </View>
        </View>
        <TextField
          label={t('campaigns.form.code')}
          helper={t('campaigns.form.codeHelper')}
          autoCapitalize="characters"
          autoCorrect={false}
          value={values.code}
          onChangeText={set('code')}
          error={errors.code}
          maxLength={16}
        />
        <TextField
          label={t('campaigns.form.description')}
          value={values.description}
          onChangeText={set('description')}
          multiline
          maxLength={CAMPAIGN_RULES.DESCRIPTION_MAX}
        />
        <TextField
          label={t('campaigns.form.conditions')}
          helper={t('campaigns.form.conditionsHelper')}
          placeholder={t('campaigns.form.conditionsPlaceholder')}
          value={values.conditions}
          onChangeText={set('conditions')}
          error={errors.conditions}
          multiline
        />
      </View>
    </FormScreen>
  );
}
