import { formatDateTr } from '@kampus/shared';

/** Etkinlik zamanlarının ekrandaki biçimi (İstanbul saati) — Sahibi: Üye 3 */
const time = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Istanbul',
  hour: '2-digit',
  minute: '2-digit',
});

export const formatTimeTr = (iso: string) => time.format(new Date(iso));

/** "22 Kas 2026, 19:00" */
export const formatEventWhen = (iso: string) => `${formatDateTr(iso)}, ${formatTimeTr(iso)}`;

/** Aynı günse "19:00–22:00", değilse "22 Kas 2026, 19:00 – 23 Kas 2026, 10:00" */
export function formatEventSpan(startsAt: string, endsAt: string): string {
  if (formatDateTr(startsAt) === formatDateTr(endsAt)) {
    return `${formatTimeTr(startsAt)}–${formatTimeTr(endsAt)}`;
  }
  return `${formatEventWhen(startsAt)} – ${formatEventWhen(endsAt)}`;
}

/** Süre: { hours: 2 } veya { minutes: 45 } (yarım saate yuvarlanır) */
export function durationOf(
  startsAt: string,
  endsAt: string,
): { key: 'hours' | 'minutes'; count: number } {
  const minutes = Math.round((Date.parse(endsAt) - Date.parse(startsAt)) / 60_000);
  if (minutes < 60) return { key: 'minutes', count: minutes };
  return { key: 'hours', count: Math.round((minutes / 60) * 2) / 2 };
}

/** Google Takvim'de "etkinlik ekle" sayfası (telefonda takvim uygulaması veya tarayıcı açılır) */
export function calendarUrl(event: {
  title: string;
  startsAt: string;
  endsAt: string;
  location: string;
  description: string;
}): string {
  const stamp = (iso: string) =>
    new Date(iso)
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');
  const params = [
    ['action', 'TEMPLATE'],
    ['text', event.title],
    ['dates', `${stamp(event.startsAt)}/${stamp(event.endsAt)}`],
    ['location', event.location],
    ['details', event.description.slice(0, 500)],
  ]
    .map(([key, value]) => `${key}=${encodeURIComponent(value ?? '')}`)
    .join('&');
  return `https://calendar.google.com/calendar/render?${params}`;
}

const day = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** İstanbul takvimine göre "2026-11-22" */
export const istanbulDate = (date: Date) => day.format(date);

/** Kısa zaman: "Bugün 19:00", "Yarın 14:00", "22 Kas 19:00" */
export function formatEventShort(
  iso: string,
  labels: { today: string; tomorrow: string },
  now = new Date(),
): string {
  const date = istanbulDate(new Date(iso));
  const prefix =
    date === istanbulDate(now)
      ? labels.today
      : date === istanbulDate(new Date(now.getTime() + 86_400_000))
        ? labels.tomorrow
        : formatDateTr(iso).split(' ').slice(0, 2).join(' ');
  return `${prefix} ${formatTimeTr(iso)}`;
}

/** Formdaki tarih + saat (İstanbul) → ISO: ("2026-11-22", "19:00") */
export const toIso = (date: string, time: string) =>
  new Date(`${date}T${time}:00+03:00`).toISOString();
