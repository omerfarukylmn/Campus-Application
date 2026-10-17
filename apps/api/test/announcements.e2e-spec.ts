import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@kampus/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** announcements, search ve notifications uç noktaları (sahte veritabanıyla). */
const now = new Date('2026-11-21T09:00:00Z');
const announcement = {
  id: '6f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  title: 'Final sınav programı açıklandı',
  body: 'Final sınavları 5–16 Ocak tarihleri arasında yapılacak.',
  category: 'ACADEMIC',
  unit: 'Öğrenci İşleri',
  isPinned: true,
  publishedAt: now,
  expiresAt: null,
  keyDates: [],
  attachments: [],
  notify: false,
  notifiedAt: null,
  searchText: 'final sinav programi aciklandi ogrenci isleri',
  createdAt: now,
  updatedAt: now,
  deletedAt: null,
};
const notification = {
  id: '1b9e7f3a-1c2d-4e5f-8a9b-0c1d2e3f4a5b',
  userId: '0b9e7f3a-1c2d-4e5f-8a9b-0c1d2e3f4a5b',
  type: 'ANNOUNCEMENT',
  title: announcement.title,
  body: 'Öğrenci İşleri · Final sınavları',
  route: `/announcements/${announcement.id}`,
  readAt: null,
  createdAt: now,
  updatedAt: now,
};

