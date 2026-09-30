import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface AuditEntry {
  actorId: string | null;
  /** <modul>.<islem> biçiminde: 'events.approve', 'links.delete' */
  action: string;
  targetType: string;
  targetId: string;
  meta?: Prisma.InputJsonValue;
}

/** Onay, silme ve rol değişikliği gibi kritik işlemleri kaydeder. Sahibi: Üye 2 */
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditEntry): Promise<void> {
    await this.prisma.auditLog.create({ data: entry });
  }
}
