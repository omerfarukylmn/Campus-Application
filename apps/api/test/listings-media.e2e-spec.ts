import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@kampus/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** listings ve media uç noktaları: yetki, doğrulama ve yanıt biçimi (sahte veritabanıyla). */
const day = 24 * 60 * 60 * 1000;
const listing = {
  id: '8a1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  ownerId: '1b9e7f3a-1c2d-4e5f-8a9b-0c1d2e3f4a5b',
  kind: 'ITEM',
  title: 'Çalışma masası',
  description: '',
  priceKurus: 125000,
  condition: 'GOOD',
  lostType: null,
  roommateGender: null,
  location: 'Üniversite Mah.',
  photos: [],
  contactMethod: 'WHATSAPP',
  contactPhone: '05550000001',
  viewCount: 3,
  publishedAt: new Date(),
  expiresAt: new Date(Date.now() + 10 * day),
  expiryNotifiedAt: null,
  closedAt: null,
  hiddenAt: null,
  hiddenReason: null,
  hiddenById: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
  owner: {
    id: '1b9e7f3a-1c2d-4e5f-8a9b-0c1d2e3f4a5b',
    fullName: 'Ayşe Yılmaz',
    email: 'ayse.yilmaz@firat.edu.tr',
    profile: null,
  },
};

const prismaMock = {
  listing: {
    findMany: vi.fn().mockResolvedValue([listing]),
    findFirst: vi.fn().mockResolvedValue(listing),
    count: vi.fn().mockResolvedValue(1),
  },
  savedListing: { findMany: vi.fn().mockResolvedValue([]) },
  listingView: { createMany: vi.fn().mockResolvedValue({ count: 0 }) },
  $disconnect: vi.fn(),
};

describe('ilanlar ve fotoğraf yükleme (e2e)', () => {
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

  it('GET /listings herkese açık; tür doğrulanır', async () => {
    const response = await http().get('/api/v1/listings?kind=ITEM').expect(200);
    expect(response.body.meta.total).toBe(1);
    expect(response.body.data[0]).toMatchObject({
      title: 'Çalışma masası',
      priceKurus: 125000,
      saved: false,
    });
    await http().get('/api/v1/listings?kind=CAR').expect(400);
    await http().get('/api/v1/listings/abc').expect(400);
  });

  it('misafire iletişim bilgisi gösterilmez; giriş yapana gösterilir', async () => {
    const guest = await http().get(`/api/v1/listings/${listing.id}`).expect(200);
    expect(guest.body.data.contact).toBeNull();
    const student = await http()
      .get(`/api/v1/listings/${listing.id}`)
      .set('Authorization', as([Role.STUDENT]))
      .expect(200);
    expect(student.body.data.contact).toEqual({
      method: 'WHATSAPP',
      phone: '05550000001',
      email: null,
    });
  });

  it('ilan verme, İlanlarım, kaydetme ve yükleme giriş ister', async () => {
    await http().post('/api/v1/listings').send({}).expect(401);
    await http().get('/api/v1/listings/mine').expect(401);
    await http().post(`/api/v1/listings/${listing.id}/save`).expect(401);
    await http().post('/api/v1/media/uploads').send({}).expect(401);
  });

  it('ilan girdisi doğrulanır', async () => {
    const bad = await http()
      .post('/api/v1/listings')
      .set('Authorization', as([Role.STUDENT]))
      .send({ kind: 'ITEM', title: 'Ab', location: 'K', contactMethod: 'SMS', photos: ['dosya'] })
      .expect(400);
    expect(bad.body.error.code).toBe('VALIDATION_FAILED');
    const fields = bad.body.error.details.map((d: { field: string }) => d.field);
    expect(fields).toEqual(
      expect.arrayContaining(['title', 'location', 'contactMethod', 'photos']),
    );
  });

  it('küfürlü ilan başlığı/açıklaması 400 CONTENT_REJECTED; mesaj kelimeyi gösterir', async () => {
    const res = await http()
      .post('/api/v1/listings')
      .set('Authorization', as([Role.STUDENT]))
      .send({
        kind: 'LOST',
        lostType: 'FOUND',
        title: 'Cüzdan buldum',
        description: 'Sahibi gelsin yoksa siktir',
        location: 'Merkez Kütüphane',
        contactMethod: 'EMAIL',
      })
      .expect(400);
    expect(res.body.error.code).toBe('CONTENT_REJECTED');
    expect(res.body.error.message).toContain('İlan açıklamasında uygun olmayan bir ifade var');
    expect(res.body.error.details).toEqual([
      { field: 'description', word: 'siktir', reason: null, source: 'list' },
    ]);
  });

  it('yükleme isteği doğrulanır; bozuk yükleme adresi 400, olmayan fotoğraf 404', async () => {
    await http()
      .post('/api/v1/media/uploads')
      .set('Authorization', as([Role.STUDENT]))
      .send({ purpose: 'BANNER', contentType: 'image/gif', size: 0 })
      .expect(400);
    const invalid = await http()
      .put('/api/v1/media/upload/bozuk.imza')
      .set('content-type', 'image/jpeg')
      .send(Buffer.from([0xff, 0xd8, 0xff]))
      .expect(400);
    expect(invalid.body.error.code).toBe('MEDIA_UPLOAD_INVALID');
    await http().get('/api/v1/media/files/listing/2026/10/yok.jpg').expect(404);
  });

  it('panel ilanları yalnızca yönetici ve moderatör', async () => {
    await http().get('/api/v1/admin/listings').expect(401);
    await http()
      .get('/api/v1/admin/listings')
      .set('Authorization', as([Role.STUDENT]))
      .expect(403);
  });
});
