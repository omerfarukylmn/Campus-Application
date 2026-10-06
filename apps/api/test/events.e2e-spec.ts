import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@kampus/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** communities ve events uç noktaları: yetki, doğrulama ve yanıt biçimi (sahte veritabanıyla). */
const now = new Date('2026-10-06T09:00:00Z');
const later = new Date('2026-12-01T16:00:00Z');
const event = {
  id: '3f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  communityId: '4f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  createdById: null,
  title: 'Arduino Atölyesi',
  description: 'Sensörlerle küçük bir proje.',
  category: 'WORKSHOP',
  startsAt: later,
  endsAt: later,
  location: 'Lab 3',
  capacity: 30,
  priceKurus: null,
  coverUrl: null,
  status: 'APPROVED',
  submittedAt: now,
  reviewedAt: now,
  rejectReason: null,
  cancelledAt: null,
  cancelReason: null,
  attendeeCount: 12,
  reminderSentAt: null,
  searchText: '',
  createdAt: now,
  updatedAt: now,
  deletedAt: null,
  community: { id: '4f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11', name: 'IEEE Fırat', logoUrl: null },
  attendees: [],
};

const prismaMock = {
  event: {
    findMany: vi.fn().mockResolvedValue([event]),
    count: vi.fn().mockResolvedValue(1),
    findFirst: vi.fn().mockResolvedValue(null),
  },
  community: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) },
  communityManager: { count: vi.fn().mockResolvedValue(0) },
  auditLog: { create: vi.fn().mockResolvedValue({}) },
  $disconnect: vi.fn(),
};

describe('topluluklar ve etkinlikler (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;
  const as = (roles: Role[]) =>
    `Bearer ${jwt.sign({ sub: '0b9e7f3a-1c2d-4e5f-8a9b-0c1d2e3f4a5b', roles })}`;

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

  it('GET /events herkese açık; topluluk adı ve katılım bilgisiyle döner', async () => {
    const response = await http().get('/api/v1/events?category=WORKSHOP&range=week').expect(200);
    expect(response.body.meta).toEqual({ page: 1, limit: 20, total: 1 });
    expect(response.body.data[0]).toMatchObject({
      title: 'Arduino Atölyesi',
      attending: false,
      attendeeCount: 12,
      community: { name: 'IEEE Fırat' },
      startsAt: '2026-12-01T16:00:00.000Z',
    });
  });

  it('bilinmeyen tarih aralığı ve geçersiz kimlik 400', async () => {
    await http().get('/api/v1/events?range=yesterday').expect(400);
    await http().get('/api/v1/events/abc').expect(400);
  });

  it('katılmak ve katıldıklarım giriş ister', async () => {
    await http().post(`/api/v1/events/${event.id}/attend`).expect(401);
    await http().get('/api/v1/events/joined').expect(401);
  });

  it('etkinliklerimiz topluluk kimliği ister', async () => {
    await http()
      .get('/api/v1/events/managed')
      .set('Authorization', as([Role.COMMUNITY_MANAGER]))
      .expect(400);
  });

  it('eksik alanlı etkinlik 400 VALIDATION_FAILED', async () => {
    const response = await http()
      .post('/api/v1/events')
      .set('Authorization', as([Role.COMMUNITY_MANAGER]))
      .send({ title: 'Kısa' })
      .expect(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('onay kuyruğu: öğrenci 403, moderatör girebilir; olmayan etkinlik 404', async () => {
    await http()
      .get('/api/v1/admin/events?status=PENDING')
      .set('Authorization', as([Role.STUDENT]))
      .expect(403);
    const response = await http()
      .post(`/api/v1/admin/events/${event.id}/approve`)
      .set('Authorization', as([Role.MODERATOR]))
      .expect(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('ret gerekçesiz olamaz', async () => {
    await http()
      .post(`/api/v1/admin/events/${event.id}/reject`)
      .set('Authorization', as([Role.ADMIN]))
      .send({ reason: '' })
      .expect(400);
  });

  it('topluluk paneli yalnızca admin', async () => {
    await http()
      .get('/api/v1/admin/communities')
      .set('Authorization', as([Role.MODERATOR]))
      .expect(403);
    await http()
      .get('/api/v1/admin/communities')
      .set('Authorization', as([Role.ADMIN]))
      .expect(200);
  });

  it('takip ettiklerim girişsiz boş döner', async () => {
    const response = await http().get('/api/v1/communities?following=true').expect(200);
    expect(response.body).toEqual({ data: [], meta: { page: 1, limit: 20, total: 0 } });
  });
});
