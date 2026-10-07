import { formatDateTr } from '@kampus/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const istanbulDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const dayNumber = (date: Date) => Date.parse(`${istanbulDay.format(date)}T00:00:00Z`) / 86_400_000;

/**
 * Siteden okunan duyurunun günü: "Bugün", "Dün" ya da "2 Eki 2026". Sitelerde saat yazmadığı için
 * "3 saat önce" gibi göreli saat gösterilmez. Ekran açıldığı an sabitlenir (React Compiler saflık kuralı).
 */
export function useWebDay(): (iso: string) => string {
  const { t } = useTranslation();
  const [today] = useState(() => dayNumber(new Date()));
  return (iso: string) => {
    const diff = today - dayNumber(new Date(iso));
    if (diff === 0) return t('announcements.today');
    if (diff === 1) return t('announcements.yesterday');
    return formatDateTr(iso);
  };
}
