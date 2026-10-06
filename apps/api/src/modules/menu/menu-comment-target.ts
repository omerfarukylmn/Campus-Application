import { Injectable, type OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CommentTarget,
  type CommentTargetProvider,
  CommentTargetRegistry,
} from '../comments/comment-targets.registry.js';
import { istanbulYmd, ymdToDb } from './menu-dates.js';

/**
 * Yemeklere puan ve yorum (TargetType MEAL = katalogdaki yemek). Bugün veya daha önce menüde
 * çıkmış yemekler puanlanabilir. Sahibi: Üye 5
 */
@Injectable()
export class MenuCommentTarget implements CommentTargetProvider, OnModuleInit {
  readonly type = 'MEAL' as const;

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: CommentTargetRegistry,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async resolve(ids: string[]): Promise<Map<string, CommentTarget>> {
    if (ids.length === 0) return new Map();
    const today = ymdToDb(istanbulYmd(new Date()));
    const dishes = await this.prisma.dish.findMany({
      where: {
        id: { in: ids },
        deletedAt: null,
        mealItems: { some: { meal: { date: { lte: today } } } },
      },
      select: { id: true, name: true },
    });
    return new Map(
      dishes.map((dish) => [
        dish.id,
        { title: dish.name, route: `/menu/dishes/${dish.id}`, ownerIds: [] },
      ]),
    );
  }
}
