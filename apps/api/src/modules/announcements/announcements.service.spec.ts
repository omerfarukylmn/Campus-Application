import type { ConfigService } from '@nestjs/config';
import type { AuditService } from '../../common/index.js';
import type { AnnouncementRecord } from './dto/announcement.dto.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import { AnnouncementsErrorCode } from './announcements.errors.js';
import { AnnouncementsService, searchTextOf } from './announcements.service.js';
import { excerptOf, statusOf } from './dto/announcement.dto.js';
import type { ListAnnouncementsQueryDto } from './dto/list-announcements-query.dto.js';

const now = new Date('2026-11-21T09:00:00Z');
const base: AnnouncementRecord = {
  id: 'a1',
  title: 'Final sınav programı açıklandı',
  body: 'Final sınavları 5–16 Ocak tarihleri arasında yapılacak.\n\nEkteki programa bakınız.',
  category: 'ACADEMIC',
  unit: 'Öğrenci İşleri',
  isPinned: true,
  publishedAt: now,
  expiresAt: null,
  keyDates: [{ label: 'Final', value: '5–16 Oca' }],
  attachments: [],
  notify: false,
  notifiedAt: null,
  searchText: '',
  authorId: null,
  departmentId: null,
  author: null,
  department: null,
  createdAt: now,
  updatedAt: now,
  deletedAt: null,
};

const computer = { id: 'd1', name: 'Bilgisayar Mühendisliği' };
const staffAnnouncement: AnnouncementRecord = {
  ...base,
  id: 'a2',
  unit: computer.name,
  isPinned: false,
  authorId: 'p1',
  departmentId: computer.id,
  author: { id: 'p1', fullName: 'Deniz Aydın', deletedAt: null },
  department: computer,
};

const defined = (data: object) =>
  Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));

function setup() {
  const prisma = {
    announcement: {
      findMany: vi.fn().mockResolvedValue([base]),
      findFirst: vi.fn().mockResolvedValue(base),
      count: vi.fn().mockResolvedValue(1),
      create: vi.fn(async ({ data }) => ({ ...base, ...data })),
      update: vi.fn(async ({ data }) => ({ ...base, ...defined(data) })),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    profile: {
      findUnique: vi.fn().mockResolvedValue({ department: computer }),
    },
  };
  const audit = { log: vi.fn() };
  const notifications = {
    broadcast: vi.fn().mockResolvedValue(120),
    notifyDepartmentStudents: vi.fn().mockResolvedValue(40),
  };
  const config = { get: vi.fn().mockReturnValue('test') };
  const service = new AnnouncementsService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    notifications as unknown as NotificationsService,
    config as unknown as ConfigService,
  );
  return { prisma, audit, notifications, service };
}

const createInput = {
  title: 'Kütüphane 7/24 açık',
  body: 'Merkezi Kütüphane final haftasında kesintisiz hizmet verecektir.',
  category: 'CAMPUS' as const,
  unit: 'Kütüphane',
};

