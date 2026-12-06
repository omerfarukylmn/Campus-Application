import {
  CONTACT_METHODS,
  type ContactMethod,
  formatTrMobileInput,
  ITEM_CONDITIONS,
  type ItemCondition,
  kurusToTlInput,
  LISTING_KINDS,
  LISTING_RULES,
  type ListingKind,
  LOST_TYPES,
  type LostType,
  normalizeTrMobile,
  parseTlToKurus,
  Role,
  ROOMMATE_GENDERS,
  type RoommateGender,
} from '@kampus/shared';
import { Mail, MessageCircle, Phone } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  AppText,
  Banner,
  Button,
  Chip,
  FormScreen,
  RadioMark,
  Segmented,
  TextField,
} from '@/components/ui';
import { useAuth } from '@/core/auth/use-auth';
import { PhotoUploader } from '@/features/media/photo-uploader';
import { ModerationNotice } from '@/features/moderation/moderation-notice';
import { contentRejection } from '@/features/moderation/rejection';
import { useTheme } from '@/theme';
import type { CreateListingInput, ListingDetail } from './api';
import { LISTING_KIND_ICON } from './kind';

const CONTACT_ICON = { PHONE: Phone, WHATSAPP: MessageCircle, EMAIL: Mail } as const;

interface Errors {
  photos?: string;
  title?: string;
  condition?: string;
  price?: string;
  location?: string;
  phone?: string;
}

/**
 * İlan ver / düzenle formu — Sahibi: Üye 7 · Tasarım: design/make/src/kampus/Ads.tsx → AdForm
 * Tür (yalnızca yeni ilanda), fotoğraflar, başlık, açıklama, türe göre fiyat / kira payı / durum /
 * aranan kişi / kayıp-bulundu, konum ve iletişim tercihi. Kurallar sunucuyla aynıdır.
 * Ev arkadaşı ilanı öğrenciye özeldir: personel yalnızca eşya ve kayıp eşya ilanı verir.
 */