const prismaMock = {
  announcement: {
    findMany: vi.fn().mockResolvedValue([announcement]),
    findFirst: vi.fn().mockResolvedValue(announcement),
    count: vi.fn().mockResolvedValue(1),
    create: vi.fn().mockResolvedValue(announcement),
  },
  profile: { findUnique: vi.fn() },
  link: {
    findMany: vi.fn().mockResolvedValue([
      {
        id: 'l1',
        title: 'Final Sınav Takvimi',
        url: 'https://obs.firat.edu.tr/takvim',
        icon: null,
        sortOrder: 0,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ]),
  },
  notification: {
    findMany: vi.fn().mockResolvedValue([notification]),
    count: vi.fn().mockResolvedValue(1),
    updateMany: vi.fn().mockResolvedValue({ count: 1 }),
  },
  notificationSetting: {
    upsert: vi.fn().mockResolvedValue({ disabledTypes: ['CAMPAIGN'] }),
  },
  deviceToken: { upsert: vi.fn().mockResolvedValue({}), deleteMany: vi.fn() },
  auditLog: { create: vi.fn().mockResolvedValue({}) },
  $disconnect: vi.fn(),
};

describe('duyurular, arama ve bildirimler (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;
  const tokenFor = (roles: Role[]) => `Bearer ${jwt.sign({ sub: notification.userId, roles })}`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    jwt = app.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('GET /announcements herkese açık, sayfalı ve kısa metinle döner', async () => {
    const response = await http().get('/api/v1/announcements?category=ACADEMIC').expect(200);
    expect(response.body.meta).toEqual({ page: 1, limit: 20, total: 1 });
    expect(response.body.data[0]).toMatchObject({
      title: announcement.title,
      excerpt: announcement.body,
      publishedAt: '2026-11-21T09:00:00.000Z',
    });
    expect(response.body.data[0].body).toBeUndefined();
  });

  it('bilinmeyen kategori 400 döner', async () => {
    await http().get('/api/v1/announcements?category=SPORTS').expect(400);
  });

  it('yayında olmayan duyuru 404 ANNOUNCEMENT_NOT_FOUND', async () => {
    prismaMock.announcement.findFirst.mockResolvedValueOnce(null);
    const response = await http().get(`/api/v1/announcements/${announcement.id}`).expect(404);
    expect(response.body.error.code).toBe('ANNOUNCEMENT_NOT_FOUND');
  });

  it('öğrenci duyuru ekleyemez (403), admin eksik alanla 400 alır', async () => {
    await http()
      .post('/api/v1/admin/announcements')
      .set('Authorization', tokenFor([Role.STUDENT]))
      .send({})
      .expect(403);
    const response = await http()
      .post('/api/v1/admin/announcements')
      .set('Authorization', tokenFor([Role.ADMIN]))
      .send({ title: 'Kısa', category: 'ACADEMIC' })
      .expect(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('personel bölüm duyurusu yazar; öğrenci yazamaz, personel sabitleyemez', async () => {
    const department = {
      id: '2c1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f',
      name: 'Bilgisayar Mühendisliği',
    };
    const input = {
      title: 'Ara sınav salonları açıklandı',
      body: 'Salon listesi bölüm panosuna asıldı.',
      category: 'ACADEMIC',
    };
    await http()
      .post('/api/v1/announcements')
      .set('Authorization', tokenFor([Role.STUDENT]))
      .send(input)
      .expect(403);
    // Birim ve sabitleme personelde yok: bilinmeyen alan reddedilir
    await http()
      .post('/api/v1/announcements')
      .set('Authorization', tokenFor([Role.STAFF]))
      .send({ ...input, isPinned: true })
      .expect(400);

    prismaMock.profile.findUnique.mockResolvedValueOnce({ department });
    prismaMock.announcement.create.mockResolvedValueOnce({
      ...announcement,
      ...input,
      isPinned: false,
      unit: department.name,
      authorId: notification.userId,
      departmentId: department.id,
      author: { id: notification.userId, fullName: 'Deniz Aydın', deletedAt: null },
      department,
    });
    const response = await http()
      .post('/api/v1/announcements')
      .set('Authorization', tokenFor([Role.STAFF]))
      .send(input)
      .expect(201);
    expect(prismaMock.announcement.create).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ unit: department.name, departmentId: department.id }),
      }),
    );
    expect(response.body.data).toMatchObject({
      unit: department.name,
      author: { fullName: 'Deniz Aydın' },
      department: { name: department.name },
    });

    await http()
      .get('/api/v1/announcements/mine')
      .set('Authorization', tokenFor([Role.STUDENT]))
      .expect(403);
    await http()
      .get('/api/v1/announcements/mine')
      .set('Authorization', tokenFor([Role.STAFF]))
      .expect(200);
  });

  it('GET /search Türkçe harf duyarsız arar ve grupları döndürür', async () => {
    const response = await http().get('/api/v1/search?q=SINAV').expect(200);
    expect(prismaMock.announcement.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ searchText: { contains: 'sinav' } }),
      }),
    );
    expect(response.body.data.groups.map((g: { type: string }) => g.type)).toEqual([
      'ANNOUNCEMENT',
      'LINK',
    ]);
    expect(response.body.data.groups[0].items[0]).toMatchObject({
      route: `/announcements/${announcement.id}`,
      url: null,
    });
  });

  it('tek harfle arama 400 döner', async () => {
    await http().get('/api/v1/search?q=a').expect(400);
  });

  it('bildirimler giriş ister', async () => {
    await http().get('/api/v1/notifications').expect(401);
    const response = await http()
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', tokenFor([Role.STUDENT]))
      .expect(200);
    expect(response.body.data).toEqual({ count: 1 });
  });

  it('sistem bildirimleri kapatılamaz', async () => {
    await http()
      .put('/api/v1/notifications/settings')
      .set('Authorization', tokenFor([Role.STUDENT]))
      .send({ disabledTypes: ['SYSTEM'] })
      .expect(400);
    await http()
      .put('/api/v1/notifications/settings')
      .set('Authorization', tokenFor([Role.STUDENT]))
      .send({ disabledTypes: ['CAMPAIGN'] })
      .expect(200);
  });

  it('geçersiz push adresi reddedilir, geçerlisi kaydedilir', async () => {
    const auth = tokenFor([Role.STUDENT]);
    await http()
      .post('/api/v1/notifications/devices')
      .set('Authorization', auth)
      .send({ token: 'abc', platform: 'ios' })
      .expect(400);
    await http()
      .post('/api/v1/notifications/devices')
      .set('Authorization', auth)
      .send({ token: 'ExponentPushToken[xyz]', platform: 'ios' })
      .expect(204);
    await http()
      .delete(`/api/v1/notifications/devices/${encodeURIComponent('ExponentPushToken[xyz]')}`)
      .set('Authorization', auth)
      .expect(204);
    expect(prismaMock.deviceToken.deleteMany).toHaveBeenCalledWith({
      where: { userId: notification.userId, token: 'ExponentPushToken[xyz]' },
    });
  });
});
