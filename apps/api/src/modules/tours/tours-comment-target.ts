import { Injectable, type OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CommentTarget,
  type CommentTargetProvider,
  CommentTargetRegistry,
} from '../comments/comment-targets.registry.js';
import { publishedTourWhere } from './tours.service.js';

/** Yayındaki turlara puan ve yorum (TargetType TOUR) */
@Injectable()
export class ToursCommentTarget implements CommentTargetProvider, OnModuleInit {
  readonly type = 'TOUR' as const;

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: CommentTargetRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async resolve(ids: string[]): Promise<Map<string, CommentTarget>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.tour.findMany({
      where: { id: { in: ids }, ...publishedTourWhere },
      select: { id: true, title: true },
    });
    return new Map(
      rows.map((row) => [row.id, { title: row.title, route: `/tours/${row.id}`, ownerIds: [] }]),
    );
  }
}
