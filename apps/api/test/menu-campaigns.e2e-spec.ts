import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@kampus/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** menu ve campaigns uç noktaları: yetki, doğrulama ve yanıt biçimi (sahte veritabanıyla). */
const now = new Date();
const business = {
  id: '7f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  name: 'Kahve Durağı',
  category: 'FOOD',
  description: '',
  address: 'Çarşı, Elazığ',
  lat: null,
  lng: null,
  phone: null,
  openingHours: '09:00–23:00',
  logoUrl: null,
  isActive: true,
};
const campaign = {
  id: '8f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  businessId: business.id,
  title: 'Tüm sıcak içeceklerde',
  discountLabel: '%20',
  description: '',
  conditions: ['Öğrenci kimliği'],
  code: 'FIRAT20',
  coverUrl: null,
  startsAt: new Date(now.getTime() - 86_400_000),
  endsAt: new Date(now.getTime() + 86_400_000),
  status: 'APPROVED',
  submittedAt: null,
  reviewedAt: null,
  rejectReason: null,
  business,
};

const prismaMock = {
  meal: { findMany: vi.fn().mockResolvedValue([]) },
  menuClosure: { findMany: vi.fn().mockResolvedValue([]) },
  menuSettings: { findUnique: vi.fn().mockResolvedValue(null) },
  comment: { groupBy: vi.fn().mockResolvedValue([]) },
  campaign: {
    findMany: vi.fn().mockResolvedValue([campaign]),
    count: vi.fn().mockResolvedValue(1),
    findFirst: vi.fn().mockResolvedValue(campaign),
  },
  businessOwner: { count: vi.fn().mockResolvedValue(0) },
  campaignReminder: {
    count: vi.fn().mockResolvedValue(0),
    upsert: vi.fn().mockResolvedValue({}),
    deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
  },
  $disconnect: vi.fn(),
};

describe('yemekhane ve kampanyalar (e2e)', () => {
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

  it('GET /menu/week herkese açık: 7 gün, varsayılan fiyat', async () => {
    const response = await http().get('/api/v1/menu/week?date=2026-11-25').expect(200);
    expect(response.body.data.weekStart).toBe('2026-11-23');
    expect(response.body.data.days).toHaveLength(7);
    expect(response.body.data.studentPriceKurus).toBe(4500);
    expect(response.body.data.days[5]).toMatchObject({ status: 'CLOSED', meals: [] });
  });

  it('menü tarihi biçimi doğrulanır', async () => {
    await http().get('/api/v1/menu/week?date=25.11.2026').expect(400);
    await http().get('/api/v1/menu/dishes/abc').expect(400);
  });

  it('menü paneli yalnızca admin', async () => {
    await http().get('/api/v1/admin/menu/dishes').expect(401);
    await http()
      .get('/api/v1/admin/menu/dishes')
      .set('Authorization', as([Role.MODERATOR]))
      .expect(403);
    const response = await http()
      .put('/api/v1/admin/menu/days/2026-11-23')
      .set('Authorization', as([Role.ADMIN]))
      .send({ lunch: ['yemek'], dinner: [] })
      .expect(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('GET /campaigns herkese açık; misafire kod gösterilmez', async () => {
    const list = await http().get('/api/v1/campaigns?category=FOOD').expect(200);
    expect(list.body.data[0]).toMatchObject({
      title: 'Tüm sıcak içeceklerde',
      endingSoon: true,
      business: { name: 'Kahve Durağı' },
    });
    const detail = await http().get(`/api/v1/campaigns/${campaign.id}`).expect(200);
    expect(detail.body.data).toMatchObject({ code: null, codeHidden: true });
    const signedIn = await http()
      .get(`/api/v1/campaigns/${campaign.id}`)
      .set('Authorization', as([Role.STUDENT]))
      .expect(200);
    expect(signedIn.body.data.code).toBe('FIRAT20');
    expect(signedIn.body.data.reminding).toBe(false);
  });

  it('"Hatırlat" giriş ister; açılıp kapatılır', async () => {
    await http().post(`/api/v1/campaigns/${campaign.id}/remind`).expect(401);
    const on = await http()
      .post(`/api/v1/campaigns/${campaign.id}/remind`)
      .set('Authorization', as([Role.STUDENT]))
      .expect(201);
    expect(on.body.data).toMatchObject({ reminding: true });
    const off = await http()
      .delete(`/api/v1/campaigns/${campaign.id}/remind`)
      .set('Authorization', as([Role.STUDENT]))
      .expect(200);
    expect(off.body.data).toEqual({ reminding: false, startReminder: false, endReminder: false });
  });

  it('kampanya oluşturmak giriş ister; tür ve tarih doğrulanır', async () => {
    await http().post('/api/v1/campaigns').send({}).expect(401);
    await http().get('/api/v1/campaigns?category=FOOOD').expect(400);
    await http()
      .post('/api/v1/campaigns')
      .set('Authorization', as([Role.STUDENT]))
      .send({
        businessId: business.id,
        title: 'Kampanya',
        discountLabel: '%5',
        startsAt: 'yarın',
        endsAt: 'sonra',
      })
      .expect(400);
  });

  it('onay kuyruğu: öğrenci 403; işletme paneli yalnızca admin', async () => {
    await http()
      .get('/api/v1/admin/campaigns?status=PENDING')
      .set('Authorization', as([Role.STUDENT]))
      .expect(403);
    await http()
      .get('/api/v1/admin/businesses')
      .set('Authorization', as([Role.MODERATOR]))
      .expect(403);
  });
});
