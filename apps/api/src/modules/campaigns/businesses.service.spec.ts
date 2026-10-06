import type { AuditService, UserLifecycleService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { RolesService } from '../roles/roles.service.js';
import { BusinessesService } from './businesses.service.js';
import { CampaignsErrorCode } from './campaigns.errors.js';

const business = {
  id: 'b1',
  name: 'Kahve Durağı',
  address: 'Çarşı',
  description: '',
  isActive: true,
};

function setup() {
  const prisma = {
    business: {
      findFirst: vi.fn().mockResolvedValue(business),
      findUniqueOrThrow: vi
        .fn()
        .mockResolvedValue({ ...business, owners: [], _count: { campaigns: 0 } }),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        ...business,
        ...data,
      })),
    },
    businessOwner: {
      count: vi.fn().mockResolvedValue(0),
      findMany: vi.fn().mockResolvedValue([{ userId: 'old' }]),
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    user: { findMany: vi.fn().mockResolvedValue([{ id: 'new' }]) },
    campaign: { count: vi.fn().mockResolvedValue(0) },
    $transaction: vi.fn((ops: unknown[]) => Promise.all(ops)),
  };
  const roles = { grant: vi.fn(), revoke: vi.fn() };
  const audit = { log: vi.fn() };
  const service = new BusinessesService(
    prisma as unknown as PrismaService,
    roles as unknown as RolesService,
    audit as unknown as AuditService,
    { onUserDeleted: vi.fn() } as unknown as UserLifecycleService,
  );
  return { prisma, roles, service };
}

describe('BusinessesService', () => {
  it('ADMIN her işletmeyi, sahip kendi işletmesini yönetir', async () => {
    const { prisma, service } = setup();
    expect(await service.canManage({ id: 'a', roles: ['ADMIN'] }, 'b1')).toBe(true);
    expect(await service.canManage(undefined, 'b1')).toBe(false);
    prisma.businessOwner.count.mockResolvedValueOnce(1);
    expect(await service.canManage({ id: 'o', roles: ['BUSINESS'] }, 'b1')).toBe(true);
  });

  it('sahip ata: yeniye BUSINESS rolü, çıkana (başka işletmesi yoksa) rol geri', async () => {
    const { roles, service } = setup();
    await service.setOwners('b1', ['new'], 'admin');
    expect(roles.grant).toHaveBeenCalledWith('new', 'BUSINESS', 'admin');
    expect(roles.revoke).toHaveBeenCalledWith('old', 'BUSINESS', 'admin');
  });

  it('pasif işletme kampanya açamaz; herkese 404', async () => {
    const { prisma, service } = setup();
    prisma.business.findFirst.mockResolvedValue({ ...business, isActive: false });
    await expect(service.getActiveOrThrow('b1')).rejects.toMatchObject({
      code: CampaignsErrorCode.BUSINESS_INACTIVE,
    });
    await expect(service.findOne('b1')).rejects.toMatchObject({
      code: CampaignsErrorCode.BUSINESS_NOT_FOUND,
    });
  });

  it('sahip bilgileri güncellerken arama metni yenilenir', async () => {
    const { prisma, service } = setup();
    prisma.businessOwner.count.mockResolvedValue(1);
    await service.updateInfo(
      'b1',
      { address: 'Harput Mahallesi' },
      { id: 'o', roles: ['BUSINESS'] },
    );
    expect(prisma.business.update.mock.calls[0]?.[0].data.searchText).toContain('harput mahallesi');
  });

  it('yayında kampanyası olan işletme silinmez', async () => {
    const { prisma, service } = setup();
    prisma.campaign.count.mockResolvedValueOnce(1);
    await expect(service.remove('b1', 'admin')).rejects.toMatchObject({
      code: CampaignsErrorCode.BUSINESS_HAS_ACTIVE_CAMPAIGNS,
    });
  });
});
