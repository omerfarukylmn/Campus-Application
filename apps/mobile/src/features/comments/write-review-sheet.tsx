import { COMMENT_RULES, COMMENT_TAGS, RATING_OPTIONAL_TARGETS } from '@kampus/shared';
import { Star } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, Chip, Sheet, TextField, useSnackbar } from '@/components/ui';
import { ModerationNotice } from '@/features/moderation/moderation-notice';
import { contentRejection } from '@/features/moderation/rejection';
import { useTheme } from '@/theme';
import { type Comment, type CommentTargetRef, useSaveComment } from './api';

interface Errors {
  rating?: string;
  body?: string;
}

/**
 * "Yorum yaz" / "Yorumunu düzenle" alt sayfası — Tasarım: design/make/src/kampus/m3.tsx → WriteReviewSheet
 * Yıldız seçimi, "Neleri beğendin?" etiketleri ve metin. Etkinlikte puan isteğe bağlıdır;
 * puansız yorumda metin zorunludur (kurallar packages/shared → COMMENT_RULES).
 */
export function WriteReviewSheet({
  visible,
  onClose,
  target,
  existing,
  initialRating,
}: {
  visible: boolean;
  onClose: () => void;
  target: CommentTargetRef;
  /** Verilirse düzenleme: alanlar dolu gelir */
  existing?: Comment | null;
  /** Önceden seçili yıldız (ör. "Bu yemeği puanla" kartından); düzenlemede de geçerli */
  initialRating?: number;
}) {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const snackbar = useSnackbar();
  const save = useSaveComment(target);
  const ratingOptional = RATING_OPTIONAL_TARGETS.includes(target.type);
  const [rating, setRating] = useState(initialRating ?? existing?.rating ?? 0);
  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const [body, setBody] = useState(existing?.body ?? '');
  const [errors, setErrors] = useState<Errors>({});
  /** Küfür/hakaret denetiminin uyarısı (sunucudan) */
  const [notice, setNotice] = useState<string>();
  const [shake, setShake] = useState(0);
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    // Her açılışta form yazılı yorumdan (ya da boş) yeniden başlar
    setPrevVisible(visible);
    if (visible) {
      setRating(initialRating ?? existing?.rating ?? 0);
      setTags(existing?.tags ?? []);
      setBody(existing?.body ?? '');
      setErrors({});
      setNotice(undefined);
    }
  }

  const words = t('comments.form.ratingWords', { returnObjects: true }) as string[];
  const toggleTag = (tag: string) =>
    setTags((current) =>
      current.includes(tag) ? current.filter((x) => x !== tag) : [...current, tag],
    );

  const submit = () => {
    const next: Errors = {};
    if (!rating && !ratingOptional) next.rating = t('comments.form.errors.rating');
    if (!rating && body.trim().length < COMMENT_RULES.BODY_MIN) {
      next.body = t('comments.form.errors.body');
    }
    setErrors(next);
    if (next.rating || next.body) {
      setShake((n) => n + 1);
      return;
    }
    save.mutate(
      { id: existing?.id, input: { rating: rating || null, body: body.trim(), tags } },
      {
        onSuccess: () => {
          onClose();
          snackbar.show(t(existing ? 'comments.toast.updated' : 'comments.toast.created'));
        },
        onError: (error) => {
          const rejection = contentRejection(error);
          if (rejection) {
            setNotice(rejection.message);
            setShake((n) => n + 1);
          } else {
            snackbar.show(error.message);
          }
        },
      },
    );
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t(existing ? 'comments.form.editTitle' : 'comments.form.title')}
      footer={
        <View style={{ gap: spacing.md }}>
          {notice ? <ModerationNotice message={notice} /> : null}
          <Button
            fullWidth
            label={t(existing ? 'comments.form.save' : 'comments.form.submit')}
            loading={save.isPending}
            onPress={submit}
          />
        </View>
      }
    >
      <View style={[styles.center, { gap: spacing.xs }]}>
        <View accessibilityRole="radiogroup" style={styles.row}>
          {[1, 2, 3, 4, 5].map((n) => {
            const on = n <= rating;
            return (
              <Pressable
                key={n}
                accessibilityRole="radio"
                accessibilityLabel={t('comments.starsLabel', { count: n })}
                accessibilityState={{ selected: n === rating }}
                // Etkinlikte aynı yıldıza tekrar dokununca puan kaldırılır
                onPress={() => {
                  setRating(ratingOptional && n === rating ? 0 : n);
                  setErrors({});
                }}
                style={styles.star}
              >
                <Star
                  size={32}
                  color={on ? colors.warning : errors.rating ? colors.danger : colors.outline}
                  fill={on ? colors.warning : 'transparent'}
                />
              </Pressable>
            );
          })}
        </View>
        <AppText
          variant="caption"
          muted={!errors.rating}
          style={errors.rating ? { color: colors.danger } : undefined}
        >
          {errors.rating ??
            (rating
              ? words[rating]
              : t(ratingOptional ? 'comments.form.ratingOptional' : 'comments.form.ratingHint'))}
        </AppText>
      </View>

      <AppText variant="label" style={{ marginTop: spacing.lg }}>
        {t('comments.form.tagsTitle')}
      </AppText>
      <View style={[styles.wrap, { columnGap: spacing.sm, marginTop: spacing.xs }]}>
        {COMMENT_TAGS[target.type].map((tag) => (
          <Chip
            key={tag}
            label={t(`comments.tags.${tag}`)}
            selected={tags.includes(tag)}
            onPress={() => toggleTag(tag)}
          />
        ))}
      </View>

      <View style={{ marginTop: spacing.md }}>
        <TextField
          label={t(ratingOptional ? 'comments.form.question' : 'comments.form.body')}
          placeholder={t('comments.form.bodyPlaceholder')}
          value={body}
          onChangeText={(text) => {
            setBody(text);
            if (errors.body) setErrors((e) => ({ ...e, body: undefined }));
            setNotice(undefined);
          }}
          multiline
          maxLength={COMMENT_RULES.BODY_MAX}
          error={errors.body}
          shakeKey={shake}
          helper={t('comments.form.counter', {
            count: body.length,
            max: COMMENT_RULES.BODY_MAX,
          })}
        />
      </View>
      <AppText variant="caption" muted style={{ marginTop: spacing.lg }}>
        {t('comments.form.rules')}
      </AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  row: { flexDirection: 'row' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  star: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
