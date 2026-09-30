import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@kampus/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * ÖRNEK E2E TESTİ: veritabanı yerine sahte PrismaService kullanır; guard, doğrulama,
 * yanıt zarfı ve hata biçimi gerçek uygulamadaki gibi çalışır.
 */
const now = new Date('2026-10-01T09:00:00Z');
const link = {
  id: '6f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  title: 'OBS',
  url: 'https://obs.firat.edu.tr',
  icon: null,
  sortOrder: 0,
  isActive: true,
  createdAt: now,
  updatedAt: now,
};

const prismaMock = {
  link: {
    findMany: vi.fn().mockResolvedValue([link]),
    count: vi.fn().mockResolvedValue(1),
    create: vi.fn().mockResolvedValue(link),
  },
  auditLog: { create: vi.fn().mockResolvedValue({}) },
  $disconnect: vi.fn(),
};

describe('links (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;

  const tokenFor = (roles: Role[]): string =>
    jwt.sign({ sub: '0b9e7f3a-1c2d-4e5f-8a9b-0c1d2e3f4a5b', roles });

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

  it('GET /api/v1/links herkese açıktır ve { data } zarfında döner', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/links').expect(200);

    expect(response.body.data[0]).toMatchObject({
      title: 'OBS',
      createdAt: '2026-10-01T09:00:00.000Z',
    });
  });

  it('admin uç noktası token olmadan 401 UNAUTHORIZED döner', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/admin/links').expect(401);

    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('öğrenci rolüyle 403 FORBIDDEN döner', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/admin/links')
      .set('Authorization', `Bearer ${tokenFor([Role.STUDENT])}`)
      .expect(403);

    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('admin rolüyle sayfalı liste döner', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/admin/links?page=1&limit=10')
      .set('Authorization', `Bearer ${tokenFor([Role.ADMIN])}`)
      .expect(200);

    expect(response.body.meta).toEqual({ page: 1, limit: 10, total: 1 });
  });

  it('geçersiz gövde 400 VALIDATION_FAILED ve alan ayrıntısı döner', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/links')
      .set('Authorization', `Bearer ${tokenFor([Role.ADMIN])}`)
      .send({ title: 'O', url: 'adres-degil', bilinmeyenAlan: true })
      .expect(400);

    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    const fields = (response.body.error.details as { field: string }[]).map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['title', 'url', 'bilinmeyenAlan']));
  });
});
