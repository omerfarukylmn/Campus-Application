import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@kampus/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** dorms uç noktaları: yetki, doğrulama ve yanıt biçimi (sahte veritabanıyla). */
const dorm = {
  id: '7a1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  name: 'Sare Ana KYK Kız Öğrenci Yurdu',
  type: 'KYK',
  gender: 'FEMALE',
  description: '',
  address: 'Üniversite Mah.',
  lat: 38.6747138,
  lng: 39.1846785,
  phone: null,
  email: null,
  website: null,
  capacity: 1210,
  amenities: [],
  photos: [],
  kykTier: null,
  priceNote: null,
  priceSource: null,
  pricesUpdatedAt: null,
  hasVacancy: null,
  placeId: null,
  isActive: true,
  searchText: '',
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
  rooms: [],
};
const tariff = {
  id: 1,
  period: '2026-2027',
  source: 'Basında yer alan tarife',
  isOfficial: false,
  note: 'Kesinleşmedi',
  updatedAt: new Date('2026-09-08T00:00:00Z'),
  tiers: [1, 2, 3, 4, 5, 6].map((tier) => ({ tier, priceKurus: 90_000 + tier * 10_000 })),
};

const prismaMock = {
  dorm: {
    findMany: vi.fn().mockResolvedValue([dorm]),
    findFirst: vi.fn().mockResolvedValue(dorm),
  },
  dormManager: { count: vi.fn().mockResolvedValue(0) },
  kykTariff: { findUnique: vi.fn().mockResolvedValue(tariff) },
  savedDorm: { findMany: vi.fn().mockResolvedValue([]) },
  comment: { groupBy: vi.fn().mockResolvedValue([]) },
  $disconnect: vi.fn(),
};

describe('yurtlar (e2e)', () => {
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

  it('GET /dorms herkese açık: KYK fiyatı tariften, "kesinleşmedi" işaretli', async () => {
    const response = await http().get('/api/v1/dorms').expect(200);
    expect(response.body.meta).toEqual({ page: 1, limit: 20, total: 1 });
    expect(response.body.data[0]).toMatchObject({
      name: dorm.name,
      price: { minKurus: 100_000, maxKurus: 150_000 },
      priceUnofficial: true,
      pricesUpdatedAt: '2026-09-08T00:00:00.000Z',
      saved: false,
    });
  });

  it('süzgeçler doğrulanır', async () => {
    await http().get('/api/v1/dorms?type=STATE').expect(400);
    await http().get('/api/v1/dorms?price=CHEAP').expect(400);
    await http().get('/api/v1/dorms?order=name').expect(400);
    await http().get('/api/v1/dorms?placeId=nokta').expect(400);
    await http().get('/api/v1/dorms/abc').expect(400);
  });

  it('GET /dorms/:id: tarife ve kaynağı', async () => {
    const response = await http().get(`/api/v1/dorms/${dorm.id}`).expect(200);
    expect(response.body.data).toMatchObject({
      capacity: 1210,
      priceSource: 'Basında yer alan tarife',
      kykTariff: { period: '2026-2027', isOfficial: false },
      canManage: false,
    });
  });

  it('kaydetme, Yurtlarım ve güncelleme talebi giriş ister', async () => {
    await http().post(`/api/v1/dorms/${dorm.id}/save`).expect(401);
    await http().get('/api/v1/dorms/managed').expect(401);
    await http().post(`/api/v1/dorms/${dorm.id}/revisions`).send({}).expect(401);
  });

  it('yetkili olmayan güncelleme ekranını açamaz; bozuk oda fiyatı 400', async () => {
    const forbidden = await http()
      .get(`/api/v1/dorms/${dorm.id}/manage`)
      .set('Authorization', as([Role.STUDENT]))
      .expect(403);
    expect(forbidden.body.error.code).toBe('DORM_FORBIDDEN');
    await http()
      .post(`/api/v1/dorms/${dorm.id}/revisions`)
      .set('Authorization', as([Role.DORM_MANAGER]))
      .send({ rooms: [{ name: '2 kişilik', priceKurus: -5 }] })
      .expect(400);
    await http()
      .post(`/api/v1/dorms/${dorm.id}/revisions`)
      .set('Authorization', as([Role.DORM_MANAGER]))
      .send({ amenities: ['JACUZZI'] })
      .expect(400);
  });

  it('panel: yurtlar ve tarife yalnızca admin; talepleri moderatör de görür', async () => {
    await http().get('/api/v1/admin/dorms').expect(401);
    await http()
      .get('/api/v1/admin/dorms')
      .set('Authorization', as([Role.MODERATOR]))
      .expect(403);
    await http()
      .put('/api/v1/admin/dorms/kyk-tariff')
      .set('Authorization', as([Role.MODERATOR]))
      .send({})
      .expect(403);
    await http()
      .get('/api/v1/admin/dorm-revisions?status=DONE')
      .set('Authorization', as([Role.MODERATOR]))
      .expect(400);
    await http()
      .post(`/api/v1/admin/dorm-revisions/${dorm.id}/reject`)
      .set('Authorization', as([Role.MODERATOR]))
      .send({ reason: 'yok' })
      .expect(400);
  });

  it('panel girdisi doğrulanır: konum, tür, tarife tipi', async () => {
    const bad = await http()
      .post('/api/v1/admin/dorms')
      .set('Authorization', as([Role.ADMIN]))
      .send({ name: 'Yurt', type: 'KYK', gender: 'FEMALE', lat: 120, lng: 39 })
      .expect(400);
    expect(bad.body.error.code).toBe('VALIDATION_FAILED');
    await http()
      .put('/api/v1/admin/dorms/kyk-tariff')
      .set('Authorization', as([Role.ADMIN]))
      .send({
        period: '2026-2027',
        source: 'GSB',
        isOfficial: true,
        tiers: [1, 2, 3, 4, 5, 7].map((tier) => ({ tier, priceKurus: 100_000 })),
      })
      .expect(400);
  });
});
