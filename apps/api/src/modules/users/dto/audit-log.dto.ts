import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/index.js';
import type { Prisma } from '../../../generated/prisma/client.js';

export const auditLogInclude = { actor: true } satisfies Prisma.AuditLogInclude;
export type AuditLogRecord = Prisma.AuditLogGetPayload<{ include: typeof auditLogInclude }>;

export class AuditActorDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  email: string;
}

export class AuditLogDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'roles.update' })
  action: string;

  @ApiProperty({ example: 'USER' })
  targetType: string;

  @ApiProperty()
  targetId: string;

  @ApiPropertyOptional({ nullable: true, type: Object })
  meta: unknown;

  @ApiPropertyOptional({ type: AuditActorDto, nullable: true })
  actor: AuditActorDto | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;
}

export function toAuditLogDto(log: AuditLogRecord): AuditLogDto {
  return {
    id: log.id,
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    meta: log.meta ?? null,
    actor: log.actor
      ? { id: log.actor.id, fullName: log.actor.fullName, email: log.actor.email }
      : null,
    createdAt: log.createdAt.toISOString(),
  };
}

export class ListAuditLogsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    example: 'roles.update',
    description: 'Önekle arar: "events." hepsini getirir',
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  action?: string;

  @ApiPropertyOptional({ example: 'USER' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  targetType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  targetId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  actorId?: string;
}
