import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@kampus/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** places ve tours uç noktaları: yetki, doğrulama ve yanıt biçimi (sahte veritabanıyla). */
const place = {
  id: '5a1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  name: 'Merkez Yemekhane',
  category: 'FOOD',
  description: '',
  lat: 38.6771,
  lng: 39.1989,
  locationHint: null,
  openingHours: '11:30–14:00',
  phone: null,
  photos: [],
  isActive: true,
  deletedAt: null,
  updatedAt: new Date(),
};
const tour = {
  id: '6a1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  title: 'İlk gün turu',
  summary: 'Yeni gelenler için',
  description: '',
  coverUrl: null,
  durationMinutes: null,
  isFeatured: true,
  isPublished: false,
  sortOrder: 0,
  deletedAt: null,
  updatedAt: new Date(),
  stops: [{ id: 's1', position: 1, note: 'Başla', placeId: place.id, place }],
};

const prismaMock = {
  place: { findMany: vi.fn().mockResolvedValue([place]) },
  tour: {
    findMany: vi.fn().mockResolvedValue([{ ...tour, isPublished: true }]),
    findFirst: vi.fn().mockResolvedValue(tour),
  },
  $disconnect: vi.fn(),
};

describe('harita ve turlar (e2e)', () => {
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

  it('GET /places herkese açık; tür süzgeci doğrulanır', async () => {
    const response = await http().get('/api/v1/places?category=FOOD').expect(200);
    expect(response.body.data).toEqual([
      {
        id: place.id,
        name: 'Merkez Yemekhane',
        category: 'FOOD',
        lat: 38.6771,
        lng: 39.1989,
        locationHint: null,
      },
    ]);
    await http().get('/api/v1/places?category=CAFE').expect(400);
    await http().get('/api/v1/places/abc').expect(400);
  });

  it('GET /tours herkese açık: mesafe ve hesaplanan süre', async () => {
    const response = await http().get('/api/v1/tours').expect(200);
    expect(response.body.data[0]).toMatchObject({
      title: 'İlk gün turu',
      stopCount: 1,
      distanceMeters: 0,
      durationMinutes: 5,
    });
  });

  it('yayında olmayan tur: misafire 404, admine önizleme', async () => {
    await http().get(`/api/v1/tours/${tour.id}`).expect(404);
    const preview = await http()
      .get(`/api/v1/tours/${tour.id}`)
      .set('Authorization', as([Role.ADMIN]))
      .expect(200);
    expect(preview.body.data.stops[0]).toMatchObject({ position: 1, note: 'Başla' });
  });

  it('panel yalnızca admin; konum ve durak girdisi doğrulanır', async () => {
    await http().get('/api/v1/admin/places').expect(401);
    await http()
      .get('/api/v1/admin/tours')
      .set('Authorization', as([Role.MODERATOR]))
      .expect(403);
    const badPlace = await http()
      .post('/api/v1/admin/places')
      .set('Authorization', as([Role.ADMIN]))
      .send({ name: 'Nokta', category: 'FOOD', lat: 120, lng: 39 })
      .expect(400);
    expect(badPlace.body.error.code).toBe('VALIDATION_FAILED');
    await http()
      .post('/api/v1/admin/tours')
      .set('Authorization', as([Role.ADMIN]))
      .send({ title: 'Tur', stops: [{ placeId: 'nokta' }] })
      .expect(400);
  });
});
