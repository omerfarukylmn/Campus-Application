import { HttpStatus, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import {
  AppException,
  AuditService,
  Paginated,
  type PaginationQueryDto,
  UserLifecycleService,
} from '../../common/index.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { NotificationType, Role } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  BroadcastDto,
  BroadcastResultDto,
  NotificationStatsDto,
} from './dto/broadcast.dto.js';
import type { RegisterDeviceDto } from './dto/device.dto.js';
import type { NotificationSettingsDto } from './dto/notification-settings.dto.js';
import {
  type NotificationDto,
  type UnreadCountDto,
  toNotificationDto,
} from './dto/notification.dto.js';
import { NotificationsErrorCode } from './notifications.errors.js';
import { PushService } from './push.service.js';

/** Diğer modüllerin gönderdiği bildirim */
export interface NotifyInput {
  type: NotificationType;
  title: string;
  body: string;
  /** Dokununca açılacak uygulama içi yol: '/events/<id>' */
  route?: string | null;
}

/** createMany başına satır (PostgreSQL parametre sınırının altında kalır) */
const INSERT_CHUNK = 5000;
/** notify() içinde bir seferde işlenen kullanıcı */
const USER_CHUNK = 1000;

/**
 * Bildirim merkezi. Sahibi: Üye 3
 * Başka bir modül bildirim göndereceği zaman NotificationsModule'ü içe aktarır ve şunu çağırır:
 *   await this.notifications.notify([userId], { type: NotificationType.EVENT, title, body, route: `/events/${id}` });
 * Kullanıcı o türü Ayarlar'dan kapattıysa hiç gönderilmez. Kutuya yazılır, telefona push gider.
 */
