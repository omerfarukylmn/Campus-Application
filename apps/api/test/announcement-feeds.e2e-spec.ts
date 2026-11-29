import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Role } from '@kampus/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { WebPageFetcher } from '../src/modules/announcements/web-page.fetcher.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Bölüm ve üniversite duyuruları (sahte veritabanı, sahte site; gerçek siteye istek gitmez). */
const now = new Date();
const userId = '0b9e7f3a-1c2d-4e5f-8a9b-0c1d2e3f4a5b';
const feed = {
  key: 'bilgisayarmf.firat.edu.tr',
  kind: 'DEPARTMENT',
  url: 'https://bilgisayarmf.firat.edu.tr/announcements-all',
  lastSyncedAt: now,
  lastSuccessAt: now,
  lastError: null,
  lastRequestedAt: now,
  createdAt: now,
  updatedAt: now,
};
const item = {
  id: '7a1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c22',
  feedKey: feed.key,
  sourceId: 53769,
  url: 'https://bilgisayarmf.firat.edu.tr/announcements-detail/53769',
  title: 'Yaz Dönemi Staj Yapan Öğrencilerin Dikkatine',
  summary: 'Staj defterlerini teslim edin…',
  imageUrl: null,
  publishedAt: new Date('2026-09-24T09:00:00Z'),
  body: null,
  attachments: [],
  detailFetchedAt: null,
  searchText: 'yaz donemi staj',
  createdAt: now,
  updatedAt: now,
  feed: { kind: 'DEPARTMENT' },
};

const prismaMock = {
  profile: {
    findUnique: vi.fn().mockResolvedValue({
      department: {
        id: '5d2b8a10-3e4f-4a5b-8c6d-7e8f9a0b1c2d',
        name: 'Bilgisayar Mühendisliği',
        faculty: 'Mühendislik Fakültesi',
        websiteUrl: 'https://bilgisayarmf.firat.edu.tr',
      },
    }),
  },
  announcementFeed: {
    upsert: vi.fn().mockResolvedValue(feed),
    findMany: vi.fn().mockResolvedValue([feed]),
    findUnique: vi.fn().mockResolvedValue(feed),
    update: vi.fn().mockResolvedValue(feed),
  },
  externalAnnouncement: {
    findMany: vi.fn().mockResolvedValue([item]),
    findUnique: vi.fn().mockResolvedValue(item),
    count: vi.fn().mockResolvedValue(1),
    groupBy: vi.fn().mockResolvedValue([{ feedKey: feed.key, _count: { _all: 1 } }]),
    update: vi
      .fn()
      .mockImplementation(({ data }: { data: object }) => Promise.resolve({ ...item, ...data })),
  },
  department: {
    findMany: vi
      .fn()
      .mockResolvedValue([
        { name: 'Bilgisayar Mühendisliği', websiteUrl: 'https://bilgisayarmf.firat.edu.tr' },
      ]),
  },
  announcement: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) },
  auditLog: { create: vi.fn().mockResolvedValue({}) },
  $disconnect: vi.fn(),
};

const fetcherMock = {
  get: vi.fn().mockResolvedValue(`
    <div class="new-section-detail-date"><p> 24 .09 .2026 </p></div>
    <div class="new-section-detail-title"><h3>Yaz Dönemi Staj Yapan Öğrencilerin Dikkatine</h3></div>
    <div class="new-section-detail-explanation"><p>Staj defterlerini 16 Ekim'e kadar teslim edin.</p>
    <p><a href="/files/staj.pdf">Staj formu</a></p></div>
    <div id="files"></div>
    <div class="other-news"></div>`),
};

describe('bölüm ve üniversite duyuruları (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;
  const tokenFor = (roles: Role[]) => `Bearer ${jwt.sign({ sub: userId, roles })}`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .overrideProvider(WebPageFetcher)
      .useValue(fetcherMock)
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

  it('Bölümüm giriş ister; öğrenciye bölüm sitesindeki duyuruları döndürür', async () => {
    await http().get('/api/v1/announcement-feeds/department').expect(401);
    const response = await http()
      .get('/api/v1/announcement-feeds/department')
      .set('Authorization', tokenFor([Role.STUDENT]))
      .expect(200);
    expect(response.body.data).toMatchObject({
      state: 'OK',
      department: { name: 'Bilgisayar Mühendisliği' },
      failing: false,
      items: [
        {
          id: item.id,
          source: 'DEPARTMENT',
          sourceHost: 'bilgisayarmf.firat.edu.tr',
          title: item.title,
          publishedAt: '2026-09-24T09:00:00.000Z',
        },
      ],
    });
    // Yeni okunmuş site tekrar okunmaz
    expect(fetcherMock.get).not.toHaveBeenCalled();
  });

  it('Üniversite sekmesi herkese açık ve sayfalı', async () => {
    const response = await http()
      .get('/api/v1/announcement-feeds/university?source=WEB&limit=5')
      .expect(200);
    expect(response.body.meta).toEqual({ page: 1, limit: 5, total: 1 });
    expect(response.body.data[0]).toMatchObject({ kind: 'WEB', announcement: null });
    await http().get('/api/v1/announcement-feeds/university?source=X').expect(400);
  });

  it('ayrıntı ilk açılışta siteden okunur: metin ve ekler', async () => {
    const response = await http().get(`/api/v1/announcement-feeds/items/${item.id}`).expect(200);
    expect(fetcherMock.get).toHaveBeenCalledWith(item.url);
    expect(response.body.data).toMatchObject({
      body: "Staj defterlerini 16 Ekim'e kadar teslim edin.\n\nStaj formu",
      attachments: [
        { name: 'Staj formu', url: 'https://bilgisayarmf.firat.edu.tr/files/staj.pdf' },
      ],
    });
  });

  it('bulunamayan duyuru 404, bozuk numara 400', async () => {
    prismaMock.externalAnnouncement.findUnique.mockResolvedValueOnce(null);
    const response = await http().get(`/api/v1/announcement-feeds/items/${item.id}`).expect(404);
    expect(response.body.error.code).toBe('WEB_ANNOUNCEMENT_NOT_FOUND');
    await http().get('/api/v1/announcement-feeds/items/abc').expect(400);
  });

  it('panel: siteler listesi yalnızca admin', async () => {
    await http()
      .get('/api/v1/admin/announcement-feeds')
      .set('Authorization', tokenFor([Role.STUDENT]))
      .expect(403);
    const response = await http()
      .get('/api/v1/admin/announcement-feeds')
      .set('Authorization', tokenFor([Role.ADMIN]))
      .expect(200);
    expect(response.body.data[0]).toMatchObject({
      key: feed.key,
      departments: ['Bilgisayar Mühendisliği'],
      itemCount: 1,
    });
  });
});
