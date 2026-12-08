/**
 * Akademik takvim kuralları ve hesaplamaları — Sahibi: Üye 1
 * Değerler apps/api/prisma/schema/academic-calendar.prisma içindeki enum'larla birebir aynıdır.
 * academicOverview() hem API'de (hatırlatma) hem mobilde (anasayfa kartı, takvim ekranı) kullanılır;
 * "bugün" İstanbul takvimine göre alınır, ekran gün değişince istek atmadan güncellenir.
 */
import type { IsoDate } from './menu.js';

export const ACADEMIC_EVENT_KINDS = [
  'TERM',
  'REGISTRATION',
  'ADD_DROP',
  'MIDTERM',
  'MAKEUP',
  'FINAL',
  'RESIT',
  'SINGLE_COURSE',
  'HOLIDAY',
  'OTHER',
] as const;
export type AcademicEventKind = (typeof ACADEMIC_EVENT_KINDS)[number];

export const ACADEMIC_TERMS = ['FALL', 'SPRING', 'SUMMER'] as const;
export type AcademicTerm = (typeof ACADEMIC_TERMS)[number];

/** "Sıradaki sınav" sayacına giren türler */
export const ACADEMIC_EXAM_KINDS: readonly AcademicEventKind[] = [
  'MIDTERM',
  'MAKEUP',
  'FINAL',
  'RESIT',
  'SINGLE_COURSE',
];

/**
 * Bir gün önce telefona hatırlatma giden türler. Günleri bölümlerin belirlediği (tahmini) kayıtlara
 * hatırlatma gitmez; yanlış güne alarm kurmuş olmayalım.
 */
export const ACADEMIC_REMINDER_KINDS: readonly AcademicEventKind[] = [
  'TERM',
  'REGISTRATION',
  'ADD_DROP',
  'FINAL',
  'RESIT',
  'SINGLE_COURSE',
];

export const ACADEMIC_CALENDAR_RULES = {
  TITLE_MIN: 3,
  TITLE_MAX: 80,
  NOTE_MAX: 200,
  /** "2026-2027" */
  YEAR_PATTERN: /^(\d{4})-(\d{4})$/,
  /** Hatırlatmanın gönderildiği İstanbul saati (başlangıçtan bir gün önce) */
  REMIND_AT: '10:00',
} as const;

/** Hesaplamanın ihtiyaç duyduğu alanlar (API DTO'su da mobil tip de bunu karşılar) */
export interface AcademicEventLike {
  kind: AcademicEventKind;
  term: AcademicTerm | null;
  title: string;
  startDate: IsoDate;
  endDate: IsoDate;
  estimated: boolean;
}

const DAY = 86_400_000;
/** İstanbul UTC+3 (2016'dan beri yaz saati yok) */
const ISTANBUL_OFFSET = 3 * 60 * 60 * 1000;

const toTime = (ymd: IsoDate) => Date.parse(`${ymd}T00:00:00Z`);

/** Anın İstanbul'daki takvim günü: "2026-12-06" */
export function istanbulToday(now: Date = new Date()): IsoDate {
  return new Date(now.getTime() + ISTANBUL_OFFSET).toISOString().slice(0, 10);
}

/** İki gün arasındaki fark (gün): daysBetween('2026-12-05', '2026-12-14') → 9 */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toTime(to) - toTime(from)) / DAY);
}

