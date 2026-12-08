import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { AcademicEventKind, AcademicTerm } from '../../src/generated/prisma/enums.js';

/**
 * Akademik takvim — Sahibi: Üye 1 (gerçek veri; her ortamda yüklenir)
 * Kaynak: Fırat Üniversitesi "2026-2027 Eğitim-Öğretim Yılı Genel Akademik Takvimi" (06.11.2026)
 * https://www.firat.edu.tr/tr/document?file_category_id=66&menu_id=406
 * Tıp ve Diş Hekimliği fakülteleri hariçtir. Ara sınav ve mazeret sınavı günlerini bölümler belirler;
 * takvimdeki hafta bilgisinden hesaplandı ve "tahmini" işaretli.
 * Yıl daha önce yüklendiyse dokunulmaz (yöneticinin düzeltmeleri korunur).
 */
const YEAR = '2026-2027';

interface Row {
  term: AcademicTerm | null;
  kind: AcademicEventKind;
  title: string;
  start: string;
  end?: string;
  estimated?: boolean;
  note?: string;
}

const ROWS: Row[] = [
  // ------------------------------------------------------------------ Güz yarıyılı
  {
    term: 'FALL',
    kind: 'REGISTRATION',
    title: 'Ders kaydı ve harç ödeme',
    start: '2026-09-11',
    end: '2026-09-17',
  },
  {
    term: 'FALL',
    kind: 'REGISTRATION',
    title: 'Danışman onayı',
    start: '2026-09-11',
    end: '2026-09-20',
  },
  {
    term: 'FALL',
    kind: 'TERM',
    title: 'Güz dönemi dersleri',
    start: '2026-09-21',
    end: '2026-12-31',
  },
  {
    term: 'FALL',
    kind: 'ADD_DROP',
    title: 'Ders ekle-bırak',
    start: '2026-09-30',
    end: '2026-10-02',
  },
  { term: 'FALL', kind: 'OTHER', title: 'Ders muafiyeti için son başvuru', start: '2026-10-02' },
  {
    term: 'FALL',
    kind: 'MIDTERM',
    title: 'Ara sınavlar',
    start: '2026-11-09',
    end: '2026-11-29',
    estimated: true,
    note: '8, 9 ve 10. haftalarda; günleri bölümler belirler.',
  },
  {
    term: 'FALL',
    kind: 'MAKEUP',
    title: 'Mazeret sınavları',
    start: '2026-12-14',
    end: '2026-12-27',
    estimated: true,
    note: '13 ve 14. haftalarda; günleri bölümler belirler.',
  },
  { term: 'FALL', kind: 'FINAL', title: 'Final sınavları', start: '2027-01-04', end: '2027-01-17' },
  {
    term: 'FALL',
    kind: 'RESIT',
    title: 'Bütünleme sınavları',
    start: '2027-01-25',
    end: '2027-01-31',
  },
  { term: 'FALL', kind: 'SINGLE_COURSE', title: 'Tek ders sınavı', start: '2027-02-05' },

  // ------------------------------------------------------------------ Bahar yarıyılı
  {
    term: 'SPRING',
    kind: 'REGISTRATION',
    title: 'Ders kaydı ve harç ödeme',
    start: '2027-02-01',
    end: '2027-02-04',
  },
  {
    term: 'SPRING',
    kind: 'REGISTRATION',
    title: 'Danışman onayı',
    start: '2027-02-01',
    end: '2027-02-07',
  },
  {
    term: 'SPRING',
    kind: 'TERM',
    title: 'Bahar dönemi dersleri',
    start: '2027-02-08',
    end: '2027-05-30',
  },
  {
    term: 'SPRING',
    kind: 'ADD_DROP',
    title: 'Ders ekle-bırak',
    start: '2027-02-17',
    end: '2027-02-19',
  },
  {
    term: 'SPRING',
    kind: 'MIDTERM',
    title: 'Ara sınavlar',
    start: '2027-03-29',
    end: '2027-04-18',
    estimated: true,
    note: '8, 9 ve 10. haftalarda; günleri bölümler belirler.',
  },
  {
    term: 'SPRING',
    kind: 'MAKEUP',
    title: 'Mazeret sınavları',
    start: '2027-05-03',
    end: '2027-05-16',
    estimated: true,
    note: '13 ve 14. haftalarda; günleri bölümler belirler.',
  },
  {
    term: 'SPRING',
    kind: 'FINAL',
    title: 'Final sınavları',
    start: '2027-05-31',
    end: '2027-06-13',
  },
  {
    term: 'SPRING',
    kind: 'RESIT',
    title: 'Bütünleme sınavları',
    start: '2027-06-21',
    end: '2027-06-27',
  },

  // ------------------------------------------------------------------ Resmi tatiller
  {
    term: null,
    kind: 'HOLIDAY',
    title: 'Cumhuriyet Bayramı',
    start: '2026-10-28',
    end: '2026-10-29',
    note: '28 Ekim öğleden sonra başlar.',
  },
  { term: null, kind: 'HOLIDAY', title: 'Yılbaşı', start: '2027-01-01' },
  {
    term: null,
    kind: 'HOLIDAY',
    title: 'Ramazan Bayramı',
    start: '2027-03-08',
    end: '2027-03-11',
    note: 'Arife (8 Mart) öğleden sonra başlar.',
  },
  { term: null, kind: 'HOLIDAY', title: 'Ulusal Egemenlik ve Çocuk Bayramı', start: '2027-04-23' },
  { term: null, kind: 'HOLIDAY', title: 'Emek ve Dayanışma Günü', start: '2027-05-01' },
  {
    term: null,
    kind: 'HOLIDAY',
    title: 'Kurban Bayramı',
    start: '2027-05-15',
    end: '2027-05-19',
    note: 'Arife (15 Mayıs) öğleden sonra başlar.',
  },
  {
    term: null,
    kind: 'HOLIDAY',
    title: "Atatürk'ü Anma, Gençlik ve Spor Bayramı",
    start: '2027-05-19',
  },
  { term: null, kind: 'HOLIDAY', title: 'Demokrasi ve Milli Birlik Günü', start: '2027-07-15' },
  { term: null, kind: 'HOLIDAY', title: 'Zafer Bayramı', start: '2027-08-30' },
];

const day = (ymd: string) => new Date(`${ymd}T00:00:00Z`);

export async function seedAcademicCalendar(prisma: PrismaClient): Promise<void> {
  const existing = await prisma.academicEvent.count({ where: { academicYear: YEAR } });
  if (existing > 0) return;
  await prisma.academicEvent.createMany({
    data: ROWS.map((row) => ({
      academicYear: YEAR,
      term: row.term,
      kind: row.kind,
      title: row.title,
      startDate: day(row.start),
      endDate: day(row.end ?? row.start),
      estimated: row.estimated ?? false,
      note: row.note ?? null,
      // Geçmişteki tarihlere hatırlatma gitmesin
      reminderSentAt: day(row.start) < new Date() ? new Date() : null,
    })),
  });
}