describe('AnnouncementsService', () => {
  it('listede yalnızca yayındaki duyurular, önce sabitlenenler gelir', async () => {
    const { prisma, service } = setup();
    const query = { page: 1, limit: 20, skip: 0, category: 'ACADEMIC' };
    const page = await service.list(query as ListAnnouncementsQueryDto);

    const args = prisma.announcement.findMany.mock.calls[0][0];
    // Bölüm duyuruları genel listede yok (yalnızca o bölümün "Bölümüm" sekmesinde)
    expect(args.where).toMatchObject({ deletedAt: null, departmentId: null, category: 'ACADEMIC' });
    expect(args.where.publishedAt.lte).toBeInstanceOf(Date);
    expect(args.orderBy).toEqual([{ isPinned: 'desc' }, { publishedAt: 'desc' }]);
    expect(page.items[0]).toMatchObject({
      excerpt: 'Final sınavları 5–16 Ocak tarihleri arasında yapılacak.',
      isPinned: true,
    });
  });

  it('yayında olmayan duyurunun detayı 404 döner', async () => {
    const { prisma, service } = setup();
    prisma.announcement.findFirst.mockResolvedValue(null);
    await expect(service.findPublished('a9')).rejects.toMatchObject({
      code: AnnouncementsErrorCode.ANNOUNCEMENT_NOT_FOUND,
    });
  });

  it('eklerken arama metnini Türkçe duyarsız saklar ve işlem kaydına yazar', async () => {
    const { prisma, audit, service } = setup();
    await service.create(createInput, 'admin');

    expect(prisma.announcement.create.mock.calls[0][0].data.searchText).toBe(
      'kutuphane 7/24 acik kutuphane merkezi kutuphane final haftasinda kesintisiz hizmet verecektir.',
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'announcements.create' }),
    );
  });

  it('bitiş tarihi yayından önceyse reddeder', async () => {
    const { service } = setup();
    await expect(
      service.create(
        { ...createInput, publishedAt: '2026-11-21T09:00:00Z', expiresAt: '2026-11-20T09:00:00Z' },
        'admin',
      ),
    ).rejects.toMatchObject({ code: AnnouncementsErrorCode.ANNOUNCEMENT_INVALID_DATES });
  });

  it('bildirim istenen ve yayına girmiş duyuru için bir kez herkese bildirim gönderir', async () => {
    const { prisma, notifications, service } = setup();
    prisma.announcement.findMany.mockResolvedValue([{ ...base, notify: true }]);

    expect(await service.dispatchDue(now)).toBe(1);
    expect(prisma.announcement.updateMany).toHaveBeenCalledWith({
      where: { id: 'a1', notifiedAt: null },
      data: { notifiedAt: now },
    });
    expect(notifications.broadcast).toHaveBeenCalledWith({
      type: 'ANNOUNCEMENT',
      title: 'Final sınav programı açıklandı',
      body: 'Öğrenci İşleri · Final sınavları 5–16 Ocak tarihleri arasında yapılacak.',
      route: '/announcements/a1',
    });
  });

  it('başka sunucu aynı duyuruyu işaretlediyse tekrar göndermez', async () => {
    const { prisma, notifications, service } = setup();
    prisma.announcement.findMany.mockResolvedValue([{ ...base, notify: true }]);
    prisma.announcement.updateMany.mockResolvedValue({ count: 0 });

    expect(await service.dispatchDue(now)).toBe(0);
    expect(notifications.broadcast).not.toHaveBeenCalled();
  });

  it('güncellemede arama metni birleşmiş alanlardan yeniden hesaplanır', async () => {
    const { prisma, service } = setup();
    await service.update('a1', { unit: 'SKS' }, 'admin');
    expect(prisma.announcement.update.mock.calls[0][0].data.searchText).toBe(
      searchTextOf(base.title, 'SKS', base.body),
    );
  });
});

