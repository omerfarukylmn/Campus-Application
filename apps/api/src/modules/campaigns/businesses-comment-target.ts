import { Injectable, type OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CommentTarget,
  type CommentTargetProvider,
  CommentTargetRegistry,
} from '../comments/comment-targets.registry.js';
import { activeBusinessWhere } from './businesses.service.js';

/** İşletmelere puan ve yorum (TargetType BUSINESS); yeni yorumdan sahipleri haberdar olur */
@Injectable()
export class BusinessesCommentTarget implements CommentTargetProvider, OnModuleInit {
  readonly type = 'BUSINESS' as const;

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: CommentTargetRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async resolve(ids: string[]): Promise<Map<string, CommentTarget>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.business.findMany({
      where: { id: { in: ids }, ...activeBusinessWhere },
      select: { id: true, name: true, owners: { select: { userId: true } } },
    });
    return new Map(
      rows.map((row) => [
        row.id,
        {
          title: row.name,
          route: `/businesses/${row.id}`,
          ownerIds: row.owners.map((o) => o.userId),
        },
      ]),
    );
  }
}
