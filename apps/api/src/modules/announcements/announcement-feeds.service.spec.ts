import type { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import { AnnouncementFeedsService, feedKeyOf } from './announcement-feeds.service.js';
import type { WebPageFetcher } from './web-page.fetcher.js';

const NOW = new Date();
const KEY = 'bilgisayarmf.firat.edu.tr';
const ORIGIN = `https://${KEY}`;

/** Bölüm sitesi liste sayfası (gerçek işaretlemenin kısaltılmışı) */
function listPage(items: { id: number; title: string; date: Date }[]): string {
  const cards = items
    .map(
      (i) => `<a href="${ORIGIN}/announcements-detail/${i.id}" style="display:flex">
        <div class="news-section-card-right-title"><p>${i.title}</p></div>
        <div class="news-section-card-right-explanation"><p>Kısa metin</p></div>
        <div class="news-section-card-left-date"><p>Pts Eki 5</p></div></a>`,
    )
    .join('');
  const side = items
    .map(
      (i) => `<a href="${ORIGIN}/announcements-detail/${i.id}"><div class="other-news-card-title">
        <p>${i.title}</p><span>${i.date.getUTCDate()}.${i.date.getUTCMonth() + 1}.${i.date.getUTCFullYear()}</span></div></a>`,
    )
    .join('');
  return `<div class="news-section">${cards}</div><div class="other-news">${side}</div>`;
}

const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000);

function feedRow(overrides: Record<string, unknown> = {}) {
  return {
    key: KEY,
    kind: 'DEPARTMENT',
    url: `${ORIGIN}/announcements-all`,
    lastSyncedAt: null,
    lastSuccessAt: null,
    lastError: null,
    lastRequestedAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function setup() {
  let idSeq = 0;
  const prisma = {
    profile: {
      findUnique: vi.fn(),
      findMany: vi.fn().mockResolvedValue([{ userId: 'u1' }, { userId: 'u2' }]),
    },
    department: {
      findMany: vi
        .fn()
        .mockResolvedValue([
          { id: 'd1', name: 'Bilgisayar Mühendisliği', websiteUrl: `${ORIGIN}/` },
        ]),
    },
    announcementFeed: {
      upsert: vi.fn(),
      update: vi.fn().mockResolvedValue({}),
      findUnique: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
    },
    externalAnnouncement: {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi
        .fn()
        .mockImplementation(({ data }: { data: { title: string; publishedAt: Date } }) =>
          Promise.resolve({ id: `e${++idSeq}`, title: data.title, publishedAt: data.publishedAt }),
        ),
      update: vi.fn().mockResolvedValue({}),
      count: vi.fn().mockResolvedValue(0),
    },
    announcement: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) },
  };
  const notifications = { notify: vi.fn().mockResolvedValue(2) };
  const fetcher = { get: vi.fn() };
  const config = { get: vi.fn().mockReturnValue('test') };
  const service = new AnnouncementFeedsService(
    prisma as unknown as PrismaService,
    notifications as unknown as NotificationsService,
    fetcher as unknown as WebPageFetcher,
    config as unknown as ConfigService,
  );
  return { service, prisma, notifications, fetcher };
}

