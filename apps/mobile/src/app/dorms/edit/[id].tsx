import {
  DORM_AMENITIES,
  DORM_RULES,
  type DormAmenity,
  formatDateTr,
  formatTrPhoneInput,
  isDormAmenity,
  kurusToTlInput,
  normalizeTrPhone,
  parseTlToKurus,
} from '@kampus/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import {
  AppText,
  Banner,
  Button,
  Card,
  Checkbox,
  Chip,
  ErrorState,
  FormScreen,
  IconButton,
  Segmented,
  Skeleton,
  TextField,
  useSnackbar,
} from '@/components/ui';
import {
  type DormManage,
  type DormSnapshot,
  useDormManage,
  useSubmitDormRevision,
} from '@/features/dorms/api';
import { DORM_AMENITY_ICON } from '@/features/dorms/amenity';
import { useTheme } from '@/theme';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL = /^https?:\/\/\S+\.\S+$/;

type Vacancy = 'unknown' | 'yes' | 'no';

interface RoomDraft {
  key: string;
  name: string;
  description: string;
  capacity: string;
  price: string;
  available: boolean | null;
}

interface RoomErrors {
  name?: string;
  capacity?: string;
  price?: string;
}

let nextKey = 0;
const newKey = () => `r${(nextKey += 1)}`;

const toDraft = (room: DormSnapshot['rooms'][number]): RoomDraft => ({
  key: newKey(),
  name: room.name,
  description: room.description,
  capacity: room.capacity ? String(room.capacity) : '',
  price: kurusToTlInput(room.priceKurus),
  available: room.isAvailable,
});

/**
 * Yurt yetkilisinin güncelleme ekranı — Sahibi: Üye 6
 * Bilgiler, imkânlar, oda tipleri ve fiyatlar onaya gider; onaylanınca uygulamada görünür.
 * Bekleyen talep varsa form onun bilgileriyle açılır (yeniden gönderilirse onun yerine geçer).
 */
export default function EditDormScreen() {
  const { t } = useTranslation();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { spacing } = useTheme();
  const query = useDormManage(id);

  if (query.isPending || query.isError) {
    return (
      <FormScreen title={t('dorms.edit.title')}>
        {query.isError ? (
          <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
        ) : (
          <View style={{ gap: spacing.lg, paddingTop: spacing.lg }}>
            <Skeleton height={64} />
            <Skeleton height={120} />
            <Skeleton height={48} />
            <Skeleton height={48} />
          </View>
        )}
      </FormScreen>
    );
  }
  return <EditForm manage={query.data} />;
}

