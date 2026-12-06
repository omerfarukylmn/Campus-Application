import type { AuditService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import { AcademicCalendarErrorCode } from './academic-calendar.errors.js';
import { AcademicCalendarService, reminderText } from './academic-calendar.service.js';

const day = (ymd: string) => new Date(`${ymd}T00:00:00Z`);

const row = (over: Record<string, unknown> = {}) => ({
  id: 'e1',
  academicYear: '2026-2027',
  term: 'FALL',
  kind: 'FINAL',
  title: 'Final sınavları',
  startDate: day('2027-01-04'),
  endDate: day('2027-01-17'),
  estimated: false,
  note: null,
  reminderSentAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...over,
});

function setup() {
  const prisma = {
    academicEvent: {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn().mockResolvedValue(row()),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => row(data)),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => row(data)),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      delete: vi.fn(),
    },
  };
  const notifications = { broadcast: vi.fn().mockResolvedValue(10) };
  const audit = { log: vi.fn() };
  const service = new AcademicCalendarService(
    prisma as unknown as PrismaService,
    notifications as unknown as NotificationsService,
    audit as unknown as AuditService,
  );
  return { prisma, notifications, audit, service };
}

describe('AcademicCalendarService', () => {
  it('yıl verilmezse bugünün akademik yılı; o yıl yoksa en yenisi', async () => {
    const { prisma, service } = setup();
    prisma.academicEvent.findMany
      .mockResolvedValueOnce([{ academicYear: '2026-2027' }, { academicYear: '2025-2026' }])
      .mockResolvedValueOnce([row()]);
    const calendar = await service.calendar(undefined, '2026-12-06');
    expect(calendar.academicYear).toBe('2026-2027');
    expect(calendar.years).toEqual(['2026-2027', '2025-2026']);
    expect(calendar.events[0]).toMatchObject({ startDate: '2027-01-04', endDate: '2027-01-17' });

    prisma.academicEvent.findMany
      .mockResolvedValueOnce([{ academicYear: '2026-2027' }])
      .mockResolvedValueOnce([]);
    expect((await service.calendar(undefined, '2027-09-10')).academicYear).toBe('2026-2027');
  });

  it('bitiş başlangıçtan önce ya da olmayan tarih reddedilir; eklenince işlem kaydı düşer', async () => {
    const { audit, service } = setup();
    const base = { academicYear: '2026-2027', kind: 'FINAL', title: 'Final sınavları' } as const;
    await expect(
      service.create({ ...base, startDate: '2027-01-17', endDate: '2027-01-04' }, 'admin'),
    ).rejects.toMatchObject({ code: AcademicCalendarErrorCode.ACADEMIC_EVENT_INVALID });
    await expect(
      service.create({ ...base, startDate: '2027-02-30', endDate: '2027-03-01' }, 'admin'),
    ).rejects.toMatchObject({ code: AcademicCalendarErrorCode.ACADEMIC_EVENT_INVALID });
    const dto = await service.create(
      { ...base, startDate: '2027-01-04', endDate: '2027-01-17' },
      'admin',
    );
    expect(dto).toMatchObject({ kind: 'FINAL', estimated: false, note: null });
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'academic-calendar.create', targetType: 'ACADEMIC_EVENT' }),
    );
  });

  it('başlangıç tarihi değişince hatırlatma yeniden gönderilecek şekilde sıfırlanır', async () => {
    const { prisma, service } = setup();
    await service.update('e1', { startDate: '2027-01-05' }, 'admin');
    expect(prisma.academicEvent.update.mock.calls[0][0].data).toMatchObject({
      reminderSentAt: null,
    });
    await service.update('e1', { title: 'Yarıyıl sonu sınavları' }, 'admin');
    expect(prisma.academicEvent.update.mock.calls[1][0].data).not.toHaveProperty('reminderSentAt');
    prisma.academicEvent.findUnique.mockResolvedValueOnce(null);
    await expect(service.remove('yok', 'admin')).rejects.toMatchObject({
      code: AcademicCalendarErrorCode.ACADEMIC_EVENT_NOT_FOUND,
    });
  });

  it("hatırlatma bir gün önce 10:00'da herkese bir kez gider; ikinci sunucu göndermez", async () => {
    const { prisma, notifications, service } = setup();
    prisma.academicEvent.findMany.mockResolvedValue([row()]);
    expect(await service.sendDueReminders(new Date('2027-01-03T06:00:00Z'))).toBe(0); // 09:00
    expect(await service.sendDueReminders(new Date('2027-01-03T07:05:00Z'))).toBe(1); // 10:05
    expect(notifications.broadcast).toHaveBeenCalledWith({
      type: 'ACADEMIC',
      title: 'Final sınavları yarın başlıyor',
      body: '4–17 Ocak. Başarılar!',
      route: '/calendar',
    });
    prisma.academicEvent.updateMany.mockResolvedValueOnce({ count: 0 });
    expect(await service.sendDueReminders(new Date('2027-01-03T07:15:00Z'))).toBe(0);
    expect(notifications.broadcast).toHaveBeenCalledTimes(1);
  });

  it('hatırlatma metinleri', () => {
    const base = {
      id: 'x',
      academicYear: '2026-2027',
      estimated: false,
      note: null,
    };
    expect(
      reminderText(
        {
          ...base,
          term: 'SPRING',
          kind: 'TERM',
          title: 'Bahar dönemi dersleri',
          startDate: '2027-02-08',
          endDate: '2027-05-30',
        },
        '2027-02-07',
      ),
    ).toEqual({ title: 'Dersler yarın başlıyor', body: 'Bahar dönemi: 8 Şubat – 30 Mayıs.' });
    expect(
      reminderText(
        {
          ...base,
          term: 'FALL',
          kind: 'SINGLE_COURSE',
          title: 'Tek ders sınavı',
          startDate: '2027-02-05',
          endDate: '2027-02-05',
        },
        '2027-02-05',
      ),
    ).toEqual({ title: 'Tek ders sınavı bugün', body: '5 Şubat, Cuma. Başarılar!' });
  });
});
