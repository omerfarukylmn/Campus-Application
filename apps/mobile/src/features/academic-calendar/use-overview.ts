import { academicOverview, istanbulToday } from '@kampus/shared';
import { useMemo } from 'react';
import { type AcademicEvent, useAcademicCalendar } from './api';

/**
 * Takvim ve bugünkü özeti (hafta, ilerleme, sayaçlar). Hesap packages/shared → academicOverview;
 * gün değişince ekran yeniden çizildiğinde istek atmadan güncellenir.
 */
export function useAcademicOverview(year?: string) {
  const query = useAcademicCalendar(year);
  const today = istanbulToday();
  const overview = useMemo(
    () => (query.data ? academicOverview<AcademicEvent>(query.data.events, today) : null),
    [query.data, today],
  );
  return { query, overview, today };
}
