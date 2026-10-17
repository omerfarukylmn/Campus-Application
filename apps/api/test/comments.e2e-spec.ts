import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@kampus/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** comments ve reports uç noktaları: yetki, doğrulama ve yanıt biçimi (sahte veritabanıyla). */
const now = new Date('2026-10-06T09:00:00Z');
const eventId = '3f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11';
const comment = {
  id: '5f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  targetType: 'EVENT',
  targetId: eventId,
  authorId: '6f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  rating: 4,
  body: 'Amfi 2 çabuk doluyor.',
  tags: ['VENUE'],
  helpfulCount: 3,
  editedAt: null,
  hiddenAt: null,
  hiddenReason: null,
  hiddenById: null,
  createdAt: now,
  updatedAt: now,
  deletedAt: null,
  author: { id: '6f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11', fullName: 'Mert Kaya', profile: null },
  helpfulVotes: [],
  replies: [],
  _count: { replies: 0 },
};

const prismaMock = {
  comment: {
    findMany: vi.fn().mockResolvedValue([comment]),
    count: vi.fn().mockResolvedValue(1),
    findFirst: vi.fn().mockResolvedValue(null),
    groupBy: vi.fn().mockResolvedValue([{ rating: 4, _count: { _all: 1 } }]),
  },
  report: { groupBy: vi.fn().mockResolvedValue([]) },
  // Yorumun bağlı olduğu etkinlik (cevaplardaki "yetkili" rozeti için sahipler okunur)
  event: { findMany: vi.fn().mockResolvedValue([]) },
  $disconnect: vi.fn(),
};

describe('yorumlar ve şikayetler (e2e)', () => {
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

  it('GET /comments herkese açık; yazar ve faydalı bilgisiyle döner', async () => {
    const response = await http()
      .get(`/api/v1/comments?targetType=EVENT&targetId=${eventId}&order=helpful`)
      .expect(200);
    expect(response.body.meta).toEqual({ page: 1, limit: 20, total: 1 });
    expect(response.body.data[0]).toMatchObject({
      body: 'Amfi 2 çabuk doluyor.',
      rating: 4,
      helpfulCount: 3,
      helpful: false,
      mine: false,
      author: { fullName: 'Mert Kaya', avatarUrl: null },
      createdAt: '2026-10-06T09:00:00.000Z',
      replyCount: 0,
      replies: [],
    });
  });

  it('cevap yazmak, düzenlemek ve profil sayfası giriş ister; boş cevap 400', async () => {
    await http().post(`/api/v1/comments/${comment.id}/replies`).send({ body: 'Selam' }).expect(401);
    await http().patch(`/api/v1/comments/replies/${comment.id}`).send({ body: 'x' }).expect(401);
    await http().get(`/api/v1/users/${comment.authorId}`).expect(401);
    await http()
      .post(`/api/v1/comments/${comment.id}/replies`)
      .set('Authorization', as([Role.STUDENT]))
      .send({ body: ' ' })
      .expect(400);
  });

  it('GET /comments/summary: ortalama ve dağılım', async () => {
    const response = await http()
      .get(`/api/v1/comments/summary?targetType=EVENT&targetId=${eventId}`)
      .expect(200);
    expect(response.body.data).toMatchObject({
      average: 4,
      ratingCount: 1,
      distribution: [0, 1, 0, 0, 0],
      myComment: null,
    });
  });

  it('geçersiz tür, sıralama ve kimlik 400', async () => {
    await http().get(`/api/v1/comments?targetType=LISTING&targetId=${eventId}`).expect(400);
    await http()
      .get(`/api/v1/comments?targetType=EVENT&targetId=${eventId}&order=best`)
      .expect(400);
    await http().get('/api/v1/comments?targetType=EVENT&targetId=abc').expect(400);
  });

  it('yazmak, oy vermek, yorumlarım ve şikayet giriş ister', async () => {
    await http().post('/api/v1/comments').send({}).expect(401);
    await http().post(`/api/v1/comments/${comment.id}/helpful`).expect(401);
    await http().get('/api/v1/comments/mine').expect(401);
    await http().post('/api/v1/reports').send({}).expect(401);
  });

  it('puan 1–5 dışında ve bilinmeyen alan 400 VALIDATION_FAILED', async () => {
    const auth = as([Role.STUDENT]);
    const response = await http()
      .post('/api/v1/comments')
      .set('Authorization', auth)
      .send({ targetType: 'EVENT', targetId: eventId, rating: 6 })
      .expect(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    await http()
      .post('/api/v1/comments')
      .set('Authorization', auth)
      .send({ targetType: 'EVENT', targetId: eventId, rating: 4, authorId: comment.authorId })
      .expect(400);
  });

  it('olmayan yorumu düzenlemek 404', async () => {
    const response = await http()
      .patch(`/api/v1/comments/${comment.id}`)
      .set('Authorization', as([Role.STUDENT]))
      .send({ rating: 3 })
      .expect(404);
    expect(response.body.error.code).toBe('COMMENT_NOT_FOUND');
  });

  it('şikayet nedeni ve türü doğrulanır', async () => {
    const auth = as([Role.STUDENT]);
    await http()
      .post('/api/v1/reports')
      .set('Authorization', auth)
      .send({ targetType: 'COMMENT', targetId: comment.id, reason: 'BORING' })
      .expect(400);
    await http()
      .post('/api/v1/reports')
      .set('Authorization', auth)
      .send({ targetType: 'EVENT', targetId: eventId, reason: 'SPAM' })
      .expect(400);
  });

  it('moderasyon: öğrenci ve kulüp yöneticisi 403, moderatör girer', async () => {
    await http()
      .get('/api/v1/admin/reports')
      .set('Authorization', as([Role.STUDENT]))
      .expect(403);
    await http()
      .get('/api/v1/admin/comments')
      .set('Authorization', as([Role.STUDENT]))
      .expect(403);
    const response = await http()
      .get('/api/v1/admin/reports')
      .set('Authorization', as([Role.MODERATOR]))
      .expect(200);
    expect(response.body).toEqual({ data: [], meta: { page: 1, limit: 20, total: 0 } });
  });

  it('kaldırma gerekçesi en az 10 karakter', async () => {
    await http()
      .post(`/api/v1/admin/comments/${comment.id}/hide`)
      .set('Authorization', as([Role.MODERATOR]))
      .send({ reason: 'kısa' })
      .expect(400);
  });
});
