import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ACADEMIC_REMINDER_KINDS,
  type AcademicTerm,
  academicYearOf,
  daysBetween,
  formatDateRangeTr,
  istanbulToday,
  isReminderDue,
} from '@kampus/shared';
import { AppException, AuditService } from '../../common/index.js';
import { NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { AcademicCalendarErrorCode } from './academic-calendar.errors.js';
import type {
  CreateAcademicEventDto,
  UpdateAcademicEventDto,
} from './dto/academic-event-input.dto.js';
import {
  type AcademicCalendarDto,
  type AcademicEventDto,
  toAcademicEventDto,
} from './dto/academic-event.dto.js';

/** Bir kaydın en uzun süresi (gün); yazım hatasıyla yıllara yayılan kayıt olmasın */
const MAX_SPAN_DAYS = 200;
const DAY = 86_400_000;

const TERM_LABEL: Record<AcademicTerm, string> = {
  FALL: 'Güz',
  SPRING: 'Bahar',
  SUMMER: 'Yaz okulu',
};

const ymdToDb = (ymd: string) => new Date(`${ymd}T00:00:00Z`);
const isRealDate = (ymd: string) => ymdToDb(ymd).toISOString().slice(0, 10) === ymd;

const notFound = () =>
  new AppException(
    AcademicCalendarErrorCode.ACADEMIC_EVENT_NOT_FOUND,
    'Takvim kaydı bulunamadı',
    HttpStatus.NOT_FOUND,
  );
const invalid = (message: string) =>
  new AppException(
    AcademicCalendarErrorCode.ACADEMIC_EVENT_INVALID,
    message,
    HttpStatus.BAD_REQUEST,
  );

/**
 * Akademik takvim. Sahibi: Üye 1
 * Herkes görür (anasayfa kartı ve takvim ekranı); yönetici panelden ve telefondan düzenler.
 * Final, bütünleme, ders kaydı gibi tarihlerden bir gün önce saat 10:00'da (İstanbul) herkese
 * ACADEMIC bildirimi gider (AcademicRemindersJob); kullanıcı Ayarlar'dan kapatabilir.
 */
@Injectable()
export class AcademicCalendarService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {}

  /** İstenen yılın takvimi; yıl verilmezse bugünün akademik yılı (yoksa en yenisi) */
  async calendar(year?: string, today = istanbulToday()): Promise<AcademicCalendarDto> {
    const years = (
      await this.prisma.academicEvent.findMany({
        distinct: ['academicYear'],
        select: { academicYear: true },
        orderBy: { academicYear: 'desc' },
      })
    ).map((row) => row.academicYear);
    const current = academicYearOf(today);
    const academicYear = year ?? (years.includes(current) ? current : (years[0] ?? current));
    const rows = await this.prisma.academicEvent.findMany({
      where: { academicYear },
      orderBy: [{ startDate: 'asc' }, { endDate: 'asc' }, { title: 'asc' }],
    });
    return { academicYear, years, events: rows.map(toAcademicEventDto) };
  }

  async create(dto: CreateAcademicEventDto, actorId: string): Promise<AcademicEventDto> {
    this.assertDates(dto.startDate, dto.endDate);
    const row = await this.prisma.academicEvent.create({
      data: {
        academicYear: dto.academicYear,
        term: dto.term ?? null,
        kind: dto.kind,
        title: dto.title,
        startDate: ymdToDb(dto.startDate),
        endDate: ymdToDb(dto.endDate),
        estimated: dto.estimated ?? false,
        note: dto.note ?? null,
      },
    });
    await this.audit.log({
      actorId,
      action: 'academic-calendar.create',
      targetType: 'ACADEMIC_EVENT',
      targetId: row.id,
      meta: { title: row.title },
    });
    return toAcademicEventDto(row);
  }

  async update(
    id: string,
    dto: UpdateAcademicEventDto,
    actorId: string,
  ): Promise<AcademicEventDto> {
    const existing = await this.prisma.academicEvent.findUnique({ where: { id } });
    if (!existing) throw notFound();
    const before = toAcademicEventDto(existing);
    const startDate = dto.startDate ?? before.startDate;
    const endDate = dto.endDate ?? before.endDate;
    this.assertDates(startDate, endDate);
    const row = await this.prisma.academicEvent.update({
      where: { id },
      data: {
        academicYear: dto.academicYear,
        term: dto.term,
        kind: dto.kind,
        title: dto.title,
        startDate: ymdToDb(startDate),
        endDate: ymdToDb(endDate),
        estimated: dto.estimated,
        note: dto.note,
        // Tarih değişti: yeni tarih için hatırlatma yeniden gitsin
        ...(startDate !== before.startDate ? { reminderSentAt: null } : {}),
      },
    });
    await this.audit.log({
      actorId,
      action: 'academic-calendar.update',
      targetType: 'ACADEMIC_EVENT',
      targetId: id,
      meta: { title: row.title },
    });
    return toAcademicEventDto(row);
  }

  async remove(id: string, actorId: string): Promise<void> {
    const existing = await this.prisma.academicEvent.findUnique({ where: { id } });
    if (!existing) throw notFound();
    await this.prisma.academicEvent.delete({ where: { id } });
    await this.audit.log({
      actorId,
      action: 'academic-calendar.delete',
      targetType: 'ACADEMIC_EVENT',
      targetId: id,
      meta: { title: existing.title },
    });
  }

  /**
   * Zamanı gelen hatırlatmaları gönderir (AcademicRemindersJob 10 dakikada bir çağırır).
   * Her kayıt bir kez: önce reminderSentAt doldurulur, aynı anda çalışan ikinci sunucu göndermez.
   */
  async sendDueReminders(now = new Date()): Promise<number> {
    const today = istanbulToday(now);
    const rows = await this.prisma.academicEvent.findMany({
      where: {
        reminderSentAt: null,
        estimated: false,
        kind: { in: [...ACADEMIC_REMINDER_KINDS] },
        startDate: { gte: ymdToDb(today), lte: new Date(ymdToDb(today).getTime() + DAY) },
      },
      orderBy: { startDate: 'asc' },
    });
    let sent = 0;
    for (const row of rows) {
      const event = toAcademicEventDto(row);
      if (!isReminderDue(event, now)) continue;
      const claimed = await this.prisma.academicEvent.updateMany({
        where: { id: row.id, reminderSentAt: null },
        data: { reminderSentAt: now },
      });
      if (claimed.count === 0) continue;
      await this.notifications.broadcast({
        type: NotificationType.ACADEMIC,
        ...reminderText(event, today),
        route: '/calendar',
      });
      sent += 1;
    }
    return sent;
  }

  private assertDates(startDate: string, endDate: string): void {
    if (!isRealDate(startDate) || !isRealDate(endDate)) throw invalid('Geçerli bir tarih seç');
    if (endDate < startDate) throw invalid('Bitiş tarihi başlangıçtan önce olamaz');
    if (daysBetween(startDate, endDate) > MAX_SPAN_DAYS) {
      throw invalid(`Bir kayıt en fazla ${MAX_SPAN_DAYS} gün sürebilir`);
    }
  }
}

/** "Final sınavları yarın başlıyor" / "4–17 Ocak. Başarılar!" */
export function reminderText(
  event: AcademicEventDto,
  today: string,
): { title: string; body: string } {
  const when = event.startDate === today ? 'bugün' : 'yarın';
  const range = formatDateRangeTr(event.startDate, event.endDate);
  const exam = event.kind === 'FINAL' || event.kind === 'RESIT' || event.kind === 'SINGLE_COURSE';
  const note = event.note ? ` ${event.note}` : '';
  if (event.kind === 'TERM') {
    const term = event.term ? `${TERM_LABEL[event.term]} dönemi` : 'Ders dönemi';
    return { title: `Dersler ${when} başlıyor`, body: `${term}: ${range}.${note}` };
  }
  const single = event.startDate === event.endDate;
  return {
    title: single ? `${event.title} ${when}` : `${event.title} ${when} başlıyor`,
    body: `${range}.${note}${exam ? ' Başarılar!' : ''}`,
  };
}