@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
    private readonly audit: AuditService,
    private readonly lifecycle: UserLifecycleService,
  ) {}

  onModuleInit(): void {
    this.lifecycle.onUserDeleted((userId) => this.removeAllOf(userId));
  }

  // ---------------------------------------------------------------- gönderme (diğer modüller)

  /** Belirli kullanıcılara gönderir; bildirimin gittiği kişi sayısını döndürür. */
  async notify(userIds: string[], input: NotifyInput): Promise<number> {
    const unique = [...new Set(userIds)];
    let total = 0;
    for (let i = 0; i < unique.length; i += USER_CHUNK) {
      total += await this.deliver({ id: { in: unique.slice(i, i + USER_CHUNK) } }, input);
    }
    return total;
  }

  /**
   * Onay bekleyen bir kayıt geldiğinde moderatör ve yöneticilere haber verir (SYSTEM türü,
   * kapatılamaz). Kaydı gönderen kişi kendisi yöneticiyse ona gitmez.
   */
  notifyReviewers(input: Omit<NotifyInput, 'type'>, exceptUserId?: string): Promise<number> {
    return this.deliver(
      {
        roles: { some: { role: { in: [Role.MODERATOR, Role.ADMIN] } } },
        ...(exceptUserId ? { id: { not: exceptUserId } } : {}),
      },
      { ...input, type: NotificationType.SYSTEM },
    );
  }

  /**
   * Bir bölümün öğrencilerine gönderir (personelin bölüm duyurusu). Profilinde o bölüm seçili ve
   * öğrenci rolü olanlara gider; duyuruyu yazan kişiye gitmez.
   */
  notifyDepartmentStudents(
    departmentId: string,
    input: NotifyInput,
    exceptUserId?: string | null,
  ): Promise<number> {
    return this.deliver(
      {
        profile: { departmentId },
        roles: { some: { role: Role.STUDENT } },
        ...(exceptUserId ? { id: { not: exceptUserId } } : {}),
      },
      input,
    );
  }

  /** Bütün etkin kullanıcılara gönderir (duyuru, sistem bildirimi). */
  broadcast(input: NotifyInput): Promise<number> {
    return this.deliver({}, input);
  }

  private async deliver(scope: Prisma.UserWhereInput, input: NotifyInput): Promise<number> {
    const where = recipientsWhere(scope, input.type);
    const recipients = await this.prisma.user.findMany({ where, select: { id: true } });
    if (recipients.length === 0) return 0;

    const data = {
      type: input.type,
      title: input.title,
      body: input.body,
      route: input.route ?? null,
    };
    for (let i = 0; i < recipients.length; i += INSERT_CHUNK) {
      await this.prisma.notification.createMany({
        data: recipients.slice(i, i + INSERT_CHUNK).map(({ id }) => ({ userId: id, ...data })),
      });
    }
    // Push yanıtı bekletmez; gitmese de bildirim kutuda durur
    this.push
      .send({ user: where }, data)
      .catch((error: unknown) => this.logger.warn(`Push gönderimi başarısız: ${String(error)}`));
    return recipients.length;
  }

  // ---------------------------------------------------------------- kullanıcının kutusu

  async list(userId: string, query: PaginationQueryDto): Promise<Paginated<NotificationDto>> {
    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);
    return Paginated.of(items.map(toNotificationDto), total, query);
  }

  async unreadCount(userId: string): Promise<UnreadCountDto> {
    return { count: await this.prisma.notification.count({ where: { userId, readAt: null } }) };
  }

  async markRead(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: new Date() },
    });
    if (count > 0) return;
    const exists = await this.prisma.notification.count({ where: { id, userId } });
    if (!exists) {
      throw new AppException(
        NotificationsErrorCode.NOTIFICATION_NOT_FOUND,
        'Bildirim bulunamadı',
        HttpStatus.NOT_FOUND,
      );
    }
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
  }

  // ---------------------------------------------------------------- tercihler ve telefonlar

  async settings(userId: string): Promise<NotificationSettingsDto> {
    const setting = await this.prisma.notificationSetting.findUnique({ where: { userId } });
    return { disabledTypes: setting?.disabledTypes ?? [] };
  }

  async updateSettings(
    userId: string,
    dto: NotificationSettingsDto,
  ): Promise<NotificationSettingsDto> {
    const setting = await this.prisma.notificationSetting.upsert({
      where: { userId },
      create: { userId, disabledTypes: dto.disabledTypes },
      update: { disabledTypes: dto.disabledTypes },
    });
    return { disabledTypes: setting.disabledTypes };
  }

  /** Telefonu kaydeder; adres başka kullanıcıdaysa (aynı telefona başkası girdi) bu kullanıcıya geçer. */
  async registerDevice(userId: string, dto: RegisterDeviceDto): Promise<void> {
    await this.prisma.deviceToken.upsert({
      where: { token: dto.token },
      create: { userId, token: dto.token, platform: dto.platform },
      update: { userId, platform: dto.platform, lastSeenAt: new Date() },
    });
  }

  async unregisterDevice(userId: string, token: string): Promise<void> {
    await this.prisma.deviceToken.deleteMany({ where: { userId, token } });
  }

  // ---------------------------------------------------------------- panel

  async adminBroadcast(dto: BroadcastDto, actorId: string): Promise<BroadcastResultDto> {
    const recipients = await this.broadcast({ type: NotificationType.SYSTEM, ...dto });
    await this.audit.log({
      actorId,
      action: 'notifications.broadcast',
      targetType: 'NOTIFICATION',
      targetId: 'all',
      meta: { title: dto.title, body: dto.body, route: dto.route ?? null, recipients },
    });
    return { recipients };
  }

  async stats(): Promise<NotificationStatsDto> {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [devices, usersWithDevices, sentLast7Days] = await Promise.all([
      this.prisma.deviceToken.count(),
      this.prisma.user.count({ where: { deletedAt: null, deviceTokens: { some: {} } } }),
      this.prisma.notification.count({ where: { createdAt: { gte: weekAgo } } }),
    ]);
    return { devices, usersWithDevices, sentLast7Days };
  }

  private async removeAllOf(userId: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.notification.deleteMany({ where: { userId } }),
      this.prisma.deviceToken.deleteMany({ where: { userId } }),
      this.prisma.notificationSetting.deleteMany({ where: { userId } }),
    ]);
  }
}

/** Bildirim alabilecek kullanıcılar: silinmemiş, askıda olmayan, e-postası doğrulanmış ve türü kapatmamış */
function recipientsWhere(
  scope: Prisma.UserWhereInput,
  type: NotificationType,
): Prisma.UserWhereInput {
  return {
    ...scope,
    deletedAt: null,
    suspendedAt: null,
    isEmailVerified: true,
    ...(type === NotificationType.SYSTEM
      ? {}
      : {
          OR: [
            { notificationSetting: { is: null } },
            { notificationSetting: { is: { NOT: { disabledTypes: { has: type } } } } },
          ],
        }),
  };
}
