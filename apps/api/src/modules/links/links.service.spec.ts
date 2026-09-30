import { AppException, type AuditService, PaginationQueryDto } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { LinksErrorCode } from './links.errors.js';
import { LinksService } from './links.service.js';

const now = new Date('2026-10-01T09:00:00Z');
const obs = {
  id: '6f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  title: 'OBS',
  url: 'https://obs.firat.edu.tr',
  icon: null,
  sortOrder: 0,
  isActive: true,
  createdAt: now,
  updatedAt: now,
};

function setup() {
  const prisma = {
    link: {
      findMany: vi.fn().mockResolvedValue([obs]),
      count: vi.fn().mockResolvedValue(1),
      findUnique: vi.fn().mockResolvedValue(obs),
      create: vi.fn().mockResolvedValue(obs),
      update: vi.fn().mockResolvedValue({ ...obs, title: 'OBS Giriş' }),
      delete: vi.fn().mockResolvedValue(obs),
    },
  };
  const audit = { log: vi.fn().mockResolvedValue(undefined) };
  const service = new LinksService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
  );
  return { prisma, audit, service };
}

describe('LinksService', () => {
  it('yalnızca aktif linkleri sırayla döndürür', async () => {
    const { prisma, service } = setup();
    const result = await service.findActive();

    expect(prisma.link.findMany).toHaveBeenCalledWith({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });
    expect(result[0]).toMatchObject({ title: 'OBS', createdAt: '2026-10-01T09:00:00.000Z' });
  });

  it('admin listesini sayfalı döndürür', async () => {
    const { service } = setup();
    const query = Object.assign(new PaginationQueryDto(), { page: 2, limit: 10 });
    const result = await service.findAll(query);

    expect(result.meta).toEqual({ page: 2, limit: 10, total: 1 });
    expect(result.items).toHaveLength(1);
  });

  it('link eklerken audit kaydı yazar', async () => {
    const { audit, service } = setup();
    await service.create({ title: 'OBS', url: 'https://obs.firat.edu.tr' }, 'admin-id');

    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'links.create', actorId: 'admin-id' }),
    );
  });

  it('olmayan link için 404 LINK_NOT_FOUND fırlatır ve güncelleme yapmaz', async () => {
    const { prisma, service } = setup();
    prisma.link.findUnique.mockResolvedValueOnce(null);

    const error: unknown = await service
      .update(obs.id, { title: 'Yeni' }, 'admin-id')
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AppException);
    expect(error).toMatchObject({ code: LinksErrorCode.LINK_NOT_FOUND });
    expect((error as AppException).getStatus()).toBe(404);
    expect(prisma.link.update).not.toHaveBeenCalled();
  });
});