export function ListingForm({
  initial,
  initialKind = 'ITEM',
  saving,
  error,
  onSubmit,
}: {
  initial?: ListingDetail;
  initialKind?: ListingKind;
  saving: boolean;
  /** Kaydetme hatası; küfür/hakaret denetimindense yayınla düğmesinin üstünde asistan balonu çıkar */
  error?: Error | null;
  onSubmit: (input: CreateListingInput) => void;
}) {
  const { t } = useTranslation();
  const { user, hasRole } = useAuth();
  const { colors, spacing, radius } = useTheme();
  const editing = !!initial;
  const kinds: readonly ListingKind[] = hasRole(Role.STUDENT)
    ? LISTING_KINDS
    : LISTING_KINDS.filter((value) => value !== 'ROOMMATE');
  const [kind, setKind] = useState<ListingKind>(
    initial?.kind ?? (kinds.includes(initialKind) ? initialKind : 'ITEM'),
  );
  const [photos, setPhotos] = useState<string[]>(initial?.photos ?? []);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const rejection = contentRejection(error);
  // Başlık ya da açıklama değişince asistanın uyarısı kalkar (sonraki gönderişte yeniden denetlenir)
  const [dismissed, setDismissed] = useState<unknown>(null);
  const notice = rejection && error !== dismissed ? rejection.message : undefined;
  const dismissNotice = () => {
    if (notice) setDismissed(error);
  };
  const [price, setPrice] = useState(kurusToTlInput(initial?.priceKurus ?? null));
  const [condition, setCondition] = useState<ItemCondition | null>(initial?.condition ?? null);
  const [roommateGender, setRoommateGender] = useState<RoommateGender>(
    initial?.roommateGender ?? 'ANY',
  );
  const [lostType, setLostType] = useState<LostType>(initial?.lostType ?? 'LOST');
  const [location, setLocation] = useState(initial?.location ?? '');
  const [contactMethod, setContactMethod] = useState<ContactMethod>(
    initial?.contact?.method ?? 'WHATSAPP',
  );
  // Yazarken maske: yalnızca rakam, en fazla 11 hane (0532 418 27 64)
  const [phone, setPhone] = useState(formatTrMobileInput(initial?.contact?.phone ?? ''));
  const [errors, setErrors] = useState<Errors>({});
  const [shake, setShake] = useState(0);
  const onPhotos = useCallback((urls: string[]) => setPhotos(urls), []);

  const submit = () => {
    const priceKurus = parseTlToKurus(price, kind === 'ITEM');
    const next: Errors = {
      photos:
        kind === 'ITEM' && photos.length < LISTING_RULES.ITEM_PHOTOS_MIN
          ? t('listings.form.errors.photos')
          : undefined,
      title:
        title.trim().length < LISTING_RULES.TITLE_MIN
          ? t('listings.form.errors.title', { min: LISTING_RULES.TITLE_MIN })
          : undefined,
      condition: kind === 'ITEM' && !condition ? t('listings.form.errors.condition') : undefined,
      price:
        kind === 'ITEM' && priceKurus === null
          ? t('listings.form.errors.price')
          : kind === 'ROOMMATE' && priceKurus === null
            ? t('listings.form.errors.rent')
            : undefined,
      location:
        location.trim().length < LISTING_RULES.LOCATION_MIN
          ? t('listings.form.errors.location')
          : undefined,
      phone:
        contactMethod !== 'EMAIL' && !normalizeTrMobile(phone)
          ? t('listings.form.errors.phone')
          : undefined,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      setShake((s) => s + 1);
      return;
    }
    onSubmit({
      kind,
      title: title.trim(),
      description: description.trim(),
      priceKurus: kind === 'LOST' ? null : priceKurus,
      condition: kind === 'ITEM' ? condition : null,
      roommateGender: kind === 'ROOMMATE' ? roommateGender : null,
      lostType: kind === 'LOST' ? lostType : null,
      location: location.trim(),
      photos,
      contactMethod,
      contactPhone: contactMethod === 'EMAIL' ? null : phone.trim(),
    });
  };

  const contactValue = (method: ContactMethod) =>
    method === 'EMAIL' ? (user?.email ?? '') : phone.trim() || t('listings.form.phonePlaceholder');

  return (
    <FormScreen
      title={editing ? t('listings.form.editTitle') : t('listings.form.createTitle')}
      footer={
        <View style={{ gap: spacing.md }}>
          {notice ? <ModerationNotice message={notice} /> : null}
          <Button
            fullWidth
            label={editing ? t('listings.form.saveChanges') : t('listings.form.publish')}
            loading={saving}
            disabled={uploading}
            onPress={submit}
          />
        </View>
      }
    >
      <View style={{ gap: spacing.xl, paddingTop: spacing.md }}>
        {error && !rejection ? <Banner message={error.message} /> : null}
        {uploading ? <Banner tone="primary" message={t('listings.form.errors.uploading')} /> : null}

        {editing ? null : (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="label">{t('listings.form.kind')}</AppText>
            <View style={[styles.row, { gap: spacing.sm }]}>
              {kinds.map((value) => {
                const Icon = LISTING_KIND_ICON[value];
                const selected = kind === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setKind(value)}
                    style={[
                      styles.kind,
                      {
                        borderRadius: radius.lg,
                        gap: spacing.xs,
                        backgroundColor: selected ? colors.secondaryContainer : 'transparent',
                        borderColor: selected ? colors.secondaryContainer : colors.outline,
                      },
                    ]}
                  >
                    <Icon
                      size={22}
                      color={selected ? colors.onSecondaryContainer : colors.textMuted}
                    />
                    <AppText
                      variant="small"
                      style={{ color: selected ? colors.onSecondaryContainer : colors.textMuted }}
                    >
                      {t(`listings.kinds.${value}`)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        <PhotoUploader
          value={photos}
          onChange={onPhotos}
          onBusyChange={setUploading}
          purpose="LISTING"
          max={LISTING_RULES.PHOTOS_MAX}
          error={errors.photos}
        />

        <TextField
          label={t('listings.form.title')}
          placeholder={t('listings.form.titlePlaceholder')}
          value={title}
          onChangeText={(text) => {
            setTitle(text);
            dismissNotice();
          }}
          error={errors.title}
          shakeKey={shake}
          maxLength={LISTING_RULES.TITLE_MAX}
        />
        <TextField
          label={t('listings.form.description')}
          placeholder={t('listings.form.descriptionPlaceholder')}
          value={description}
          onChangeText={(text) => {
            setDescription(text);
            dismissNotice();
          }}
          multiline
          maxLength={LISTING_RULES.DESCRIPTION_MAX}
          helper={`${description.length} / ${LISTING_RULES.DESCRIPTION_MAX}`}
        />

        {kind === 'ITEM' ? (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="label">{t('listings.form.condition')}</AppText>
            <View style={[styles.wrap, { gap: spacing.sm }]}>
              {ITEM_CONDITIONS.map((value) => (
                <Chip
                  key={value}
                  label={t(`listings.conditions.${value}`)}
                  selected={condition === value}
                  onPress={() => setCondition(value)}
                />
              ))}
            </View>
            {errors.condition ? <ErrorText text={errors.condition} /> : null}
          </View>
        ) : null}

        {kind === 'ROOMMATE' ? (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="label">{t('listings.form.roommateGender')}</AppText>
            <Segmented
              items={ROOMMATE_GENDERS.map(
                (value) => [value, t(`listings.roommateGenders.${value}`)] as const,
              )}
              value={roommateGender}
              onChange={setRoommateGender}
            />
          </View>
        ) : null}

        {kind === 'LOST' ? (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="label">{t('listings.form.lostType')}</AppText>
            <Segmented
              items={LOST_TYPES.map((value) => [value, t(`listings.lostTypes.${value}`)] as const)}
              value={lostType}
              onChange={setLostType}
            />
          </View>
        ) : null}

        {kind !== 'LOST' ? (
          <TextField
            label={kind === 'ROOMMATE' ? t('listings.form.rent') : t('listings.form.price')}
            placeholder={kind === 'ITEM' ? t('listings.form.pricePlaceholder') : undefined}
            keyboardType="decimal-pad"
            value={price}
            onChangeText={setPrice}
            error={errors.price}
            shakeKey={shake}
            trailing={
              <AppText variant="label" muted>
                TL
              </AppText>
            }
            maxLength={12}
          />
        ) : null}

        <TextField
          label={t('listings.form.location')}
          placeholder={t('listings.form.locationPlaceholder')}
          value={location}
          onChangeText={setLocation}
          error={errors.location}
          shakeKey={shake}
          maxLength={LISTING_RULES.LOCATION_MAX}
        />

        <View style={{ gap: spacing.sm }}>
          <AppText variant="label">{t('listings.form.contact')}</AppText>
          <View
            accessibilityRole="radiogroup"
            style={[
              styles.group,
              {
                borderRadius: radius.lg,
                borderColor: colors.border,
                backgroundColor: colors.surface,
              },
            ]}
          >
            {CONTACT_METHODS.map((method, i) => {
              const Icon = CONTACT_ICON[method];
              return (
                <Pressable
                  key={method}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: contactMethod === method }}
                  onPress={() => setContactMethod(method)}
                  style={({ pressed }) => [
                    styles.row,
                    styles.option,
                    {
                      gap: spacing.md,
                      paddingHorizontal: spacing.lg,
                      backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
                      borderBottomColor: colors.border,
                      borderBottomWidth:
                        i < CONTACT_METHODS.length - 1 ? StyleSheet.hairlineWidth : 0,
                    },
                  ]}
                >
                  <Icon size={20} color={colors.textMuted} />
                  <View style={styles.flex}>
                    <AppText>{t(`listings.form.contactLabels.${method}`)}</AppText>
                    <AppText variant="caption" muted numberOfLines={1}>
                      {contactValue(method)}
                    </AppText>
                  </View>
                  <RadioMark selected={contactMethod === method} />
                </Pressable>
              );
            })}
          </View>
          <AppText variant="caption" muted>
            {t('listings.form.contactHint')}
          </AppText>
        </View>

        {contactMethod !== 'EMAIL' ? (
          <TextField
            label={t('listings.form.phone')}
            placeholder={t('listings.form.phonePlaceholder')}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={(text) => {
              const next = formatTrMobileInput(text);
              setPhone(next);
              // 11 hane yazılınca hemen söyle: 0500 000 00 00 gibi uydurma numara kabul edilmez
              const complete = next.replace(/\D/g, '').length === 11;
              setErrors((e) => ({
                ...e,
                phone:
                  complete && !normalizeTrMobile(next)
                    ? t('listings.form.errors.phone')
                    : undefined,
              }));
            }}
            error={errors.phone}
            shakeKey={shake}
            maxLength={20}
          />
        ) : null}
      </View>
    </FormScreen>
  );
}

function ErrorText({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <AppText variant="caption" style={{ color: colors.danger }}>
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  flex: { flex: 1, minWidth: 0 },
  kind: {
    flex: 1,
    height: 76,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: { borderWidth: 1, overflow: 'hidden' },
  option: { minHeight: 56, paddingVertical: 8 },
});