function EditForm({ manage }: { manage: DormManage }) {
  const { t } = useTranslation();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { spacing } = useTheme();
  const submit = useSubmitDormRevision(manage.id);
  const latest = manage.latestRevision;
  const start = latest?.status === 'PENDING' ? latest.changes : manage.current;
  const kyk = manage.type === 'KYK';

  const [vacancy, setVacancy] = useState<Vacancy>(
    start.hasVacancy === null ? 'unknown' : start.hasVacancy ? 'yes' : 'no',
  );
  const [description, setDescription] = useState(start.description);
  // Yazarken maske: yalnızca rakam; 0424 237 00 00, 0532 418 27 64 ya da 444 12 34
  const [phone, setPhone] = useState(formatTrPhoneInput(start.phone ?? ''));
  const [email, setEmail] = useState(start.email ?? '');
  const [website, setWebsite] = useState(start.website ?? '');
  const [priceNote, setPriceNote] = useState(start.priceNote ?? '');
  const [amenities, setAmenities] = useState<DormAmenity[]>(start.amenities.filter(isDormAmenity));
  const [rooms, setRooms] = useState<RoomDraft[]>(start.rooms.map(toDraft));
  const [errors, setErrors] = useState<{ phone?: string; email?: string; website?: string }>({});
  const [roomErrors, setRoomErrors] = useState<Record<string, RoomErrors>>({});

  const toggleAmenity = (amenity: DormAmenity) =>
    setAmenities((list) =>
      list.includes(amenity) ? list.filter((a) => a !== amenity) : [...list, amenity],
    );
  const updateRoom = (key: string, patch: Partial<RoomDraft>) =>
    setRooms((list) => list.map((room) => (room.key === key ? { ...room, ...patch } : room)));

  const send = () => {
    const nextErrors = {
      phone: phone.trim() && !normalizeTrPhone(phone) ? t('dorms.edit.errors.phone') : undefined,
      email: email.trim() && !EMAIL.test(email.trim()) ? t('dorms.edit.errors.email') : undefined,
      website:
        website.trim() && !URL.test(website.trim()) ? t('dorms.edit.errors.website') : undefined,
    };
    const nextRoomErrors: Record<string, RoomErrors> = {};
    for (const room of rooms) {
      const capacity = room.capacity.trim() ? Number(room.capacity) : null;
      const roomError: RoomErrors = {
        name: room.name.trim() ? undefined : t('dorms.edit.errors.roomName'),
        capacity:
          capacity !== null && !(Number.isInteger(capacity) && capacity >= 1 && capacity <= 12)
            ? t('dorms.edit.errors.roomCapacity')
            : undefined,
        price:
          !kyk && room.price.trim() && parseTlToKurus(room.price) === null
            ? t('dorms.edit.errors.roomPrice')
            : undefined,
      };
      if (roomError.name || roomError.capacity || roomError.price) {
        nextRoomErrors[room.key] = roomError;
      }
    }
    setErrors(nextErrors);
    setRoomErrors(nextRoomErrors);
    if (nextErrors.phone || nextErrors.email || nextErrors.website) return;
    if (Object.keys(nextRoomErrors).length > 0) return;

    submit.mutate(
      {
        description: description.trim(),
        phone: phone.trim() || null,
        email: email.trim() || null,
        website: website.trim() || null,
        priceNote: priceNote.trim() || null,
        hasVacancy: vacancy === 'unknown' ? null : vacancy === 'yes',
        amenities,
        rooms: rooms.map((room) => ({
          name: room.name.trim(),
          description: room.description.trim(),
          capacity: room.capacity.trim() ? Number(room.capacity) : null,
          priceKurus: kyk ? null : parseTlToKurus(room.price),
          isAvailable: room.available,
        })),
      },
      {
        onSuccess: () => {
          snackbar.show(t('dorms.edit.sent'));
          router.back();
        },
      },
    );
  };

  return (
    <FormScreen
      title={t('dorms.edit.title')}
      footer={
        <Button
          fullWidth
          label={t('dorms.edit.submit')}
          loading={submit.isPending}
          onPress={send}
        />
      }
    >
      <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="heading">{manage.name}</AppText>
          <AppText variant="caption" muted>
            {t('dorms.edit.intro')}
          </AppText>
        </View>
        {latest?.status === 'PENDING' ? (
          <Banner
            tone="warning"
            message={t('dorms.edit.pending', { date: formatDateTr(latest.createdAt) })}
          />
        ) : latest?.status === 'REJECTED' ? (
          <Banner
            tone="danger"
            message={t('dorms.edit.rejected', { reason: latest.rejectReason ?? '' })}
          />
        ) : latest?.status === 'APPROVED' && latest.reviewedAt ? (
          <Banner
            tone="success"
            message={t('dorms.edit.approved', { date: formatDateTr(latest.reviewedAt) })}
          />
        ) : null}
        {submit.isError ? <Banner message={submit.error.message} /> : null}

        <View style={{ gap: spacing.sm }}>
          <AppText variant="label">{t('dorms.edit.vacancy')}</AppText>
          <Segmented
            items={[
              ['unknown', t('dorms.edit.vacancyUnknown')],
              ['yes', t('dorms.edit.vacancyYes')],
              ['no', t('dorms.edit.vacancyNo')],
            ]}
            value={vacancy}
            onChange={setVacancy}
          />
        </View>

        <View style={{ gap: spacing.md }}>
          <AppText variant="label">{t('dorms.edit.rooms')}</AppText>
          {kyk || rooms.length === 0 ? (
            <AppText variant="caption" muted>
              {kyk ? t('dorms.edit.roomsKyk') : t('dorms.edit.roomsEmpty')}
            </AppText>
          ) : null}
          {rooms.map((room) => (
            <RoomEditor
              key={room.key}
              room={room}
              kyk={kyk}
              errors={roomErrors[room.key]}
              onChange={(patch) => updateRoom(room.key, patch)}
              onRemove={() => setRooms((list) => list.filter((r) => r.key !== room.key))}
            />
          ))}
          {rooms.length < DORM_RULES.ROOMS_MAX ? (
            <Button
              variant="tonal"
              icon={Plus}
              label={t('dorms.edit.addRoom')}
              onPress={() =>
                setRooms((list) => [
                  ...list,
                  {
                    key: newKey(),
                    name: '',
                    description: '',
                    capacity: '',
                    price: '',
                    available: null,
                  },
                ])
              }
            />
          ) : null}
        </View>

        <TextField
          label={t('dorms.edit.priceNote')}
          placeholder={t('dorms.edit.priceNotePlaceholder')}
          value={priceNote}
          onChangeText={setPriceNote}
          maxLength={DORM_RULES.PRICE_NOTE_MAX}
        />

        <View style={{ gap: spacing.sm }}>
          <AppText variant="label">{t('dorms.edit.amenities')}</AppText>
          <View style={[styles.wrap, { gap: spacing.sm }]}>
            {DORM_AMENITIES.map((amenity) => (
              <Chip
                key={amenity}
                icon={DORM_AMENITY_ICON[amenity]}
                label={t(`dorms.amenities.${amenity}`)}
                selected={amenities.includes(amenity)}
                onPress={() => toggleAmenity(amenity)}
              />
            ))}
          </View>
        </View>

        <TextField
          label={t('dorms.edit.description')}
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={DORM_RULES.DESCRIPTION_MAX}
        />
        <TextField
          label={t('dorms.edit.phone')}
          placeholder={t('dorms.edit.phonePlaceholder')}
          keyboardType="phone-pad"
          value={phone}
          onChangeText={(text) => setPhone(formatTrPhoneInput(text))}
          error={errors.phone}
          maxLength={20}
        />
        <TextField
          label={t('dorms.edit.email')}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          maxLength={120}
        />
        <TextField
          label={t('dorms.edit.website')}
          placeholder={t('dorms.edit.websitePlaceholder')}
          keyboardType="url"
          autoCapitalize="none"
          value={website}
          onChangeText={setWebsite}
          error={errors.website}
          maxLength={200}
        />
        <AppText variant="caption" muted>
          {t('dorms.edit.photosNote')}
        </AppText>
      </View>
    </FormScreen>
  );
}