describe('AnnouncementsService — personel bölüm duyurusu', () => {
  const input = {
    title: 'Veri Yapıları ara sınav salonları',
    body: 'Ara sınav salon listesi bölüm panosuna asıldı; öğrenci numarana göre salonunu kontrol et.',
    category: 'ACADEMIC' as const,
    notify: true,
  };

  it('birim ve hedef bölüm profilden gelir, sabitlenmez; yazan kişi kaydedilir', async () => {
    const { prisma, service } = setup();
    prisma.announcement.create.mockImplementation(async ({ data }) => ({
      ...staffAnnouncement,
      ...data,
      notifiedAt: null,
    }));
    // Yayın tarihi verilmedi (taslak): bildirim sırası boş
    prisma.announcement.findMany.mockResolvedValue([]);
    const saved = await service.createForStaff(input, 'p1');

    expect(prisma.announcement.create.mock.calls[0][0].data).toMatchObject({
      unit: 'Bilgisayar Mühendisliği',
      authorId: 'p1',
      departmentId: 'd1',
      notify: true,
    });
    expect(prisma.announcement.create.mock.calls[0][0].data.isPinned).toBeUndefined();
    expect(saved).toMatchObject({
      author: { id: 'p1', fullName: 'Deniz Aydın' },
      department: { id: 'd1', name: 'Bilgisayar Mühendisliği' },
    });
  });

  it('profilinde bölüm yoksa yazamaz', async () => {
    const { prisma, service } = setup();
    prisma.profile.findUnique.mockResolvedValue({ department: null });
    await expect(service.createForStaff(input, 'p1')).rejects.toMatchObject({
      code: AnnouncementsErrorCode.ANNOUNCEMENT_NO_DEPARTMENT,
    });
    expect(prisma.announcement.create).not.toHaveBeenCalled();
  });

  it('başkasının duyurusunu düzenleyemez ve kaldıramaz (403)', async () => {
    const { prisma, service } = setup();
    prisma.announcement.findFirst.mockResolvedValue(staffAnnouncement);
    await expect(
      service.updateForStaff('a2', { title: 'Yeni başlık' }, 'p9'),
    ).rejects.toMatchObject({ code: AnnouncementsErrorCode.ANNOUNCEMENT_FORBIDDEN });
    await expect(service.removeForStaff('a2', 'p9')).rejects.toMatchObject({
      code: AnnouncementsErrorCode.ANNOUNCEMENT_FORBIDDEN,
    });
    expect(prisma.announcement.update).not.toHaveBeenCalled();

    await service.removeForStaff('a2', 'p1');
    expect(prisma.announcement.update).toHaveBeenCalledWith({
      where: { id: 'a2' },
      data: { deletedAt: expect.any(Date) },
    });
  });

  it('bölüm duyurusunun bildirimi yalnızca o bölümün öğrencilerine gider', async () => {
    const { prisma, notifications, service } = setup();
    prisma.announcement.findMany.mockResolvedValue([{ ...staffAnnouncement, notify: true }]);

    expect(await service.dispatchDue(now)).toBe(1);
    expect(notifications.broadcast).not.toHaveBeenCalled();
    expect(notifications.notifyDepartmentStudents).toHaveBeenCalledWith(
      'd1',
      expect.objectContaining({ type: 'ANNOUNCEMENT', route: '/announcements/a2' }),
      'p1',
    );
  });

  it('yazdıklarım: yalnızca kendi duyuruları, taslaklar dahil', async () => {
    const { prisma, service } = setup();
    await service.mine('p1', { page: 1, limit: 20, skip: 0 } as never);
    expect(prisma.announcement.findMany.mock.calls[0][0].where).toEqual({
      authorId: 'p1',
      deletedAt: null,
    });
  });
});

describe('duyuru yardımcıları', () => {
  it('excerptOf ilk paragrafı kısaltır', () => {
    expect(excerptOf('a '.repeat(200), 20)).toHaveLength(20);
    expect(excerptOf('Birinci paragraf yeterince uzun bir cümledir.\n\nİkinci')).toBe(
      'Birinci paragraf yeterince uzun bir cümledir.',
    );
    expect(excerptOf('Sevgili öğrencilerimiz,\n\nFinal programı açıklandı.')).toBe(
      'Sevgili öğrencilerimiz, Final programı açıklandı.',
    );
  });

  it('statusOf durumu tarihlerden çıkarır', () => {
    const at = (p: string | null, e: string | null = null) =>
      statusOf(
        { ...base, publishedAt: p ? new Date(p) : null, expiresAt: e ? new Date(e) : null },
        now,
      );
    expect(at(null)).toBe('DRAFT');
    expect(at('2026-12-01T00:00:00Z')).toBe('SCHEDULED');
    expect(at('2026-11-01T00:00:00Z', '2026-11-10T00:00:00Z')).toBe('EXPIRED');
    expect(at('2026-11-01T00:00:00Z')).toBe('PUBLISHED');
  });
});
