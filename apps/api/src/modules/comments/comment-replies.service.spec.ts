import type { ConfigService } from '@nestjs/config';
import { CommonErrorCode } from '@kampus/shared';
import { ContentModerationService, type UserLifecycleService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import type { ReportsService } from '../reports/reports.service.js';
import { CommentRepliesService } from './comment-replies.service.js';
import { CommentTargetRegistry } from './comment-targets.registry.js';
import { CommentsErrorCode } from './comments.errors.js';

const now = new Date('2026-10-16T12:00:00Z');
const comment = { id: 'c1', targetType: 'EVENT', targetId: 'e1', authorId: 'yazar' };
const reply = (overrides: Record<string, unknown> = {}) => ({
  id: 'r1',
  commentId: 'c1',
  authorId: 'm1',
  body: 'Teşekkürler, salonu büyüteceğiz.',
  editedAt: null,
  hiddenAt: null,
  createdAt: now,
  deletedAt: null,
  author: { id: 'm1', fullName: 'Kerem Topluluk', profile: null },
  ...overrides,
});

function setup() {
  const prisma = {
    comment: {
      findFirst: vi.fn().mockResolvedValue(comment),
      findUnique: vi.fn().mockResolvedValue(comment),
    },
    commentReply: {
      create: vi.fn().mockResolvedValue(reply()),
      findMany: vi.fn().mockResolvedValue([{ authorId: 'eski' }]),
      findFirst: vi.fn().mockResolvedValue(reply()),
      update: vi.fn().mockResolvedValue(reply({ editedAt: now })),
      updateMany: vi.fn(),
    },
  };
  const registry = new CommentTargetRegistry();
  registry.register({
    type: 'EVENT',
    resolve: vi.fn(
      async (ids: string[]) =>
        new Map(
          ids.map((id) => [
            id,
            { title: 'Arduino Atölyesi', route: `/events/${id}`, ownerIds: ['m1'] },
          ]),
        ),
    ),
  });
  const notifications = { notify: vi.fn() };
  const reports = { closeOpen: vi.fn() };
  const service = new CommentRepliesService(
    prisma as unknown as PrismaService,
    registry,
    notifications as unknown as NotificationsService,
    reports as unknown as ReportsService,
    { onUserDeleted: vi.fn() } as unknown as UserLifecycleService,
    new ContentModerationService({ get: vi.fn() } as unknown as ConfigService),
  );
  return { prisma, notifications, reports, service };
}

describe('CommentRepliesService', () => {
  it('cevap yazınca yorum sahibine ve önceki cevaplayanlara bildirir; sahip "yetkili" görünür', async () => {
    const { notifications, service } = setup();
    const dto = await service.create('c1', '  Teşekkürler!  ', { id: 'm1', roles: ['STUDENT'] });
    expect(dto.official).toBe(true);
    expect(dto.mine).toBe(true);
    expect(notifications.notify).toHaveBeenCalledWith(['yazar', 'eski'], {
      type: 'COMMENT',
      title: 'Kerem Topluluk yoruma cevap yazdı',
      body: 'Arduino Atölyesi: Teşekkürler, salonu büyüteceğiz.',
      route: '/events/e1',
    });
  });

  it('küfürlü cevap kaydedilmez', async () => {
    const { prisma, service } = setup();
    await expect(
      service.create('c1', 'Sen kimsin o.r.o.s.p.u', { id: 'u2', roles: [] }),
    ).rejects.toMatchObject({
      code: CommonErrorCode.CONTENT_REJECTED,
      message: expect.stringContaining('Cevabında uygun olmayan bir ifade var: “o.r.o.s.p.u”'),
    });
    expect(prisma.commentReply.create).not.toHaveBeenCalled();
  });

  it('gizlenmiş veya silinmiş yoruma cevap yazılamaz', async () => {
    const { prisma, service } = setup();
    prisma.comment.findFirst.mockResolvedValue(null);
    await expect(service.create('c1', 'Merhaba', { id: 'u2', roles: [] })).rejects.toMatchObject({
      code: CommentsErrorCode.COMMENT_NOT_FOUND,
    });
  });

  it('cevabı yalnızca yazarı düzenler ve siler; silinince açık şikayetler kapanır', async () => {
    const { reports, service } = setup();
    await expect(service.update('r1', 'Yeni', { id: 'baska', roles: [] })).rejects.toMatchObject({
      code: CommentsErrorCode.REPLY_FORBIDDEN,
    });
    const updated = await service.update('r1', 'Güncel metin', { id: 'm1', roles: [] });
    expect(updated.edited).toBe(true);
    await service.remove('r1', { id: 'm1', roles: [] });
    expect(reports.closeOpen).toHaveBeenCalledWith('REPLY', ['r1'], 'Yazar cevabı sildi.');
  });
});
