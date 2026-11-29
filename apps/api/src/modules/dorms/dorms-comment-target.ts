import { Injectable, type OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CommentTarget,
  type CommentTargetProvider,
  CommentTargetRegistry,
} from '../comments/comment-targets.registry.js';
import { activeDormWhere } from './dorms.mapper.js';

/** Yurtlara puan ve yorum (TargetType DORM); yeni yorumdan yurdun yetkilileri haberdar olur */
@Injectable()
export class DormsCommentTarget implements CommentTargetProvider, OnModuleInit {
  readonly type = 'DORM' as const;

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: CommentTargetRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async resolve(ids: string[]): Promise<Map<string, CommentTarget>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.dorm.findMany({
      where: { id: { in: ids }, ...activeDormWhere },
      select: { id: true, name: true, managers: { select: { userId: true } } },
    });
    return new Map(
      rows.map((row) => [
        row.id,
        {
          title: row.name,
          route: `/dorms/${row.id}`,
          ownerIds: row.managers.map((m) => m.userId),
        },
      ]),
    );
  }
}
