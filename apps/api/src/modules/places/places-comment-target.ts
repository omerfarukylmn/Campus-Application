import { Injectable, type OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CommentTarget,
  type CommentTargetProvider,
  CommentTargetRegistry,
} from '../comments/comment-targets.registry.js';
import { activePlaceWhere } from './places.service.js';

/** Harita noktalarına puan ve yorum (TargetType PLACE): yemekhane, kütüphane, kafe ... */
@Injectable()
export class PlacesCommentTarget implements CommentTargetProvider, OnModuleInit {
  readonly type = 'PLACE' as const;

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: CommentTargetRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async resolve(ids: string[]): Promise<Map<string, CommentTarget>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.place.findMany({
      where: { id: { in: ids }, ...activePlaceWhere },
      select: { id: true, name: true },
    });
    return new Map(
      rows.map((row) => [row.id, { title: row.name, route: `/places/${row.id}`, ownerIds: [] }]),
    );
  }
}