/** "2026-2027" → güz başlangıcına göre o anki akademik yıl (Ağustos sonrası yeni yıl) */
export function academicYearOf(today: IsoDate): string {
  const [year, month] = today.split('-').map(Number) as [number, number];
  return month >= 8 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

export interface AcademicTermProgress<T extends AcademicEventLike = AcademicEventLike> {
  event: T;
  term: AcademicTerm | null;
  /** 1'den başlar; ders dönemi bittiyse son hafta */
  week: number;
  totalWeeks: number;
  /** 0–1 arası (gün olarak) */
  progress: number;
  /** Derslerin bitmesine kalan gün (bugün dahil değil) */
  daysLeft: number;
}

export interface AcademicCountdown<T extends AcademicEventLike = AcademicEventLike> {
  event: T;
  /** Başlamasına kalan gün; 0 bugün başlıyor ya da sürüyor */
  daysUntil: number;
  /** Şu an sürüyor (başladı, bitmedi) */
  ongoing: boolean;
}

export type AcademicPhase = 'CLASSES' | 'EXAMS' | 'BREAK';

export interface AcademicOverview<T extends AcademicEventLike = AcademicEventLike> {
  today: IsoDate;
  /** Bugün içinde bulunulan ders dönemi; dönem dışında null */
  term: AcademicTermProgress<T> | null;
  /** Bugün sınav haftasıysa EXAMS, ders dönemindeyse CLASSES, ikisi de değilse BREAK */
  phase: AcademicPhase;
  /** Sıradaki (ya da süren) sınav */
  nextExam: AcademicCountdown<T> | null;
  /** Sıradaki resmi tatil */
  nextHoliday: AcademicCountdown<T> | null;
  /** Sıradaki final dönemi */
  nextFinal: AcademicCountdown<T> | null;
  /** Bitmemiş kayıtlar, başlangıca göre sıralı (ders dönemi kayıtları hariç) */
  upcoming: AcademicCountdown<T>[];
}

const byStart = <T extends AcademicEventLike>(a: T, b: T) =>
  a.startDate.localeCompare(b.startDate) || a.endDate.localeCompare(b.endDate);

function countdown<T extends AcademicEventLike>(event: T, today: IsoDate): AcademicCountdown<T> {
  const daysUntil = Math.max(0, daysBetween(today, event.startDate));
  return { event, daysUntil, ongoing: event.startDate <= today && today <= event.endDate };
}

/** Ders dönemi kaydının bugünkü haftası ve ilerlemesi */
export function termProgress<T extends AcademicEventLike>(
  event: T,
  today: IsoDate,
): AcademicTermProgress<T> {
  const length = daysBetween(event.startDate, event.endDate) + 1;
  const elapsed = Math.min(Math.max(daysBetween(event.startDate, today) + 1, 0), length);
  const totalWeeks = Math.ceil(length / 7);
  const week = Math.min(Math.max(Math.floor((elapsed - 1) / 7) + 1, 1), totalWeeks);
  return {
    event,
    term: event.term,
    week,
    totalWeeks,
    // Tamamlanan gün oranı (bugün sayılmaz): 21 Eylül–31 Aralık'ta 5 Aralık → %74
    progress:
      length > 0 ? Math.min(Math.max(daysBetween(event.startDate, today), 0), length) / length : 0,
    daysLeft: Math.max(0, daysBetween(today, event.endDate)),
  };
}

/**
 * Takvimin bugünkü özeti: içinde bulunulan dönem ve hafta, sıradaki sınav, tatil ve final,
 * yaklaşan tarihler. Örnek (6 Aralık 2026): Güz · 11. hafta, %75; mazeret sınavları 8 gün sonra.
 */
export function academicOverview<T extends AcademicEventLike>(
  events: readonly T[],
  today: IsoDate = istanbulToday(),
): AcademicOverview<T> {
  const sorted = [...events].sort(byStart);
  const active = (e: T) => e.endDate >= today;
  const current = sorted.find(
    (e) => e.kind === 'TERM' && e.startDate <= today && today <= e.endDate,
  );
  const nextOf = (kinds: readonly AcademicEventKind[]) => {
    const found = sorted.find((e) => active(e) && kinds.includes(e.kind));
    return found ? countdown(found, today) : null;
  };
  const examNow = sorted.some(
    (e) => (e.kind === 'FINAL' || e.kind === 'RESIT') && e.startDate <= today && today <= e.endDate,
  );

  return {
    today,
    term: current ? termProgress(current, today) : null,
    phase: examNow ? 'EXAMS' : current ? 'CLASSES' : 'BREAK',
    nextExam: nextOf(ACADEMIC_EXAM_KINDS),
    nextHoliday: nextOf(['HOLIDAY']),
    nextFinal: nextOf(['FINAL']),
    upcoming: sorted.filter((e) => active(e) && e.kind !== 'TERM').map((e) => countdown(e, today)),
  };
}

/**
 * Hatırlatma zamanı geldi mi: başlangıçtan bir gün önce saat 10:00'dan (İstanbul) itibaren, başlangıç
 * gününün sonuna kadar. Sunucu o saatte kapalıysa açılınca yine gönderir; başladıktan sonra göndermez.
 */
export function isReminderDue(event: AcademicEventLike, now: Date = new Date()): boolean {
  if (event.estimated || !ACADEMIC_REMINDER_KINDS.includes(event.kind)) return false;
  const today = istanbulToday(now);
  const [hour, minute] = ACADEMIC_CALENDAR_RULES.REMIND_AT.split(':').map(Number) as [
    number,
    number,
  ];
  const local = new Date(now.getTime() + ISTANBUL_OFFSET);
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes();
  const until = daysBetween(today, event.startDate);
  return until === 0 || (until === 1 && minutes >= hour * 60 + minute);
}

const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];
const WEEKDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

const parts = (ymd: IsoDate) => {
  const [year, month, day] = ymd.split('-').map(Number) as [number, number, number];
  return { year, month: MONTHS[month - 1] ?? '', day };
};

/**
 * Takvim tarihleri: "1 Ocak, Cuma" (tek gün), "4–17 Ocak", "28 Aralık – 3 Ocak".
 * withYear: true → "4–17 Ocak 2027"
 */
export function formatDateRangeTr(
  start: IsoDate,
  end: IsoDate = start,
  options: { withYear?: boolean } = {},
): string {
  const a = parts(start);
  const b = parts(end);
  const year = options.withYear ? ` ${b.year}` : '';
  if (start === end) {
    const weekday = WEEKDAYS[new Date(`${start}T00:00:00Z`).getUTCDay()];
    return `${a.day} ${a.month}${year}, ${weekday}`;
  }
  if (a.year === b.year && a.month === b.month) return `${a.day}–${b.day} ${b.month}${year}`;
  const startYear = options.withYear && a.year !== b.year ? ` ${a.year}` : '';
  return `${a.day} ${a.month}${startYear} – ${b.day} ${b.month}${year}`;
}
