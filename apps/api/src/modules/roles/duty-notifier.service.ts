import { Injectable, Logger } from '@nestjs/common';
import type { Role } from '@kampus/shared';
import { NotificationType } from '../../generated/prisma/enums.js';
import { MailService } from '../../common/index.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { type DutyKind, dutyHow, dutyMail, dutyTitle, roleCopy, rolesMail } from './roles.mails.js';

/**
 * Rol ya da görev verilen kişiye haber verir: uygulama içi bildirim (kapatılamayan SYSTEM türü)
 * ve e-posta. Sahibi: Üye 2
 * Haber verememek atamayı geri almaz; hata yalnızca kayda yazılır.
 */
@Injectable()
export class DutyNotifier {
  private readonly logger = new Logger(DutyNotifier.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Topluluk, işletme ya da yurt görevi verilen kişilere */
  async dutyGranted(
    userIds: string[],
    duty: { kind: DutyKind; name: string; route: string },
  ): Promise<void> {
    if (userIds.length === 0) return;
    await this.safely(async () => {
      await this.notifications.notify(userIds, {
        type: NotificationType.SYSTEM,
        title: dutyTitle(duty.kind, duty.name),
        body: dutyHow(duty.kind),
        route: duty.route,
      });
      for (const user of await this.recipients(userIds)) {
        await this.mail.send(dutyMail(user.email, user.fullName, duty.kind, duty.name));
      }
    });
  }

  /** Yeni rol verilen kişiye (STUDENT için haber verilmez) */
  async rolesGranted(userId: string, added: Role[]): Promise<void> {
    const described = added.filter((role) => roleCopy(role));
    if (described.length === 0) return;
    await this.safely(async () => {
      const names = described.map((role) => roleCopy(role)?.name).join(', ');
      await this.notifications.notify([userId], {
        type: NotificationType.SYSTEM,
        title: `Yeni rolün: ${names}`,
        body: described.map((role) => roleCopy(role)?.how).join(' '),
        route: '/profile',
      });
      const [user] = await this.recipients([userId]);
      const message = user ? rolesMail(user.email, user.fullName, described) : null;
      if (message) await this.mail.send(message);
    });
  }

  private recipients(userIds: string[]) {
    return this.prisma.user.findMany({
      where: { id: { in: userIds }, deletedAt: null },
      select: { email: true, fullName: true },
    });
  }

  private async safely(work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch (error) {
      this.logger.warn(`Rol/görev bildirimi gönderilemedi: ${String(error)}`);
    }
  }
}