describe('AnnouncementFeedsService', () => {
  let ctx: ReturnType<typeof setup>;
  beforeEach(() => {
    ctx = setup();
  });

  it('site adresinden anahtar çıkarır', () => {
    expect(feedKeyOf('https://BilgisayarMF.firat.edu.tr/')).toBe(KEY);
    expect(feedKeyOf('yanlış adres')).toBeNull();
  });

  it('profilde bölüm yoksa NO_DEPARTMENT, bölümün sitesi yoksa NO_WEBSITE döner', async () => {
    ctx.prisma.profile.findUnique.mockResolvedValueOnce({ department: null });
    expect((await ctx.service.departmentFeed('u1')).state).toBe('NO_DEPARTMENT');
    ctx.prisma.profile.findUnique.mockResolvedValueOnce({
      department: { id: 'd1', name: 'Tıp', faculty: 'Tıp Fakültesi', websiteUrl: null },
    });
    const result = await ctx.service.departmentFeed('u1');
    expect(result).toMatchObject({ state: 'NO_WEBSITE', department: { name: 'Tıp' }, items: [] });
    expect(ctx.fetcher.get).not.toHaveBeenCalled();
  });

  it('ilk açılışta siteyi bekleyerek iki sayfa okur, bildirim göndermez', async () => {
    ctx.prisma.profile.findUnique.mockResolvedValue({
      department: {
        id: 'd1',
        name: 'Bilgisayar Mühendisliği',
        faculty: 'Mühendislik Fakültesi',
        websiteUrl: ORIGIN,
      },
    });
    ctx.prisma.announcementFeed.upsert.mockResolvedValue(feedRow());
    ctx.prisma.announcementFeed.findUnique.mockResolvedValue(
      feedRow({ lastSyncedAt: NOW, lastSuccessAt: NOW }),
    );
    // Okuma sırasında yeni duyuru eklenmiş: 2 numara iki sayfada da var
    ctx.fetcher.get
      .mockResolvedValueOnce(
        listPage([
          { id: 3, title: 'Üç', date: daysAgo(0) },
          { id: 2, title: 'İki', date: daysAgo(1) },
        ]),
      )
      .mockResolvedValueOnce(
        listPage([
          { id: 2, title: 'İki', date: daysAgo(1) },
          { id: 1, title: 'Bir', date: daysAgo(2) },
        ]),
      );

    const result = await ctx.service.departmentFeed('u1');

    expect(ctx.fetcher.get.mock.calls.map((c) => c[0])).toEqual([
      `${ORIGIN}/announcements-all`,
      `${ORIGIN}/announcements-all/2`,
    ]);
    expect(ctx.prisma.externalAnnouncement.create).toHaveBeenCalledTimes(3);
    expect(ctx.prisma.announcementFeed.update).toHaveBeenCalledWith({
      where: { key: KEY },
      data: expect.objectContaining({ lastError: null, lastSuccessAt: expect.any(Date) }),
    });
    expect(ctx.notifications.notify).not.toHaveBeenCalled();
    expect(result).toMatchObject({ state: 'OK', failing: false, syncedAt: NOW.toISOString() });
  });

  it('sonraki okumada yeni duyuru bölüm öğrencilerine bildirilir; eski ve bilinenler bildirilmez', async () => {
    ctx.prisma.announcementFeed.findMany.mockResolvedValue([
      feedRow({ lastSyncedAt: daysAgo(1), lastSuccessAt: daysAgo(1) }),
    ]);
    ctx.prisma.externalAnnouncement.findMany.mockResolvedValueOnce([{ sourceId: 2, title: 'İki' }]);
    ctx.fetcher.get.mockResolvedValueOnce(
      listPage([
        { id: 9, title: 'Staj defteri teslimi', date: daysAgo(0) },
        { id: 8, title: 'Çok eski ama yeni görülen', date: daysAgo(10) },
        { id: 2, title: 'İki', date: daysAgo(1) },
      ]),
    );

    expect(await ctx.service.syncStale()).toBe(1);

    expect(ctx.fetcher.get).toHaveBeenCalledTimes(1);
    expect(ctx.prisma.externalAnnouncement.create).toHaveBeenCalledTimes(2);
    expect(ctx.prisma.externalAnnouncement.update).toHaveBeenCalledTimes(1);
    expect(ctx.notifications.notify).toHaveBeenCalledWith(['u1', 'u2'], {
      type: 'ANNOUNCEMENT',
      title: 'Staj defteri teslimi',
      body: 'Bilgisayar Mühendisliği · bölüm duyurusu',
      route: '/announcements/web/e1',
    });
  });

  it('site açılmazsa hatayı kaydeder, eldeki duyurulara dokunmaz', async () => {
    ctx.prisma.announcementFeed.findMany.mockResolvedValue([feedRow({ lastSyncedAt: null })]);
    ctx.fetcher.get.mockRejectedValueOnce(new Error('Site 503 yanıtı verdi'));
    await ctx.service.syncStale();
    expect(ctx.prisma.externalAnnouncement.create).not.toHaveBeenCalled();
    expect(ctx.prisma.announcementFeed.update).toHaveBeenCalledWith({
      where: { key: KEY },
      data: { lastSyncedAt: expect.any(Date), lastError: 'Site 503 yanıtı verdi' },
    });
  });

  it('tanınmayan sayfa hata sayılır; duyurusu olmayan bölüm sayfası başarılıdır', async () => {
    ctx.prisma.announcementFeed.findMany.mockResolvedValue([feedRow()]);
    ctx.fetcher.get.mockResolvedValueOnce('<html>Bakım çalışması</html>');
    await ctx.service.syncStale();
    expect(ctx.prisma.announcementFeed.update).toHaveBeenLastCalledWith({
      where: { key: KEY },
      data: expect.objectContaining({ lastError: expect.stringContaining('tanınmadı') }),
    });

    ctx.fetcher.get.mockResolvedValue('<div class="news-section"></div>');
    await ctx.service.syncStale();
    expect(ctx.prisma.announcementFeed.update).toHaveBeenLastCalledWith({
      where: { key: KEY },
      data: expect.objectContaining({ lastError: null }),
    });
  });

  it('yakın zamanda okunan site tekrar okunmaz', async () => {
    ctx.prisma.announcementFeed.findMany.mockResolvedValue([
      feedRow({ lastSyncedAt: NOW, lastSuccessAt: NOW }),
    ]);
    expect(await ctx.service.syncStale()).toBe(0);
    expect(ctx.fetcher.get).not.toHaveBeenCalled();
  });

  it('Üniversite sekmesi: sabitlenen panel duyurusu başta, gerisi tarih sırasıyla karışık', async () => {
    ctx.prisma.announcementFeed.upsert.mockResolvedValue(
      feedRow({
        key: 'www.firat.edu.tr',
        kind: 'UNIVERSITY',
        lastSyncedAt: NOW,
        lastSuccessAt: NOW,
      }),
    );
    const app = (id: string, isPinned: boolean, at: Date) => ({
      id,
      title: id,
      body: 'metin',
      category: 'CAMPUS',
      unit: 'Kampüs Uygulaması',
      isPinned,
      publishedAt: at,
    });
    ctx.prisma.announcement.findMany.mockResolvedValue([
      app('sabit', true, daysAgo(5)),
      app('panel', false, daysAgo(2)),
    ]);
    ctx.prisma.announcement.count.mockResolvedValue(2);
    ctx.prisma.externalAnnouncement.findMany.mockResolvedValue([
      {
        id: 'w1',
        feedKey: 'www.firat.edu.tr',
        sourceId: 7616,
        url: 'https://www.firat.edu.tr/page/announcement/x-7616',
        title: 'site',
        summary: '',
        imageUrl: null,
        publishedAt: daysAgo(1),
        feed: { kind: 'UNIVERSITY' },
      },
    ]);
    ctx.prisma.externalAnnouncement.count.mockResolvedValue(1);

    const result = await ctx.service.universityFeed({ page: 1, limit: 2, skip: 0 } as never);

    expect(result.items.map((i) => i.announcement?.id ?? i.web?.id)).toEqual(['sabit', 'w1']);
    expect(result.meta.total).toBe(3);
  });
});
