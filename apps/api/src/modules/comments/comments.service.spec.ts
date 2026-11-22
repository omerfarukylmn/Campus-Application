import type { ConfigService } from '@nestjs/config';
import { CommonErrorCode } from '@kampus/shared';
import { ContentModerationService, type UserLifecycleService } from '../../common/index.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import type { ReportsService } from '../reports/reports.service.js';
import { CommentTargetRegistry } from './comment-targets.registry.js';
import { CommentsErrorCode } from './comments.errors.js';
import { CommentsService } from './comments.service.js';

const now = new Date('2026-10-06T12:00:00Z');
const viewer = { id: 'u1', roles: [] };
const row = (overrides: Record<string, unknown> = {}) => ({
  id: 'c1',
  targetType: 'EVENT',
  targetId: 'e1',
  authorId: 'u1',
  rating: 5,
  body: 'Çok güzeldi',
  tags: ['CONTENT'],
  helpfulCount: 0,
  editedAt: null,
  hiddenAt: null,
  hiddenReason: null,
  hiddenById: null,
  createdAt: now,
  updatedAt: now,
  deletedAt: null,
  author: { id: 'u1', fullName: 'Ayşe Yılmaz', profile: null },
  helpfulVotes: [],
  replies: [] as unknown[],
  _count: { replies: 0 },
  ...overrides,
});