function RoomEditor({
  room,
  kyk,
  errors,
  onChange,
  onRemove,
}: {
  room: RoomDraft;
  kyk: boolean;
  errors?: RoomErrors;
  onChange: (patch: Partial<RoomDraft>) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={[styles.row, { gap: spacing.sm, alignItems: 'flex-end' }]}>
        <View style={styles.flex}>
          <TextField
            label={t('dorms.edit.roomName')}
            placeholder={t('dorms.edit.roomNamePlaceholder')}
            value={room.name}
            onChangeText={(name) => onChange({ name })}
            error={errors?.name}
            maxLength={DORM_RULES.ROOM_NAME_MAX}
          />
        </View>
        <IconButton icon={Trash2} label={t('dorms.edit.removeRoom')} onPress={onRemove} />
      </View>
      <TextField
        label={t('dorms.edit.roomDescription')}
        value={room.description}
        onChangeText={(description) => onChange({ description })}
        maxLength={DORM_RULES.ROOM_DESCRIPTION_MAX}
      />
      <View style={[styles.row, { gap: spacing.sm, alignItems: 'flex-start' }]}>
        <View style={styles.capacity}>
          <TextField
            label={t('dorms.edit.roomCapacity')}
            keyboardType="number-pad"
            value={room.capacity}
            onChangeText={(capacity) => onChange({ capacity })}
            error={errors?.capacity}
            maxLength={2}
          />
        </View>
        {kyk ? null : (
          <View style={styles.flex}>
            <TextField
              label={t('dorms.edit.roomPrice')}
              keyboardType="decimal-pad"
              value={room.price}
              onChangeText={(price) => onChange({ price })}
              error={errors?.price}
              maxLength={10}
            />
          </View>
        )}
      </View>
      <Checkbox checked={room.available === true} onChange={(available) => onChange({ available })}>
        <AppText>{t('dorms.edit.roomAvailable')}</AppText>
      </Checkbox>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  capacity: { width: 96 },
});
