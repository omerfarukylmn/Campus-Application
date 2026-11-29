import {
  HttpStatus,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { foldSearchText, LISTING_RULES, normalizeTrMobile, Role } from '@kampus/shared';
import {
  AppException,
  type AuthUser,
  ContentModerationService,
  Paginated,
  UserLifecycleService,
} from '../../common/index.js';
import type { Listing, Prisma } from '../../generated/prisma/client.js';
import { NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MediaService } from '../media/media.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { CreateListingDto, UpdateListingDto } from './dto/listing-input.dto.js';
import type {
  ListingDto,
  ListingInterestDto,
  ListingSavedDto,
  ListingSummaryDto,
  ListListingsQueryDto,
  MyListingDto,
  MyListingsQueryDto,
} from './dto/listing.dto.js';
import { ListingsErrorCode } from './listings.errors.js';
import {
  activeListingWhere,
  listingOwnerInclude,
  statusOf,
  toListingDto,
  toListingSummaryDto,
  toMyListingDto,
} from './listings.mapper.js';

const DAY = 24 * 60 * 60 * 1000;
const REMINDER_INTERVAL_MS = 60 * 60 * 1000;

export const listingNotFound = () =>
  new AppException(
    ListingsErrorCode.LISTING_NOT_FOUND,
    'Bu ilan artık yayında değil',
    HttpStatus.NOT_FOUND,
  );

const invalid = (message: string) =>
  new AppException(ListingsErrorCode.LISTING_INVALID, message, HttpStatus.BAD_REQUEST);

/** Küfür/hakaret denetimine giden ilan metinleri */
const listingTexts = (title?: string, description?: string | null) => [
  { field: 'title', place: 'İlan başlığında', text: title },
  { field: 'description', place: 'İlan açıklamasında', text: description },
];

export const listingSearchText = (l: Pick<Listing, 'title' | 'description' | 'location'>) =>
  foldSearchText(`${l.title} ${l.location} ${l.description}`);

/** "Ahmet Kaya" → "Ahmet K." (ilgilenen bildirimi; soyadı gösterilmez) */
export const shortName = (fullName: string) => {
  const parts = fullName.trim().split(/\s+/);
  const last = parts.length > 1 ? parts.at(-1) : undefined;
  return last
    ? `${parts.slice(0, -1).join(' ')} ${last.charAt(0).toLocaleUpperCase('tr-TR')}.`
    : fullName;
};

type ListingFields = Pick<
  Listing,
  'kind' | 'priceKurus' | 'condition' | 'lostType' | 'roommateGender' | 'contactMethod' | 'photos'
> & { contactPhone: string | null };

/**
 * İlanlar. Sahibi: Üye 7
 * Onaysız hemen yayınlanır ve 30 gün yayında kalır; sahibi kapatır (satıldı, bulundu ...), süresi
 * dolunca yeniden yayınlar. Şikayet edilen ilanı moderatör kaldırır (ListingsModerationService).
 * İletişim bilgisi yalnızca giriş yapanlara görünür; iletişim butonuna basan ilk kez basıyorsa
 * ilan sahibine bildirim gider.
 */
@Injectable()
export class ListingsService implements OnModuleInit, OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(ListingsService.name);
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly notifications: NotificationsService,
    private readonly lifecycle: UserLifecycleService,
    private readonly config: ConfigService,
    private readonly moderation: ContentModerationService,
  ) {}

  onModuleInit(): void {
    // Hesabı silinen öğrencinin ilanları yayından kalkar; fotoğrafları temizlikte silinir
    this.lifecycle.onUserDeleted(async (userId) => {
      const rows = await this.prisma.listing.findMany({
        where: { ownerId: userId, deletedAt: null },
        select: { photos: true },
      });
      await this.prisma.listing.updateMany({
        where: { ownerId: userId, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      await this.media.release(rows.flatMap((r) => r.photos));
    });
  }

  onApplicationBootstrap(): void {
    if (this.config.get<string>('NODE_ENV') === 'test') return;
    this.timer = setInterval(() => {
      this.remindExpiring().catch((error: unknown) =>
        this.logger.error('İlan süresi hatırlatması gönderilemedi', error),
      );
    }, REMINDER_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  // ---------------------------------------------------------------- herkes

  async list(
    query: ListListingsQueryDto,
    viewer?: AuthUser,
    now = new Date(),
  ): Promise<Paginated<ListingSummaryDto>> {
    if (query.saved && !viewer) return Paginated.of([], 0, query);
    const where: Prisma.ListingWhereInput = {
      ...activeListingWhere(now),
      ...(query.kind ? { kind: query.kind } : {}),
      ...(query.search ? { searchText: { contains: foldSearchText(query.search) } } : {}),
      ...(query.saved && viewer ? { saves: { some: { userId: viewer.id } } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.listing.count({ where }),
    ]);
    const saved = await this.savedIds(
      viewer,
      rows.map((r) => r.id),
    );
    return Paginated.of(
      rows.map((row) => toListingSummaryDto(row, saved.has(row.id))),
      total,
      query,
    );
  }

  /**
   * Yayındaki ilanı herkes, kapanmış / süresi dolmuş / kaldırılmış ilanı yalnızca sahibi ve
   * moderatörler görür. Sahibi dışında giriş yapan kişinin ilk açışı görüntülenmeyi bir artırır.
   */
  async findOne(id: string, viewer?: AuthUser, now = new Date()): Promise<ListingDto> {
    const listing = await this.prisma.listing.findFirst({
      where: { id, deletedAt: null },
      include: listingOwnerInclude,
    });
    if (!listing) throw listingNotFound();
    const isMine = viewer?.id === listing.ownerId;
    const staff = !!viewer?.roles.some((r) => r === Role.ADMIN || r === Role.MODERATOR);
    if (statusOf(listing, now) !== 'ACTIVE' && !isMine && !staff) throw listingNotFound();

    if (viewer && !isMine) {
      const { count } = await this.prisma.listingView.createMany({
        data: [{ listingId: id, userId: viewer.id }],
        skipDuplicates: true,
      });
      if (count > 0) {
        await this.prisma.listing.update({
          where: { id },
          data: { viewCount: { increment: 1 } },
        });
        listing.viewCount += 1;
      }
    }
    const [saved, activeListingCount] = await Promise.all([
      this.savedIds(viewer, [id]),
      this.prisma.listing.count({
        where: { ownerId: listing.ownerId, ...activeListingWhere(now) },
      }),
    ]);
    return toListingDto(listing, {
      now,
      saved: saved.has(id),
      viewerId: viewer?.id,
      activeListingCount,
    });
  }

  async setSaved(id: string, saved: boolean, viewer: AuthUser): Promise<ListingSavedDto> {
    if (saved) {
      const listing = await this.prisma.listing.findFirst({
        where: { id, ...activeListingWhere(new Date()) },
        select: { id: true },
      });
      if (!listing) throw listingNotFound();
      await this.prisma.savedListing.createMany({
        data: [{ userId: viewer.id, listingId: id }],
        skipDuplicates: true,
      });
    } else {
      await this.prisma.savedListing.deleteMany({ where: { userId: viewer.id, listingId: id } });
    }
    return { saved };
  }

  /** İletişim butonu: kişi başına bir kez ilan sahibine "ilgilenen var" bildirimi */
  async interest(id: string, viewer: AuthUser, now = new Date()): Promise<ListingInterestDto> {
    const listing = await this.prisma.listing.findFirst({
      where: { id, ...activeListingWhere(now) },
      select: { id: true, ownerId: true, title: true },
    });
    if (!listing) throw listingNotFound();
    if (listing.ownerId === viewer.id) {
      throw new AppException(
        ListingsErrorCode.LISTING_OWN,
        'Bu senin ilanın',
        HttpStatus.BAD_REQUEST,
      );
    }
    const { count } = await this.prisma.listingInterest.createMany({
      data: [{ listingId: id, userId: viewer.id }],
      skipDuplicates: true,
    });
    if (count === 0) return { notified: false };
    const user = await this.prisma.user.findUnique({
      where: { id: viewer.id },
      select: { fullName: true },
    });
    await this.notifications.notify([listing.ownerId], {
      type: NotificationType.LISTING,
      title: 'İlanınla ilgilenen var',
      body: `${shortName(user?.fullName ?? 'Bir öğrenci')}, "${listing.title}" ilanın için seninle iletişime geçiyor.`,
      route: `/listings/${id}`,
    });
    return { notified: true };
  }

  /** Arama: yayındaki ilanlar, yeniden eskiye */
  async search(query: string, limit: number, now = new Date()) {
    const where: Prisma.ListingWhereInput = {
      ...activeListingWhere(now),
      searchText: { contains: foldSearchText(query) },
    };
    const [total, items] = await Promise.all([
      this.prisma.listing.count({ where }),
      this.prisma.listing.findMany({ where, orderBy: { publishedAt: 'desc' }, take: limit }),
    ]);
    return { total, items };
  }

  // ---------------------------------------------------------------- ilan sahibi

  async mine(
    query: MyListingsQueryDto,
    viewer: AuthUser,
    now = new Date(),
  ): Promise<Paginated<MyListingDto>> {
    const active = (query.state ?? 'active') === 'active';
    const where: Prisma.ListingWhereInput = {
      ownerId: viewer.id,
      deletedAt: null,
      ...(active
        ? activeListingWhere(now)
        : {
            OR: [
              { hiddenAt: { not: null } },
              { closedAt: { not: null } },
              { expiresAt: { lte: now } },
            ],
          }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        orderBy: active ? { publishedAt: 'desc' } : { updatedAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.listing.count({ where }),
    ]);
    return Paginated.of(
      rows.map((row) => toMyListingDto(row, now)),
      total,
      query,
    );
  }

  async create(
    dto: CreateListingDto,
    viewer: AuthUser,
    origin: string,
    now = new Date(),
  ): Promise<ListingDto> {
    assertMayPostKind(dto.kind, viewer);
    await this.assertBelowLimit(viewer.id, now);
    const fields = this.validate({
      kind: dto.kind,
      priceKurus: dto.priceKurus ?? null,
      condition: dto.condition ?? null,
      lostType: dto.lostType ?? null,
      roommateGender: dto.roommateGender ?? null,
      contactMethod: dto.contactMethod,
      contactPhone: dto.contactPhone ?? null,
      photos: dto.photos ?? [],
    });
    await this.moderation.assertClean(listingTexts(dto.title, dto.description));
    const photos = await this.media.claim(viewer.id, fields.photos, 'LISTING', origin);
    const data = {
      title: dto.title,
      description: dto.description ?? '',
      location: dto.location,
    };
    const created = await this.prisma.listing.create({
      data: {
        ...data,
        ...fields,
        photos,
        ownerId: viewer.id,
        publishedAt: now,
        expiresAt: new Date(now.getTime() + LISTING_RULES.DURATION_DAYS * DAY),
        searchText: listingSearchText(data),
      },
      select: { id: true },
    });
    return this.findOne(created.id, viewer, now);
  }

  async update(
    id: string,
    dto: UpdateListingDto,
    viewer: AuthUser,
    origin: string,
    now = new Date(),
  ): Promise<ListingDto> {
    const listing = await this.ownedOrThrow(id, viewer);
    if (listing.hiddenAt) throw this.removed();
    const fields = this.validate({
      kind: listing.kind,
      priceKurus: dto.priceKurus !== undefined ? dto.priceKurus : listing.priceKurus,
      condition: dto.condition !== undefined ? dto.condition : listing.condition,
      lostType: dto.lostType !== undefined ? dto.lostType : listing.lostType,
      roommateGender:
        dto.roommateGender !== undefined ? dto.roommateGender : listing.roommateGender,
      contactMethod: dto.contactMethod ?? listing.contactMethod,
      contactPhone: dto.contactPhone !== undefined ? dto.contactPhone : listing.contactPhone,
      photos: dto.photos ?? listing.photos,
    });
    // Yalnızca değişen metinler denetlenir
    await this.moderation.assertClean(listingTexts(dto.title, dto.description));
    const photos = dto.photos
      ? await this.media.claim(viewer.id, fields.photos, 'LISTING', origin, listing.photos)
      : listing.photos;
    const keep = new Set(photos.map((url) => this.media.storage.keyFromUrl(url)));
    const removed = listing.photos.filter((url) => !keep.has(this.media.storage.keyFromUrl(url)));
    const next = {
      title: dto.title ?? listing.title,
      description: dto.description ?? listing.description,
      location: dto.location ?? listing.location,
    };
    await this.prisma.listing.update({
      where: { id },
      data: { ...next, ...fields, photos, searchText: listingSearchText(next) },
    });
    if (dto.photos) await this.media.release(removed);
    return this.findOne(id, viewer, now);
  }

  /** "Satıldı", "Ev arkadaşı bulundu", "Sahibine ulaştı": ilan yayından kalkar */
  async close(id: string, viewer: AuthUser, now = new Date()): Promise<MyListingDto> {
    const listing = await this.ownedOrThrow(id, viewer);
    if (statusOf(listing, now) !== 'ACTIVE') {
      throw new AppException(
        ListingsErrorCode.LISTING_NOT_ACTIVE,
        'İlan zaten yayında değil',
        HttpStatus.CONFLICT,
      );
    }
    const row = await this.prisma.listing.update({ where: { id }, data: { closedAt: now } });
    return toMyListingDto(row, now);
  }

  /** Kapanan ya da süresi dolan ilanı 30 gün daha yayına alır */
  async republish(id: string, viewer: AuthUser, now = new Date()): Promise<MyListingDto> {
    const listing = await this.ownedOrThrow(id, viewer);
    const status = statusOf(listing, now);
    if (status === 'REMOVED') throw this.removed();
    if (status === 'ACTIVE') {
      throw new AppException(
        ListingsErrorCode.LISTING_ALREADY_ACTIVE,
        'İlan zaten yayında',
        HttpStatus.CONFLICT,
      );
    }
    await this.assertBelowLimit(viewer.id, now);
    const row = await this.prisma.listing.update({
      where: { id },
      data: {
        closedAt: null,
        publishedAt: now,
        expiresAt: new Date(now.getTime() + LISTING_RULES.DURATION_DAYS * DAY),
        expiryNotifiedAt: null,
      },
    });
    return toMyListingDto(row, now);
  }

  async remove(id: string, viewer: AuthUser): Promise<void> {
    const listing = await this.ownedOrThrow(id, viewer);
    await this.prisma.listing.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.prisma.savedListing.deleteMany({ where: { listingId: id } });
    // Kaldırılmış (şikayetli) ilanın fotoğrafları kanıt olarak kalır
    if (!listing.hiddenAt) await this.media.release(listing.photos);
  }

  /** Süresi 2 gün içinde dolacak ilanların sahiplerine bir kez hatırlatma */
  async remindExpiring(now = new Date()): Promise<number> {
    const rows = await this.prisma.listing.findMany({
      where: {
        ...activeListingWhere(now),
        expiresAt: {
          gt: now,
          lte: new Date(now.getTime() + LISTING_RULES.EXPIRY_REMINDER_DAYS * DAY),
        },
        expiryNotifiedAt: null,
      },
      select: { id: true, ownerId: true, title: true },
      take: 200,
    });
    for (const row of rows) {
      const { count } = await this.prisma.listing.updateMany({
        where: { id: row.id, expiryNotifiedAt: null },
        data: { expiryNotifiedAt: now },
      });
      if (count === 0) continue;
      await this.notifications.notify([row.ownerId], {
        type: NotificationType.LISTING,
        title: 'İlanının süresi doluyor',
        body: `"${row.title}" 2 gün içinde yayından kalkacak. Hâlâ geçerliyse İlanlarım'dan yeniden yayınla.`,
        route: '/listings/mine',
      });
    }
    return rows.length;
  }

  // ---------------------------------------------------------------- yardımcılar

  /** Türe göre zorunlu ve yasak alanlar; telefon sadeleştirilir */
  validate(input: ListingFields): ListingFields {
    const out = { ...input };
    switch (input.kind) {
      case 'ITEM':
        if (input.priceKurus === null) throw invalid('Fiyat yaz (ücretsizse 0)');
        if (!input.condition) throw invalid('Eşyanın durumunu seç');
        if (input.photos.length < LISTING_RULES.ITEM_PHOTOS_MIN)
          throw invalid('En az 1 fotoğraf ekle');
        out.lostType = null;
        out.roommateGender = null;
        break;
      case 'ROOMMATE':
        if (!input.priceKurus) throw invalid('Aylık kira payını yaz');
        if (!input.roommateGender) throw invalid('Kimi aradığını seç (kız, erkek, fark etmez)');
        out.condition = null;
        out.lostType = null;
        break;
      case 'LOST':
        if (!input.lostType) throw invalid('Kaybettin mi, buldun mu? Seç');
        out.priceKurus = null;
        out.condition = null;
        out.roommateGender = null;
        break;
    }
    if (input.contactMethod === 'EMAIL') {
      out.contactPhone = null;
    } else {
      const phone = input.contactPhone ? normalizeTrMobile(input.contactPhone) : null;
      if (!phone) throw invalid('Geçerli bir cep telefonu yaz (05xx xxx xx xx)');
      out.contactPhone = phone;
    }
    return out;
  }

  private async assertBelowLimit(ownerId: string, now: Date): Promise<void> {
    const active = await this.prisma.listing.count({
      where: { ownerId, ...activeListingWhere(now) },
    });
    if (active >= LISTING_RULES.ACTIVE_MAX_PER_USER) {
      throw new AppException(
        ListingsErrorCode.LISTING_LIMIT_REACHED,
        `Aynı anda en fazla ${LISTING_RULES.ACTIVE_MAX_PER_USER} ilan yayında olabilir; birini kapatıp tekrar dene`,
        HttpStatus.CONFLICT,
      );
    }
  }

  private async ownedOrThrow(id: string, viewer: AuthUser): Promise<Listing> {
    const listing = await this.prisma.listing.findFirst({ where: { id, deletedAt: null } });
    if (!listing) throw listingNotFound();
    if (listing.ownerId !== viewer.id) {
      throw new AppException(
        ListingsErrorCode.LISTING_FORBIDDEN,
        'Bu ilan senin değil',
        HttpStatus.FORBIDDEN,
      );
    }
    return listing;
  }

  private removed() {
    return new AppException(
      ListingsErrorCode.LISTING_REMOVED,
      'İlan moderatörler tarafından kaldırıldı; düzenlenemez',
      HttpStatus.CONFLICT,
    );
  }

  private async savedIds(viewer: AuthUser | undefined, ids: string[]): Promise<Set<string>> {
    if (!viewer || ids.length === 0) return new Set();
    const rows = await this.prisma.savedListing.findMany({
      where: { userId: viewer.id, listingId: { in: ids } },
      select: { listingId: true },
    });
    return new Set(rows.map((r) => r.listingId));
  }
}

/**
 * Ev arkadaşı ilanı öğrenciye özeldir: personel (öğrenci rolü olmayan) veremez. Eşya ve kayıp
 * eşya ilanını herkes verebilir. Yönetici her şeye erişir.
 */
function assertMayPostKind(kind: CreateListingDto['kind'], viewer: AuthUser): void {
  if (kind !== 'ROOMMATE') return;
  if (viewer.roles.includes(Role.STUDENT) || viewer.roles.includes(Role.ADMIN)) return;
  throw new AppException(
    ListingsErrorCode.LISTING_STUDENTS_ONLY,
    'Ev arkadaşı ilanını yalnızca öğrenciler verebilir',
    HttpStatus.FORBIDDEN,
  );
}
