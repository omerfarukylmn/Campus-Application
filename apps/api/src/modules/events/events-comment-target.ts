import { Injectable, type OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CommentTarget,
  type CommentTargetProvider,
  CommentTargetRegistry,
} from '../comments/comment-targets.registry.js';
import { CommunitiesService } from '../communities/communities.service.js';
import { publishedWhere } from './events.service.js';

/**
 * Yayındaki etkinliklere yorum yazılabilir. Yeni yorumdan topluluk yöneticileri ve etkinliği açan
 * kişi haberdar olur. Sahibi: Üye 3
 */
@Injectable()
export class EventsCommentTarget implements CommentTargetProvider, OnModuleInit {
  readonly type = 'EVENT' as const;

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: CommentTargetRegistry,
    private readonly communities: CommunitiesService,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async resolve(ids: string[]): Promise<Map<string, CommentTarget>> {
    if (ids.length === 0) return new Map();
    const events = await this.prisma.event.findMany({
      where: { id: { in: ids }, ...publishedWhere },
      select: { id: true, title: true, communityId: true, createdById: true },
    });
    const communityIds = [...new Set(events.map((e) => e.communityId))];
    const managers = new Map(
      await Promise.all(
        communityIds.map(async (id) => [id, await this.communities.managerIds(id)] as const),
      ),
    );
    return new Map(
      events.map((event) => [
        event.id,
        {
          title: event.title,
          route: `/events/${event.id}`,
          ownerIds: [
            ...new Set([
              ...(managers.get(event.communityId) ?? []),
              ...(event.createdById ? [event.createdById] : []),
            ]),
          ],
        },
      ]),
    );
  }
}