function setup() {
  const tx = {
    comment: { update: vi.fn().mockResolvedValue(row()) },
    commentHelpfulVote: {
      create: vi.fn().mockResolvedValue({}),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const prisma = {
    comment: {
      findMany: vi.fn().mockResolvedValue([row()]),
      findFirst: vi.fn().mockResolvedValue(null),
      findUnique: vi.fn().mockResolvedValue(null),
      findUniqueOrThrow: vi.fn().mockResolvedValue({ helpfulCount: 3 }),
      count: vi.fn().mockResolvedValue(1),
      groupBy: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue(row()),
      update: vi.fn().mockResolvedValue(row({ editedAt: now })),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    commentHelpfulVote: {
      findMany: vi.fn().mockResolvedValue([{ commentId: 'c9' }]),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    $transaction: vi.fn((arg: unknown) =>
      typeof arg === 'function' ? (arg as (t: typeof tx) => unknown)(tx) : Promise.all(arg as []),
    ),
  };
  const registry = new CommentTargetRegistry();
  registry.register({
    type: 'EVENT',
    resolve: vi.fn(
      async (ids: string[]) =>
        new Map(
          ids
            .filter((id) => id === 'e1')
            .map((id) => [
              id,
              { title: 'Arduino Atölyesi', route: `/events/${id}`, ownerIds: ['m1', 'u1'] },
            ]),
        ),
    ),
  });
  const notifications = { notify: vi.fn() };
  const reports = { closeOpen: vi.fn() };
  const lifecycle = { onUserDeleted: vi.fn() };
  const service = new CommentsService(
    prisma as unknown as PrismaService,
    registry,
    notifications as unknown as NotificationsService,
    reports as unknown as ReportsService,
    lifecycle as unknown as UserLifecycleService,
    // Gerçek denetim, yalnızca kelime listesiyle (yapay zekâ anahtarı yok)
    new ContentModerationService({ get: vi.fn() } as unknown as ConfigService),
  );
  return { prisma, tx, notifications, reports, lifecycle, service };
}

const p2002 = () =>
  new Prisma.PrismaClientKnownRequestError('unique', { code: 'P2002', clientVersion: 'test' });

describe('CommentsService', () => {
  it('özet: ortalama tek ondalık, dağılım 5→1', async () => {
    const { prisma, service } = setup();
    prisma.comment.groupBy.mockResolvedValue([
      { rating: 5, _count: { _all: 2 } },
      { rating: 4, _count: { _all: 1 } },
      { rating: 1, _count: { _all: 1 } },
    ]);
    prisma.comment.count.mockResolvedValue(5);
    const summary = await service.summary({ targetType: 'EVENT', targetId: 'e1' });
    expect(summary).toMatchObject({
      average: 3.8,
      ratingCount: 4,
      commentCount: 5,
      distribution: [2, 1, 0, 0, 1],
      myComment: null,
    });
  });

  it('puan yoksa ortalama boş', async () => {
    const { service } = setup();
    const summary = await service.summary({ targetType: 'EVENT', targetId: 'e1' });
    expect(summary.average).toBeNull();
    expect(summary.distribution).toEqual([0, 0, 0, 0, 0]);
  });

  it('yorum yazınca hedefin sahiplerine (yazar hariç) bildirir', async () => {
    const { prisma, notifications, service } = setup();
    const dto = await service.create(
      { targetType: 'EVENT', targetId: 'e1', rating: 5, body: ' Çok güzeldi ', tags: ['CONTENT'] },
      viewer,
    );
    expect(prisma.comment.create.mock.calls[0][0].data).toMatchObject({
      authorId: 'u1',
      body: 'Çok güzeldi',
      rating: 5,
    });
    expect(dto).toMatchObject({ mine: true, helpful: false, edited: false });
    expect(notifications.notify).toHaveBeenCalledWith(
      ['m1'],
      expect.objectContaining({
        type: 'COMMENT',
        title: 'Arduino Atölyesi için yeni yorum',
        body: 'Ayşe Yılmaz: Çok güzeldi',
        route: '/events/e1',
      }),
    );
  });

  it('kayıtlı olmayan türe ve olmayan hedefe yorum yazılamaz', async () => {
    const { service } = setup();
    await expect(
      service.create({ targetType: 'DORM', targetId: 'd1', rating: 4 }, viewer),
    ).rejects.toMatchObject({ code: CommentsErrorCode.COMMENT_TARGET_UNSUPPORTED });
    await expect(
      service.create({ targetType: 'EVENT', targetId: 'yok', rating: 4 }, viewer),
    ).rejects.toMatchObject({ code: CommentsErrorCode.COMMENT_TARGET_NOT_FOUND });
  });

  it('kurallar: puansız boş yorum, geçersiz etiket', async () => {
    const { service } = setup();
    await expect(
      service.create({ targetType: 'EVENT', targetId: 'e1', body: ' ' }, viewer),
    ).rejects.toMatchObject({ code: CommentsErrorCode.COMMENT_BODY_REQUIRED });
    await expect(
      service.create({ targetType: 'EVENT', targetId: 'e1', rating: 3, tags: ['WIFI'] }, viewer),
    ).rejects.toMatchObject({ code: CommentsErrorCode.COMMENT_INVALID_TAG, details: ['WIFI'] });
  });

  it('küfürlü yorum kaydedilmez; düzenlemede de denetlenir', async () => {
    const { prisma, service } = setup();
    await expect(
      service.create(
        { targetType: 'EVENT', targetId: 'e1', rating: 1, body: 'Rezalet amk' },
        viewer,
      ),
    ).rejects.toMatchObject({
      code: CommonErrorCode.CONTENT_REJECTED,
      details: [{ field: 'body', word: 'amk', source: 'list' }],
    });
    expect(prisma.comment.create).not.toHaveBeenCalled();
    prisma.comment.findFirst.mockResolvedValue(row());
    await expect(service.update('c1', { body: 'Siktir git' }, viewer)).rejects.toMatchObject({
      code: CommonErrorCode.CONTENT_REJECTED,
    });
    expect(prisma.comment.update).not.toHaveBeenCalled();
  });

  it('ikinci yorum 409; eşzamanlı istek de 409', async () => {
    const { prisma, service } = setup();
    prisma.comment.findUnique.mockResolvedValueOnce(row());
    await expect(
      service.create({ targetType: 'EVENT', targetId: 'e1', rating: 4 }, viewer),
    ).rejects.toMatchObject({ code: CommentsErrorCode.COMMENT_ALREADY_EXISTS });
    prisma.comment.create.mockRejectedValueOnce(p2002());
    await expect(
      service.create({ targetType: 'EVENT', targetId: 'e1', rating: 4 }, viewer),
    ).rejects.toMatchObject({ code: CommentsErrorCode.COMMENT_ALREADY_EXISTS });
  });

  it('silinmiş yorum yeniden yazılınca aynı satır sıfırlanır', async () => {
    const { prisma, tx, service } = setup();
    prisma.comment.findUnique.mockResolvedValueOnce(row({ deletedAt: now, helpfulCount: 4 }));
    await service.create({ targetType: 'EVENT', targetId: 'e1', rating: 2 }, viewer);
    expect(tx.commentHelpfulVote.deleteMany).toHaveBeenCalledWith({ where: { commentId: 'c1' } });
    expect(tx.comment.update.mock.calls[0][0].data).toMatchObject({
      rating: 2,
      helpfulCount: 0,
      hiddenAt: null,
      deletedAt: null,
    });
  });

  it('düzenle: yalnızca yazar; düzenlendi işareti', async () => {
    const { prisma, service } = setup();
    prisma.comment.findFirst.mockResolvedValue(row({ authorId: 'baska' }));
    await expect(service.update('c1', { rating: 4 }, viewer)).rejects.toMatchObject({
      code: CommentsErrorCode.COMMENT_FORBIDDEN,
    });
    prisma.comment.findFirst.mockResolvedValue(row());
    const dto = await service.update('c1', { rating: 4 }, viewer);
    expect(prisma.comment.update.mock.calls[0][0].data).toMatchObject({
      rating: 4,
      body: 'Çok güzeldi',
      tags: ['CONTENT'],
    });
    expect(dto.edited).toBe(true);
  });

  it('silince açık şikayetler kapanır', async () => {
    const { prisma, reports, service } = setup();
    prisma.comment.findFirst.mockResolvedValue(row());
    await service.remove('c1', viewer);
    expect(prisma.comment.update.mock.calls[0][0].data.deletedAt).toBeInstanceOf(Date);
    expect(reports.closeOpen).toHaveBeenCalledWith('COMMENT', ['c1'], 'Yazar yorumu sildi.');
  });

  it('faydalı: kendi yorumuna oy yok; çift oy sayıyı bozmaz', async () => {
    const { prisma, tx, service } = setup();
    prisma.comment.findFirst.mockResolvedValue({ authorId: 'u1' });
    await expect(service.setHelpful('c1', viewer, true)).rejects.toMatchObject({
      code: CommentsErrorCode.COMMENT_OWN_HELPFUL,
    });
    prisma.comment.findFirst.mockResolvedValue({ authorId: 'u2' });
    tx.commentHelpfulVote.create.mockRejectedValueOnce(p2002());
    await expect(service.setHelpful('c1', viewer, true)).resolves.toEqual({
      helpful: true,
      helpfulCount: 3,
    });
    tx.commentHelpfulVote.deleteMany.mockResolvedValueOnce({ count: 0 });
    await service.setHelpful('c1', viewer, false);
    expect(tx.comment.update).not.toHaveBeenCalled();
  });

  it('gizli veya silinmiş yoruma oy verilemez', async () => {
    const { service } = setup();
    await expect(service.setHelpful('c1', viewer, true)).rejects.toMatchObject({
      code: CommentsErrorCode.COMMENT_NOT_FOUND,
    });
  });

  it('diğer modüller için toplu puan özeti', async () => {
    const { prisma, service } = setup();
    prisma.comment.groupBy.mockResolvedValue([
      { targetId: 'd1', _avg: { rating: 4.333 }, _count: { rating: 3 } },
    ]);
    const map = await service.summaries('DORM', ['d1', 'd2']);
    expect(map.get('d1')).toEqual({ average: 4.3, ratingCount: 3 });
    expect(map.has('d2')).toBe(false);
    expect(await service.summaries('DORM', [])).toEqual(new Map());
  });

  it('hesap silinince yorumlar kalkar, verdiği oylar geri alınır', async () => {
    const { prisma, reports, lifecycle, service } = setup();
    service.onModuleInit();
    prisma.comment.findMany.mockResolvedValue([{ id: 'c1' }]);
    const handler = lifecycle.onUserDeleted.mock.calls[0][0] as (id: string) => Promise<void>;
    await handler('u1');
    expect(prisma.comment.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['c9'] } },
      data: { helpfulCount: { decrement: 1 } },
    });
    expect(reports.closeOpen).toHaveBeenCalledWith('COMMENT', ['c1'], 'Yazarın hesabı silindi.');
  });
});
