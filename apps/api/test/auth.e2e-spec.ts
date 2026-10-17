import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@kampus/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { MailService } from '../src/common/index.js';
import { hashPassword } from '../src/modules/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * auth, profile ve users uç noktaları: doğrulama, yetki ve hata biçimi gerçek uygulamadaki gibi;
 * veritabanı ve e-posta sahte.
 */
const prismaMock = {
  user: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    findMany: vi.fn().mockResolvedValue([]),
    count: vi.fn().mockResolvedValue(0),
  },
  department: {
    findMany: vi.fn().mockResolvedValue([
      {
        id: 'd1',
        name: 'Bilgisayar Mühendisliği',
        faculty: 'Mühendislik Fakültesi',
        sortOrder: 0,
        isActive: true,
      },
    ]),
    findFirst: vi.fn(),
  },
  refreshToken: {
    findUnique: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue({}),
    updateMany: vi.fn().mockResolvedValue({ count: 1 }),
  },
  emailCode: {
    findFirst: vi.fn().mockResolvedValue(null),
    updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    create: vi.fn().mockResolvedValue({}),
  },
  auditLog: { create: vi.fn().mockResolvedValue({}) },
  $disconnect: vi.fn(),
};
const mailMock = { send: vi.fn().mockResolvedValue(undefined) };

describe('auth (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;
  const tokenFor = (roles: Role[]) =>
    jwt.sign({ sub: '0b9e7f3a-1c2d-4e5f-8a9b-0c1d2e3f4a5b', roles });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .overrideProvider(MailService)
      .useValue(mailMock)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    jwt = app.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('kayıt: üniversite dışı e-posta 400 EMAIL_NOT_UNIVERSITY', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Ayşe Yılmaz',
        email: 'ayse@gmail.com',
        password: 'kampus2026',
        kvkkAccepted: true,
      })
      .expect(400);
    expect(response.body.error.code).toBe('EMAIL_NOT_UNIVERSITY');
  });

  it('kayıt: yeni hesap 201 ve e-postaya 6 haneli kod gider', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    prismaMock.user.create.mockImplementationOnce(({ data }) =>
      Promise.resolve({ id: 'u1', ...data }),
    );

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Ayşe Yılmaz',
        email: 'ayse.yilmaz@firat.edu.tr',
        password: 'kampus2026',
        kvkkAccepted: true,
      })
      .expect(201);

    expect(response.body.data.email).toBe('ayse.yilmaz@firat.edu.tr');
    expect(mailMock.send.mock.calls.at(-1)![0].text).toMatch(/\n\d{6}\n/);
  });

  it('giriş: doğru şifreyle 200 ve oturum', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 'u1',
      email: 'ayse.yilmaz@firat.edu.tr',
      fullName: 'Ayşe Yılmaz',
      passwordHash: await hashPassword('kampus2026'),
      isEmailVerified: true,
      lockedUntil: null,
      suspendedAt: null,
      deletedAt: null,
      roles: [{ role: Role.STUDENT }],
    });
    prismaMock.user.update.mockImplementationOnce(({ where }) =>
      Promise.resolve({
        id: where.id,
        email: 'ayse.yilmaz@firat.edu.tr',
        fullName: 'Ayşe Yılmaz',
        roles: [{ role: Role.STUDENT }],
      }),
    );

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'Ayse.Yilmaz@firat.edu.tr', password: 'kampus2026' })
      .expect(200);

    expect(response.body.data.user).toMatchObject({ id: 'u1', roles: ['STUDENT'] });
    const payload = jwt.verify<{ sub: string; roles: string[] }>(response.body.data.accessToken);
    expect(payload).toMatchObject({ sub: 'u1', roles: ['STUDENT'] });
  });

  it('giriş: kayıtlı olmayan e-posta 401 INVALID_CREDENTIALS', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'yok@firat.edu.tr', password: 'kampus2026' })
      .expect(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('yenileme: tanınmayan anahtar 401 REFRESH_TOKEN_INVALID', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: 'x'.repeat(43) })
      .expect(401);
    expect(response.body.error.code).toBe('REFRESH_TOKEN_INVALID');
  });

  it('doğrulama kodu 6 hane değilse 400 VALIDATION_FAILED', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ email: 'ayse.yilmaz@firat.edu.tr', code: '12ab' })
      .expect(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('bölüm listesi herkese açık', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/profile/departments')
      .expect(200);
    expect(response.body.data[0]).toMatchObject({ name: 'Bilgisayar Mühendisliği' });
  });

  it('profil token olmadan 401', async () => {
    await request(app.getHttpServer()).get('/api/v1/profile/me').expect(401);
  });

  it('profil ve kapak fotoğrafı adres olmalı', async () => {
    const response = await request(app.getHttpServer())
      .patch('/api/v1/profile/me')
      .set('Authorization', `Bearer ${tokenFor([Role.STUDENT])}`)
      .send({ avatarUrl: 'dosya.jpg', coverUrl: 42 })
      .expect(400);
    const fields = response.body.error.details.map((d: { field: string }) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['avatarUrl', 'coverUrl']));
  });

  it('hesap silme onaysız 400', async () => {
    const response = await request(app.getHttpServer())
      .delete('/api/v1/profile/me')
      .set('Authorization', `Bearer ${tokenFor([Role.STUDENT])}`)
      .send({ confirm: false })
      .expect(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('kullanıcı yönetimi öğrenciye 403, admine 200', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${tokenFor([Role.STUDENT])}`)
      .expect(403);
    const response = await request(app.getHttpServer())
      .get('/api/v1/admin/users?status=suspended')
      .set('Authorization', `Bearer ${tokenFor([Role.ADMIN])}`)
      .expect(200);
    expect(response.body.meta).toEqual({ page: 1, limit: 20, total: 0 });
  });
});
