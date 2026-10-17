import {
  HttpStatus,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { foldSearchText } from '@kampus/shared';
import { AppException, Paginated } from '../../common/index.js';
import type { AnnouncementFeed, Prisma } from '../../generated/prisma/client.js';
import { AnnouncementFeedKind, NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { AnnouncementsErrorCode } from './announcements.errors.js';
import { departmentWhere, generalWhere } from './announcements.service.js';
import { toAnnouncementSummaryDto } from './dto/announcement.dto.js';
import {
  type AnnouncementFeedAdminDto,
  type DepartmentFeedDto,
  toWebAnnouncementDetailDto,
  toWebAnnouncementDto,
  type UniversityFeedItemDto,
  type UniversityFeedQueryDto,
  type WebAnnouncementDetailDto,
} from './dto/web-announcement.dto.js';
import {
  type ParsedListItem,
  parseDepartmentDetail,
  parseDepartmentList,
  parseUniversityDetail,
  parseUniversityList,
} from './firat-html.js';
import { WebPageFetcher } from './web-page.fetcher.js';

/** Üniversitenin ana sitesindeki duyurular */
export const UNIVERSITY_FEED = {
  key: 'www.firat.edu.tr',
  url: 'https://www.firat.edu.tr/tr/page/announcement',
} as const;

const MINUTE = 60_000;
/** Bu kadar eski okunan site, açıldığında arka planda yeniden okunur */
const SYNC_TTL_MS = 30 * MINUTE;
/** Okunamayan site en erken bu kadar sonra tekrar denenir */
const RETRY_AFTER_ERROR_MS = 5 * MINUTE;
/** Çekip yenilemede site en fazla dakikada bir okunur */
const FORCE_MIN_MS = MINUTE;
/** Arka plan kontrol aralığı */
const BACKGROUND_INTERVAL_MS = 10 * MINUTE;
/** Son 14 günde kimsenin açmadığı bölüm sitesi arka planda okunmaz */
const ACTIVE_WINDOW_MS = 14 * 24 * 60 * MINUTE;
/** Ayrıntı metni bu kadar eskiyse yeniden okunur (duyuru güncellenmiş olabilir) */
const DETAIL_TTL_MS = 12 * 60 * MINUTE;
/** Bundan eski "yeni" duyuru için bildirim gönderilmez (ör. 2. sayfadan gelen eski kayıt) */
const NOTIFY_MAX_AGE_MS = 3 * 24 * 60 * MINUTE;
const DEPARTMENT_FEED_LIMIT = 50;
/** "Bölümüm" sekmesinde gösterilen, personelin yazdığı en yeni uygulama duyurusu sayısı */
const DEPARTMENT_APP_LIMIT = 20;

/** "https://bilgisayarmf.firat.edu.tr/" → "bilgisayarmf.firat.edu.tr" */
export function feedKeyOf(websiteUrl: string): string | null {
  try {
    return new URL(websiteUrl).host.toLowerCase() || null;
  } catch {
    return null;
  }
}

const originOf = (url: string) => new URL(url).origin;

/** Listenin N. sayfası: bölüm sitesi /announcements-all/N, ana site ?page=N */
function pageUrl(feed: AnnouncementFeed, page: number): string {
  if (page === 1) return feed.url;
  if (feed.kind === AnnouncementFeedKind.DEPARTMENT) return `${feed.url}/${page}`;
  const url = new URL(feed.url);
  url.searchParams.set('page', String(page));
  return url.toString();
}

const feedInclude = { feed: { select: { kind: true } } } as const;

/**
 * Bölüm ve üniversite sitelerindeki duyuruları okur ve saklar. Sahibi: Üye 1
 * - Öğrenci "Bölümüm" sekmesini açınca bölüm sitesi okunur (30 dk'dan eskiyse); ilk açılışta beklenir,
 *   sonrakilerde eldeki liste hemen döner, site arka planda okunur.
 * - Sunucu 10 dakikada bir, son 14 günde açılmış siteleri ve ana siteyi yeniler.
 * - Bölüm sitesine yeni duyuru düşünce o bölümdeki öğrencilere bildirim gider (ilk okumada gitmez).
 * - Duyurunun tam metni ilk açılışta ayrıntı sayfasından okunur.
 * Siteler yalnızca okunur (GET); robots.txt tüm sitelerde okumaya izin veriyor (Ekim 2026).
 */
@Injectable()
export class AnnouncementFeedsService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(AnnouncementFeedsService.name);
  private readonly inFlight = new Map<string, Promise<void>>();
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly fetcher: WebPageFetcher,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.get<string>('NODE_ENV') === 'test') return;
    this.timer = setInterval(() => {
      this.syncStale().catch((error: unknown) =>
        this.logger.error('Duyuru siteleri okunamadı', error),
      );
    }, BACKGROUND_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  // ---------------------------------------------------------------- öğrenci

  /** "Bölümüm": öğrencinin bölüm sitesindeki en yeni duyurular */
  async departmentFeed(userId: string, refresh = false): Promise<DepartmentFeedDto> {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      select: {
        department: { select: { id: true, name: true, faculty: true, websiteUrl: true } },
      },
    });
    const department = profile?.department ?? null;
    const empty = { syncedAt: null, failing: false, items: [] };
    if (!department) {
      return { state: 'NO_DEPARTMENT', department: null, ...empty, announcements: [] };
    }
    // Bölümün personelinin uygulamadan yazdığı duyurular (site olmasa da gösterilir)
    const announcements = (
      await this.prisma.announcement.findMany({
        where: departmentWhere(department.id),
        orderBy: { publishedAt: 'desc' },
        take: DEPARTMENT_APP_LIMIT,
      })
    ).map(toAnnouncementSummaryDto);
    const key = department.websiteUrl ? feedKeyOf(department.websiteUrl) : null;
    if (!department.websiteUrl || !key) {
      return { state: 'NO_WEBSITE', department, ...empty, announcements };
    }

    const feed = await this.touchFeed(
      key,
      AnnouncementFeedKind.DEPARTMENT,
      `${originOf(department.websiteUrl)}/announcements-all`,
    );
    const current = await this.freshen(feed, refresh);
    const items = await this.prisma.externalAnnouncement.findMany({
      where: { feedKey: key },
      orderBy: [{ publishedAt: 'desc' }, { sourceId: 'desc' }],
      take: DEPARTMENT_FEED_LIMIT,
      include: feedInclude,
    });
    return {
      state: 'OK',
      department,
      syncedAt: current.lastSuccessAt?.toISOString() ?? null,
      failing: !!current.lastError,
      items: items.map(toWebAnnouncementDto),
      announcements,
    };
  }

  /**
   * "Üniversite": panelden yayımlanan duyurular + www.firat.edu.tr duyuruları, tarih sırasıyla.
   * Sabitlenen panel duyuruları ilk sayfanın başında durur. Kategori seçilirse yalnızca panel duyuruları.
   */
  async universityFeed(query: UniversityFeedQueryDto): Promise<Paginated<UniversityFeedItemDto>> {
    const source = query.category ? 'APP' : (query.source ?? 'ALL');
    if (source !== 'APP') {
      const feed = await this.touchFeed(
        UNIVERSITY_FEED.key,
        AnnouncementFeedKind.UNIVERSITY,
        UNIVERSITY_FEED.url,
      );
      await this.freshen(feed, query.refresh ?? false);
    }

    const appWhere: Prisma.AnnouncementWhereInput = {
      ...generalWhere(),
      ...(query.category ? { category: query.category } : {}),
    };
    const webWhere: Prisma.ExternalAnnouncementWhereInput = { feedKey: UNIVERSITY_FEED.key };
    const take = query.page * query.limit;
    const [apps, appTotal, webs, webTotal] = await Promise.all([
      source === 'WEB'
        ? Promise.resolve([])
        : this.prisma.announcement.findMany({
            where: appWhere,
            orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
            take,
          }),
      source === 'WEB' ? Promise.resolve(0) : this.prisma.announcement.count({ where: appWhere }),
      source === 'APP'
        ? Promise.resolve([])
        : this.prisma.externalAnnouncement.findMany({
            where: webWhere,
            orderBy: [{ publishedAt: 'desc' }, { sourceId: 'desc' }],
            take,
            include: feedInclude,
          }),
      source === 'APP'
        ? Promise.resolve(0)
        : this.prisma.externalAnnouncement.count({ where: webWhere }),
    ]);

    type Row = { pinned: boolean; at: number; item: UniversityFeedItemDto };
    const rows: Row[] = [
      ...apps.map((a) => ({
        pinned: a.isPinned,
        at: a.publishedAt?.getTime() ?? 0,
        item: { kind: 'APP' as const, announcement: toAnnouncementSummaryDto(a), web: null },
      })),
      ...webs.map((w) => ({
        pinned: false,
        at: w.publishedAt.getTime(),
        item: { kind: 'WEB' as const, announcement: null, web: toWebAnnouncementDto(w) },
      })),
    ].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at - a.at);

    return Paginated.of(
      rows.slice(query.skip, query.skip + query.limit).map((r) => r.item),
      appTotal + webTotal,
      query,
    );
  }

  /** Siteden okunan duyurunun ayrıntısı; metin ilk açılışta (ve 12 saatte bir) siteden okunur */
  async findWeb(id: string): Promise<WebAnnouncementDetailDto> {
    const item = await this.prisma.externalAnnouncement.findUnique({
      where: { id },
      include: feedInclude,
    });
    if (!item) {
      throw new AppException(
        AnnouncementsErrorCode.WEB_ANNOUNCEMENT_NOT_FOUND,
        'Duyuru bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
    const now = Date.now();
    if (item.detailFetchedAt && now - item.detailFetchedAt.getTime() < DETAIL_TTL_MS) {
      return toWebAnnouncementDetailDto(item);
    }
    try {
      const html = await this.fetcher.get(item.url);
      const detail =
        item.feed.kind === AnnouncementFeedKind.DEPARTMENT
          ? parseDepartmentDetail(html, item.url)
          : parseUniversityDetail(html, item.url);
      const updated = await this.prisma.externalAnnouncement.update({
        where: { id },
        data: {
          body: detail.body,
          attachments: detail.attachments as unknown as Prisma.InputJsonValue,
          detailFetchedAt: new Date(now),
        },
        include: feedInclude,
      });
      return toWebAnnouncementDetailDto(updated);
    } catch (error) {
      // Site açılmıyorsa eldeki bilgiyle döner; uygulama "tamamı sitede" der
      this.logger.warn(`Duyuru ayrıntısı okunamadı (${item.url}): ${messageOf(error)}`);
      return toWebAnnouncementDetailDto(item);
    }
  }

  // ---------------------------------------------------------------- panel

  async adminList(): Promise<AnnouncementFeedAdminDto[]> {
    await this.touchFeed(
      UNIVERSITY_FEED.key,
      AnnouncementFeedKind.UNIVERSITY,
      UNIVERSITY_FEED.url,
      false,
    );
    const [feeds, counts, departments] = await Promise.all([
      this.prisma.announcementFeed.findMany({ orderBy: [{ kind: 'desc' }, { key: 'asc' }] }),
      this.prisma.externalAnnouncement.groupBy({ by: ['feedKey'], _count: { _all: true } }),
      this.prisma.department.findMany({
        where: { websiteUrl: { not: null } },
        select: { name: true, websiteUrl: true },
      }),
    ]);
    const countOf = new Map(counts.map((c) => [c.feedKey, c._count._all]));
    return feeds.map((feed) => ({
      key: feed.key,
      kind: feed.kind,
      url: feed.url,
      departments: departments
        .filter((d) => d.websiteUrl && feedKeyOf(d.websiteUrl) === feed.key)
        .map((d) => d.name),
      itemCount: countOf.get(feed.key) ?? 0,
      lastSyncedAt: feed.lastSyncedAt?.toISOString() ?? null,
      lastSuccessAt: feed.lastSuccessAt?.toISOString() ?? null,
      lastError: feed.lastError,
      lastRequestedAt: feed.lastRequestedAt?.toISOString() ?? null,
    }));
  }

  /** Panelden "Şimdi oku" */
  async adminSync(key: string): Promise<AnnouncementFeedAdminDto> {
    const feed = await this.prisma.announcementFeed.findUnique({ where: { key } });
    if (!feed) {
      throw new AppException(
        AnnouncementsErrorCode.ANNOUNCEMENT_FEED_NOT_FOUND,
        'Bu site henüz okunmamış',
        HttpStatus.NOT_FOUND,
      );
    }
    await this.syncOnce(feed);
    const result = (await this.adminList()).find((f) => f.key === key);
    if (!result) throw new Error('Kaynak kayboldu');
    return result;
  }

  // ---------------------------------------------------------------- okuma

  /** Son 14 günde açılmış bölüm sitelerini ve ana siteyi (eskiyse) sırayla okur */
  async syncStale(now = new Date()): Promise<number> {
    const feeds = await this.prisma.announcementFeed.findMany({
      where: {
        OR: [
          { kind: AnnouncementFeedKind.UNIVERSITY },
          { lastRequestedAt: { gte: new Date(now.getTime() - ACTIVE_WINDOW_MS) } },
        ],
      },
    });
    let synced = 0;
    for (const feed of feeds) {
      if (!isStale(feed, now)) continue;
      await this.syncOnce(feed);
      synced += 1;
    }
    return synced;
  }

  private async touchFeed(
    key: string,
    kind: AnnouncementFeedKind,
    url: string,
    requested = true,
  ): Promise<AnnouncementFeed> {
    const now = new Date();
    return this.prisma.announcementFeed.upsert({
      where: { key },
      create: { key, kind, url, lastRequestedAt: requested ? now : null },
      update: requested ? { lastRequestedAt: now } : {},
    });
  }

  /** Gerekirse siteyi okur: hiç okunamamışsa bekler, eskiyse arka planda okur */
  private async freshen(feed: AnnouncementFeed, force: boolean): Promise<AnnouncementFeed> {
    const now = Date.now();
    const age = feed.lastSyncedAt ? now - feed.lastSyncedAt.getTime() : Number.POSITIVE_INFINITY;
    const neverRead = !feed.lastSuccessAt && age > RETRY_AFTER_ERROR_MS;
    if (neverRead || (force && age > FORCE_MIN_MS)) {
      await this.syncOnce(feed);
      return (await this.prisma.announcementFeed.findUnique({ where: { key: feed.key } })) ?? feed;
    }
    if (isStale(feed, new Date(now))) {
      void this.syncOnce(feed);
    }
    return feed;
  }

  /** Aynı site aynı anda iki kez okunmaz */
  private syncOnce(feed: AnnouncementFeed): Promise<void> {
    const running = this.inFlight.get(feed.key);
    if (running) return running;
    const task = this.sync(feed).finally(() => this.inFlight.delete(feed.key));
    this.inFlight.set(feed.key, task);
    return task;
  }

  private async sync(feed: AnnouncementFeed): Promise<void> {
    const now = new Date();
    const firstTime = !feed.lastSuccessAt;
    try {
      // İlk okumada iki sayfa (≈24 duyuru), sonra yalnızca ilk sayfa
      const items: ParsedListItem[] = [];
      for (const page of firstTime ? [1, 2] : [1]) {
        const url = pageUrl(feed, page);
        const html = await this.fetcher.get(url);
        const parsed =
          feed.kind === AnnouncementFeedKind.DEPARTMENT
            ? parseDepartmentList(html, originOf(feed.url), now)
            : parseUniversityList(html, url, now);
        if (page === 1 && parsed.length === 0 && !looksLikeAnnouncementPage(feed.kind, html)) {
          throw new Error('Duyuru listesi tanınmadı (site tasarımı değişmiş olabilir)');
        }
        items.push(...parsed);
        if (parsed.length === 0) break;
      }
      // Okuma arasında yeni duyuru eklenirse aynı duyuru iki sayfada da görünebilir
      const unique = [...new Map(items.map((item) => [item.sourceId, item])).values()];
      const created = await this.store(feed.key, unique);
      await this.prisma.announcementFeed.update({
        where: { key: feed.key },
        data: { lastSyncedAt: now, lastSuccessAt: now, lastError: null },
      });
      if (!firstTime && feed.kind === AnnouncementFeedKind.DEPARTMENT) {
        await this.notifyNew(feed.key, created, now);
      }
    } catch (error) {
      const message = messageOf(error);
      this.logger.warn(`${feed.key} okunamadı: ${message}`);
      await this.prisma.announcementFeed.update({
        where: { key: feed.key },
        data: { lastSyncedAt: now, lastError: message.slice(0, 300) },
      });
    }
  }

  /** Duyuruları kaydeder; yeni eklenenleri döndürür. Başlığı değişenin metni yeniden okunur. */
  private async store(
    feedKey: string,
    items: ParsedListItem[],
  ): Promise<{ id: string; title: string; publishedAt: Date }[]> {
    if (items.length === 0) return [];
    const existing = new Map(
      (
        await this.prisma.externalAnnouncement.findMany({
          where: { feedKey, sourceId: { in: items.map((i) => i.sourceId) } },
          select: { sourceId: true, title: true },
        })
      ).map((row) => [row.sourceId, row.title]),
    );
    const created: { id: string; title: string; publishedAt: Date }[] = [];
    for (const item of items) {
      const fields = {
        url: item.url,
        title: item.title,
        summary: item.summary,
        imageUrl: item.imageUrl,
        publishedAt: item.publishedAt,
        searchText: foldSearchText(`${item.title} ${item.summary}`),
      };
      const oldTitle = existing.get(item.sourceId);
      if (oldTitle === undefined) {
        const row = await this.prisma.externalAnnouncement.create({
          data: { feedKey, sourceId: item.sourceId, ...fields },
          select: { id: true, title: true, publishedAt: true },
        });
        created.push(row);
      } else {
        await this.prisma.externalAnnouncement.update({
          where: { feedKey_sourceId: { feedKey, sourceId: item.sourceId } },
          data: { ...fields, ...(oldTitle !== item.title ? { detailFetchedAt: null } : {}) },
        });
      }
    }
    return created;
  }

  /** Bölüm sitesine düşen yeni duyuruyu o bölümün öğrencilerine bildirir */
  private async notifyNew(
    feedKey: string,
    created: { id: string; title: string; publishedAt: Date }[],
    now: Date,
  ): Promise<void> {
    const recent = created.filter(
      (c) => now.getTime() - c.publishedAt.getTime() < NOTIFY_MAX_AGE_MS,
    );
    if (recent.length === 0) return;
    const departments = (
      await this.prisma.department.findMany({
        where: { websiteUrl: { not: null } },
        select: { id: true, name: true, websiteUrl: true },
      })
    ).filter((d) => d.websiteUrl && feedKeyOf(d.websiteUrl) === feedKey);
    if (departments.length === 0) return;
    const profiles = await this.prisma.profile.findMany({
      where: { departmentId: { in: departments.map((d) => d.id) } },
      select: { userId: true },
    });
    if (profiles.length === 0) return;
    const unit = departments.map((d) => d.name).join(', ');
    const [first] = recent;
    await this.notifications.notify(
      profiles.map((p) => p.userId),
      recent.length === 1 && first
        ? {
            type: NotificationType.ANNOUNCEMENT,
            title: first.title,
            body: `${unit} · bölüm duyurusu`,
            route: `/announcements/web/${first.id}`,
          }
        : {
            type: NotificationType.ANNOUNCEMENT,
            title: `${unit}: ${recent.length} yeni duyuru`,
            body: recent
              .slice(0, 3)
              .map((c) => c.title)
              .join(' · '),
            route: '/announcements',
          },
    );
  }
}

function isStale(feed: AnnouncementFeed, now: Date): boolean {
  if (!feed.lastSyncedAt) return true;
  const ttl = feed.lastError ? RETRY_AFTER_ERROR_MS : SYNC_TTL_MS;
  return now.getTime() - feed.lastSyncedAt.getTime() > ttl;
}

/** Boş liste gerçekten boş mu (ör. henüz duyurusu olmayan bölüm), yoksa sayfa mı tanınmadı? */
function looksLikeAnnouncementPage(kind: AnnouncementFeedKind, html: string): boolean {
  return kind === AnnouncementFeedKind.DEPARTMENT
    ? html.includes('news-section')
    : html.includes('blog-listing');
}

function messageOf(error: unknown): string {
  if (error instanceof Error) {
    const cause = (error as Error & { cause?: unknown }).cause;
    return cause instanceof Error ? `${error.message}: ${cause.message}` : error.message;
  }
  return String(error);
}
