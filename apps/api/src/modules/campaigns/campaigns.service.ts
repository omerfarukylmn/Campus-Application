import { HttpStatus, Injectable } from '@nestjs/common';
import { CAMPAIGN_RULES, foldSearchText, Role } from '@kampus/shared';
import { AppException, type AuthUser, AuditService, Paginated } from '../../common/index.js';
import type { Campaign, Prisma } from '../../generated/prisma/client.js';
import { ApprovalStatus, NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { activeBusinessWhere, BusinessesService } from './businesses.service.js';
import { CampaignsErrorCode } from './campaigns.errors.js';
import type {
  AdminListCampaignsQueryDto,
  CreateCampaignDto,
  ListCampaignsQueryDto,
  ManagedCampaignsQueryDto,
  UpdateCampaignDto,
} from './dto/campaign-input.dto.js';
import {
  type CampaignAdminDto,
  campaignAdminInclude,
  type CampaignDto,
  type ReminderDto,
  type CampaignSummaryDto,
  type ManagedCampaignDto,
  toCampaignAdminDto,
  toCampaignDto,
  toCampaignSummaryDto,
  toManagedCampaignDto,
} from './dto/campaign.dto.js';

const DAY = 24 * 60 * 60 * 1000;

/** Öğrencilere görünen kampanya: onaylı, işletmesi etkin ve şu an geçerli */
export const liveWhere = (now: Date) =>
  ({
    status: ApprovalStatus.APPROVED,
    deletedAt: null,
    startsAt: { lte: now },
    endsAt: { gt: now },
    business: activeBusinessWhere,
  }) satisfies Prisma.CampaignWhereInput;

const campaignSearchText = (c: Pick<Campaign, 'title' | 'discountLabel' | 'description'>) =>
  foldSearchText(`${c.title} ${c.discountLabel} ${c.description}`);

const notFound = () =>
  new AppException(
    CampaignsErrorCode.CAMPAIGN_NOT_FOUND,
    'Kampanya bulunamadı',
    HttpStatus.NOT_FOUND,
  );

const REVIEWERS: Role[] = [Role.ADMIN, Role.MODERATOR];

type ReminderRow = Prisma.CampaignReminderGetPayload<{
  include: { campaign: { include: { business: true } } };
}>;

/** Hatırlatmaları kampanyaya göre toplar: tek bildirim isteği, çok alıcı */
function groupByCampaign(rows: ReminderRow[]) {
  const groups = new Map<string, { campaign: ReminderRow['campaign']; userIds: string[] }>();
  for (const row of rows) {
    const group = groups.get(row.campaignId) ?? { campaign: row.campaign, userIds: [] };
    group.userIds.push(row.userId);
    groups.set(row.campaignId, group);
  }
  return [...groups.values()].map((g) => [g.campaign, g.userIds] as const);
}

/**
 * Kampanyalar. Sahibi: Üye 5
 * İşletme sahibi yazar ve onaya gönderir; SKS (admin, moderatör) onaylar ya da gerekçeyle reddeder.
 * Onaylanınca sahiplere ve (kampanya başladıysa) CAMPAIGN bildirimini açık tutan herkese duyurulur.
 * İndirim kodu yalnızca giriş yapanlara gösterilir.
 */
@Injectable()
export class CampaignsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly businesses: BusinessesService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {}

  async list(
    query: ListCampaignsQueryDto,
    now = new Date(),
  ): Promise<Paginated<CampaignSummaryDto>> {
    const where: Prisma.CampaignWhereInput = {
      ...liveWhere(now),
      ...(query.businessId ? { businessId: query.businessId } : {}),
      ...(query.category ? { business: { ...activeBusinessWhere, category: query.category } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        include: { business: true },
        orderBy: [{ startsAt: 'desc' }, { id: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.campaign.count({ where }),
    ]);
    return Paginated.of(
      rows.map((row) => toCampaignSummaryDto(row, now)),
      total,
      query,
    );
  }

  /**
   * Onaylı kampanya herkese açıktır (bittiyse ended: true döner). Taslak, onaydaki ve reddedilen
   * kampanyayı yalnızca işletme sahipleri ve SKS görür.
   */
  async findOne(id: string, viewer?: AuthUser): Promise<CampaignDto> {
    const row = await this.prisma.campaign.findFirst({
      where: { id, deletedAt: null, business: { deletedAt: null } },
      include: { business: true },
    });
    if (!row) throw notFound();
    const canManage = await this.businesses.canManage(viewer, row.businessId);
    const reviewer = viewer?.roles.some((role) => REVIEWERS.includes(role)) ?? false;
    const published = row.status === ApprovalStatus.APPROVED && row.business.isActive;
    if (!published && !canManage && !reviewer) throw notFound();
    const reminding = viewer
      ? (await this.prisma.campaignReminder.count({
          where: { campaignId: id, userId: viewer.id },
        })) > 0
      : false;
    return toCampaignDto(row, { signedIn: viewer !== undefined, canManage, reminding });
  }

  /**
   * "Hatırlat": kampanya başlarken (henüz başlamadıysa) ve bitmesine bir gün kala bildirim gelir.
   * Zaten başlamış kampanyada başlangıç bildirimi atlanır.
   */
  async remind(id: string, viewer: AuthUser, now = new Date()): Promise<ReminderDto> {
    const row = await this.prisma.campaign.findFirst({
      where: {
        id,
        deletedAt: null,
        status: ApprovalStatus.APPROVED,
        endsAt: { gt: now },
        business: activeBusinessWhere,
      },
      select: { id: true, startsAt: true, endsAt: true },
    });
    if (!row) throw notFound();
    const started = row.startsAt <= now;
    const lastDay = row.endsAt.getTime() - now.getTime() <= DAY;
    await this.prisma.campaignReminder.upsert({
      where: { campaignId_userId: { campaignId: id, userId: viewer.id } },
      create: {
        campaignId: id,
        userId: viewer.id,
        startNotifiedAt: started ? now : null,
        // Bitmesine bir günden az kaldıysa "yarın bitiyor" bildirimi anlamsız
        endNotifiedAt: lastDay ? now : null,
      },
      update: {},
    });
    return { reminding: true, startReminder: !started, endReminder: !lastDay };
  }

  async unremind(id: string, viewer: AuthUser): Promise<ReminderDto> {
    await this.prisma.campaignReminder.deleteMany({ where: { campaignId: id, userId: viewer.id } });
    return { reminding: false, startReminder: false, endReminder: false };
  }

  /**
   * Zamanlanmış iş (CampaignRemindersJob): başlayan kampanyalar ve 24 saat içinde bitecek
   * kampanyalar için "Hatırlat" diyenlere bildirim. Gönderilen sayıyı döndürür.
   */
  async sendDueReminders(now = new Date()): Promise<number> {
    const live = {
      deletedAt: null,
      status: ApprovalStatus.APPROVED,
      business: activeBusinessWhere,
    };
    const [starting, ending] = await Promise.all([
      this.prisma.campaignReminder.findMany({
        where: {
          startNotifiedAt: null,
          campaign: { ...live, startsAt: { lte: now }, endsAt: { gt: now } },
        },
        include: { campaign: { include: { business: true } } },
      }),
      this.prisma.campaignReminder.findMany({
        where: {
          endNotifiedAt: null,
          campaign: { ...live, endsAt: { gt: now, lte: new Date(now.getTime() + DAY) } },
        },
        include: { campaign: { include: { business: true } } },
      }),
    ]);
    let sent = 0;
    // Önce işaretlenir: bildirim iki kez gitmesin (gönderim hata verse bile tekrar denenmez)
    for (const [campaign, userIds] of groupByCampaign(starting)) {
      await this.prisma.campaignReminder.updateMany({
        where: { campaignId: campaign.id, userId: { in: userIds } },
        data: { startNotifiedAt: now },
      });
      await this.notifications.notify(userIds, {
        type: NotificationType.CAMPAIGN,
        title: `${campaign.business.name}: kampanya başladı`,
        body: `${campaign.title} · ${campaign.discountLabel}`,
        route: `/campaigns/${campaign.id}`,
      });
      sent += userIds.length;
    }
    for (const [campaign, userIds] of groupByCampaign(ending)) {
      await this.prisma.campaignReminder.updateMany({
        where: { campaignId: campaign.id, userId: { in: userIds } },
        // Başlangıç bildirimi de gitmiş sayılır (kısa kampanyada ikisi üst üste gelmesin)
        data: { endNotifiedAt: now, startNotifiedAt: now },
      });
      await this.notifications.notify(userIds, {
        type: NotificationType.CAMPAIGN,
        title: `${campaign.business.name}: kampanya yarın bitiyor`,
        body: `${campaign.title} · ${campaign.discountLabel}. Kaçırma!`,
        route: `/campaigns/${campaign.id}`,
      });
      sent += userIds.length;
    }
    return sent;
  }

  /** Onay kuyruğuna düşen kampanyayı moderatör ve yöneticilere haber verir */
  private async alertReviewers(
    id: string,
    title: string,
    businessName: string,
    senderId: string,
  ): Promise<void> {
    await this.notifications.notifyReviewers(
      {
        title: 'Onay bekleyen kampanya',
        body: `${title} · ${businessName}`,
        route: `/campaigns/${id}`,
      },
      senderId,
    );
  }

  async managed(
    query: ManagedCampaignsQueryDto,
    viewer: AuthUser,
  ): Promise<Paginated<ManagedCampaignDto>> {
    await this.businesses.assertCanManage(viewer, query.businessId);
    const where: Prisma.CampaignWhereInput = { businessId: query.businessId, deletedAt: null };
    const [rows, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        include: { business: true },
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.campaign.count({ where }),
    ]);
    return Paginated.of(rows.map(toManagedCampaignDto), total, query);
  }

  async create(dto: CreateCampaignDto, viewer: AuthUser): Promise<CampaignDto> {
    await this.businesses.assertCanManage(viewer, dto.businessId);
    await this.businesses.getActiveOrThrow(dto.businessId);
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    assertDates(startsAt, endsAt);
    const content = {
      title: dto.title,
      discountLabel: dto.discountLabel,
      description: dto.description ?? '',
      conditions: cleanConditions(dto.conditions),
      code: dto.code ?? null,
      coverUrl: dto.coverUrl ?? null,
    };
    const row = await this.prisma.campaign.create({
      data: {
        ...content,
        businessId: dto.businessId,
        createdById: viewer.id,
        startsAt,
        endsAt,
        status: dto.submit ? ApprovalStatus.PENDING : ApprovalStatus.DRAFT,
        submittedAt: dto.submit ? new Date() : null,
        searchText: campaignSearchText(content),
      },
      include: { business: true },
    });
    if (dto.submit) await this.alertReviewers(row.id, row.title, row.business.name, viewer.id);
    return toCampaignDto(row, { signedIn: true, canManage: true });
  }

  /** Yalnızca taslak ve reddedilen kampanya düzenlenir */
  async update(id: string, dto: UpdateCampaignDto, viewer: AuthUser): Promise<CampaignDto> {
    const current = await this.manageableOrThrow(id, viewer);
    if (current.status !== ApprovalStatus.DRAFT && current.status !== ApprovalStatus.REJECTED) {
      throw new AppException(
        CampaignsErrorCode.CAMPAIGN_NOT_EDITABLE,
        'Onaydaki veya yayındaki kampanya düzenlenemez',
        HttpStatus.CONFLICT,
      );
    }
    const startsAt = dto.startsAt ? new Date(dto.startsAt) : current.startsAt;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : current.endsAt;
    assertDates(startsAt, endsAt);
    const next = {
      title: dto.title ?? current.title,
      discountLabel: dto.discountLabel ?? current.discountLabel,
      description: dto.description ?? current.description,
    };
    const row = await this.prisma.campaign.update({
      where: { id },
      data: {
        ...next,
        ...(dto.conditions ? { conditions: cleanConditions(dto.conditions) } : {}),
        ...(dto.code !== undefined ? { code: dto.code } : {}),
        ...(dto.coverUrl !== undefined ? { coverUrl: dto.coverUrl } : {}),
        startsAt,
        endsAt,
        searchText: campaignSearchText(next),
      },
      include: { business: true },
    });
    return toCampaignDto(row, { signedIn: true, canManage: true });
  }

  async submit(id: string, viewer: AuthUser, now = new Date()): Promise<CampaignDto> {
    const current = await this.manageableOrThrow(id, viewer);
    if (current.status !== ApprovalStatus.DRAFT && current.status !== ApprovalStatus.REJECTED) {
      throw new AppException(
        CampaignsErrorCode.CAMPAIGN_NOT_EDITABLE,
        'Kampanya zaten onayda veya yayında',
        HttpStatus.CONFLICT,
      );
    }
    if (current.endsAt <= now) {
      throw new AppException(
        CampaignsErrorCode.CAMPAIGN_INVALID_DATES,
        'Bitiş tarihi geçmiş; tarihleri güncelleyin',
        HttpStatus.BAD_REQUEST,
      );
    }
    const row = await this.prisma.campaign.update({
      where: { id },
      data: { status: ApprovalStatus.PENDING, submittedAt: now, rejectReason: null },
      include: { business: true },
    });
    await this.alertReviewers(id, row.title, row.business.name, viewer.id);
    return toCampaignDto(row, { signedIn: true, canManage: true });
  }

  /** Yayındaki kampanyayı hemen bitirir (bitiş = şimdi) */
  async end(id: string, viewer: AuthUser, now = new Date()): Promise<CampaignDto> {
    const current = await this.manageableOrThrow(id, viewer);
    if (current.status !== ApprovalStatus.APPROVED || current.endsAt <= now) {
      throw new AppException(
        CampaignsErrorCode.CAMPAIGN_NOT_ACTIVE,
        'Yalnızca yayındaki ve bitmemiş kampanya sonlandırılabilir',
        HttpStatus.CONFLICT,
      );
    }
    const row = await this.prisma.campaign.update({
      where: { id },
      data: { endsAt: now },
      include: { business: true },
    });
    await this.audit.log({
      actorId: viewer.id,
      action: 'campaigns.end',
      targetType: 'CAMPAIGN',
      targetId: id,
    });
    return toCampaignDto(row, { signedIn: true, canManage: true });
  }

  /** Yayındaki (bitmemiş) kampanya silinemez; önce sonlandırılır */
  async remove(id: string, viewer: AuthUser, now = new Date()): Promise<void> {
    const current = await this.manageableOrThrow(id, viewer);
    const live = current.status === ApprovalStatus.APPROVED && current.endsAt > now;
    if (live || current.status === ApprovalStatus.PENDING) {
      throw new AppException(
        CampaignsErrorCode.CAMPAIGN_NOT_EDITABLE,
        live
          ? 'Yayındaki kampanya silinemez; önce sonlandırın'
          : 'Onay bekleyen kampanya silinemez',
        HttpStatus.CONFLICT,
      );
    }
    await this.prisma.campaign.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.audit.log({
      actorId: viewer.id,
      action: 'campaigns.delete',
      targetType: 'CAMPAIGN',
      targetId: id,
    });
  }

  /** Arama: geçerli kampanyalar, başlık/indirim/açıklama veya işletme adı */
  async search(query: string, limit: number, now = new Date()) {
    const where: Prisma.CampaignWhereInput = {
      ...liveWhere(now),
      OR: [{ searchText: { contains: query } }, { business: { searchText: { contains: query } } }],
    };
    const [total, items] = await Promise.all([
      this.prisma.campaign.count({ where }),
      this.prisma.campaign.findMany({
        where,
        include: { business: true },
        orderBy: { startsAt: 'desc' },
        take: limit,
      }),
    ]);
    return { total, items };
  }

  // ---------------------------------------------------------------- SKS onayı

  async adminList(query: AdminListCampaignsQueryDto): Promise<Paginated<CampaignAdminDto>> {
    const search = query.search ? foldSearchText(query.search) : null;
    const where: Prisma.CampaignWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.businessId ? { businessId: query.businessId } : {}),
      ...(search
        ? {
            OR: [
              { searchText: { contains: search } },
              { business: { searchText: { contains: search } } },
            ],
          }
        : {}),
    };
    const orderBy: Prisma.CampaignOrderByWithRelationInput =
      query.status === ApprovalStatus.PENDING ? { submittedAt: 'asc' } : { createdAt: 'desc' };
    const [rows, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        include: campaignAdminInclude,
        orderBy,
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.campaign.count({ where }),
    ]);
    return Paginated.of(rows.map(toCampaignAdminDto), total, query);
  }

  async approve(id: string, actorId: string, now = new Date()): Promise<CampaignAdminDto> {
    const current = await this.pendingOrThrow(id);
    if (current.endsAt <= now) {
      throw new AppException(
        CampaignsErrorCode.CAMPAIGN_INVALID_DATES,
        'Kampanyanın süresi geçmiş; onaylanamaz',
        HttpStatus.CONFLICT,
      );
    }
    const row = await this.prisma.campaign.update({
      where: { id },
      data: { status: ApprovalStatus.APPROVED, reviewedAt: now, rejectReason: null },
      include: campaignAdminInclude,
    });
    await this.audit.log({
      actorId,
      action: 'campaigns.approve',
      targetType: 'CAMPAIGN',
      targetId: id,
    });
    await this.notifications.notify(await this.businesses.ownerIds(row.businessId), {
      type: NotificationType.CAMPAIGN,
      title: 'Kampanyan onaylandı',
      body: `${row.title} öğrencilere ${row.startsAt > now ? 'başlangıç tarihinde' : 'artık'} görünür.`,
      route: `/campaigns/${id}`,
    });
    if (row.startsAt <= now && row.business.isActive) {
      await this.notifications.broadcast({
        type: NotificationType.CAMPAIGN,
        title: `Yeni kampanya: ${row.business.name}`,
        body: `${row.discountLabel} · ${row.title}`,
        route: `/campaigns/${id}`,
      });
    }
    return toCampaignAdminDto(row);
  }

  async reject(id: string, reason: string, actorId: string): Promise<CampaignAdminDto> {
    await this.pendingOrThrow(id);
    const row = await this.prisma.campaign.update({
      where: { id },
      data: { status: ApprovalStatus.REJECTED, reviewedAt: new Date(), rejectReason: reason },
      include: campaignAdminInclude,
    });
    await this.audit.log({
      actorId,
      action: 'campaigns.reject',
      targetType: 'CAMPAIGN',
      targetId: id,
      meta: { reason },
    });
    await this.notifications.notify(await this.businesses.ownerIds(row.businessId), {
      type: NotificationType.CAMPAIGN,
      title: 'Kampanyan onaylanmadı',
      body: `${row.title}: ${reason}`,
      route: `/campaigns/edit/${id}`,
    });
    return toCampaignAdminDto(row);
  }

  // ---------------------------------------------------------------- yardımcılar

  private async manageableOrThrow(id: string, viewer: AuthUser): Promise<Campaign> {
    const row = await this.prisma.campaign.findFirst({ where: { id, deletedAt: null } });
    if (!row) throw notFound();
    await this.businesses.assertCanManage(viewer, row.businessId);
    return row;
  }

  private async pendingOrThrow(id: string): Promise<Campaign> {
    const row = await this.prisma.campaign.findFirst({ where: { id, deletedAt: null } });
    if (!row) throw notFound();
    if (row.status !== ApprovalStatus.PENDING) {
      throw new AppException(
        CampaignsErrorCode.CAMPAIGN_NOT_PENDING,
        'Kampanya onay beklemiyor',
        HttpStatus.CONFLICT,
      );
    }
    return row;
  }
}

/** Bitiş başlangıçtan sonra ve gelecekte; en fazla MAX_DAYS gün */
function assertDates(startsAt: Date, endsAt: Date, now = new Date()): void {
  const message =
    endsAt <= startsAt
      ? 'Bitiş, başlangıçtan sonra olmalı'
      : endsAt <= now
        ? 'Bitiş tarihi geçmiş olamaz'
        : endsAt.getTime() - startsAt.getTime() > CAMPAIGN_RULES.MAX_DAYS * DAY
          ? `Kampanya en fazla ${CAMPAIGN_RULES.MAX_DAYS} gün sürebilir`
          : null;
  if (message) {
    throw new AppException(
      CampaignsErrorCode.CAMPAIGN_INVALID_DATES,
      message,
      HttpStatus.BAD_REQUEST,
    );
  }
}

const cleanConditions = (conditions: string[] | undefined) =>
  (conditions ?? []).map((c) => c.trim()).filter(Boolean);
