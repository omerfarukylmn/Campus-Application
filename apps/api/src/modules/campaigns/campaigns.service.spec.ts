import type { AuditService } from '../../common/index.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import type { BusinessesService } from './businesses.service.js';
import { CampaignsErrorCode } from './campaigns.errors.js';
import { CampaignsService } from './campaigns.service.js';

const DAY = 86_400_000;
const now = new Date('2026-11-23T09:00:00Z');
const business = {
  id: 'b1',
  name: 'Kahve Durağı',
  category: 'FOOD',
  description: '',
  address: 'Çarşı',
  lat: null,
  lng: null,
  phone: null,
  openingHours: null,
  logoUrl: null,
  isActive: true,
};
const campaign = (overrides: Record<string, unknown> = {}) => ({
  id: 'c1',
  businessId: 'b1',
  title: 'Sıcak içecekler',
  discountLabel: '%20',
  description: '',
  conditions: [],
  code: 'FIRAT20',
  coverUrl: null,
  startsAt: new Date(now.getTime() - DAY),
  endsAt: new Date(now.getTime() + 10 * DAY),
  status: 'APPROVED',
  submittedAt: null,
  reviewedAt: null,
  rejectReason: null,
  business,
  createdBy: null,
  ...overrides,
});

function setup() {
  const prisma = {
    campaign: {
      findFirst: vi.fn().mockResolvedValue(campaign()),
      findMany: vi.fn().mockResolvedValue([campaign()]),
      count: vi.fn().mockResolvedValue(1),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) =>
        campaign({ ...data, business }),
      ),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => campaign(data)),
    },
    campaignReminder: {
      count: vi.fn().mockResolvedValue(0),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      updateMany: vi.fn(),
    },
  };
  const businesses = {
    canManage: vi.fn().mockResolvedValue(false),
    assertCanManage: vi.fn(),
    getActiveOrThrow: vi.fn().mockResolvedValue(business),
    ownerIds: vi.fn().mockResolvedValue(['o1']),
  };
  const notifications = { notify: vi.fn(), broadcast: vi.fn(), notifyReviewers: vi.fn() };
  const audit = { log: vi.fn() };
  const service = new CampaignsService(
    prisma as unknown as PrismaService,
    businesses as unknown as BusinessesService,
    notifications as unknown as NotificationsService,
    audit as unknown as AuditService,
  );
  return { prisma, businesses, notifications, service };
}

const student = { id: 'u1', roles: ['STUDENT' as const] };

describe('CampaignsService', () => {
  it('kod yalnızca giriş yapana', async () => {
    const { service } = setup();
    expect(await service.findOne('c1')).toMatchObject({ code: null, codeHidden: true });
    expect(await service.findOne('c1', student)).toMatchObject({
      code: 'FIRAT20',
      codeHidden: false,
      canManage: false,
    });
  });

  it('onaylanmamış kampanya yalnızca sahibine ve SKS’ye', async () => {
    const { prisma, businesses, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue(campaign({ status: 'PENDING' }));
    await expect(service.findOne('c1', student)).rejects.toMatchObject({
      code: CampaignsErrorCode.CAMPAIGN_NOT_FOUND,
    });
    await expect(service.findOne('c1', { id: 'm', roles: ['MODERATOR'] })).resolves.toMatchObject({
      status: 'PENDING',
    });
    businesses.canManage.mockResolvedValue(true);
    await expect(service.findOne('c1', student)).resolves.toMatchObject({ canManage: true });
  });

  it('tarih kuralları', async () => {
    const { service } = setup();
    const base = { businessId: 'b1', title: 'Kampanya', discountLabel: '%5' };
    const iso = (days: number) => new Date(Date.now() + days * DAY).toISOString();
    await expect(
      service.create({ ...base, startsAt: iso(2), endsAt: iso(1) }, student),
    ).rejects.toMatchObject({ code: CampaignsErrorCode.CAMPAIGN_INVALID_DATES });
    await expect(
      service.create({ ...base, startsAt: iso(-10), endsAt: iso(-1) }, student),
    ).rejects.toMatchObject({ message: 'Bitiş tarihi geçmiş olamaz' });
    await expect(
      service.create({ ...base, startsAt: iso(0), endsAt: iso(181) }, student),
    ).rejects.toMatchObject({ code: CampaignsErrorCode.CAMPAIGN_INVALID_DATES });
  });

  it('submit: true doğrudan onaya gönderir', async () => {
    const { prisma, service } = setup();
    const iso = (days: number) => new Date(Date.now() + days * DAY).toISOString();
    await service.create(
      {
        businessId: 'b1',
        title: 'Kampanya',
        discountLabel: '%5',
        conditions: [' Kimlik ', ''],
        startsAt: iso(0),
        endsAt: iso(5),
        submit: true,
      },
      student,
    );
    expect(prisma.campaign.create.mock.calls[0]?.[0].data).toMatchObject({
      status: 'PENDING',
      conditions: ['Kimlik'],
      createdById: 'u1',
    });
  });

  it('yalnızca taslak ve reddedilen düzenlenir', async () => {
    const { prisma, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue(campaign({ status: 'PENDING' }));
    await expect(service.update('c1', { title: 'Yeni başlık' }, student)).rejects.toMatchObject({
      code: CampaignsErrorCode.CAMPAIGN_NOT_EDITABLE,
    });
  });

  it('onay: sahiplere ve başladıysa herkese bildirim', async () => {
    const { prisma, notifications, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue(campaign({ status: 'PENDING' }));
    prisma.campaign.update.mockResolvedValue(campaign({ status: 'APPROVED' }));
    await service.approve('c1', 'mod', now);
    expect(notifications.notify).toHaveBeenCalledWith(
      ['o1'],
      expect.objectContaining({ title: 'Kampanyan onaylandı', route: '/campaigns/c1' }),
    );
    expect(notifications.broadcast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Yeni kampanya: Kahve Durağı',
        body: '%20 · Sıcak içecekler',
      }),
    );
  });

  it('ileri tarihli kampanyanın onayında genel duyuru yapılmaz; süresi geçen onaylanmaz', async () => {
    const { prisma, notifications, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue(campaign({ status: 'PENDING' }));
    prisma.campaign.update.mockResolvedValue(
      campaign({ status: 'APPROVED', startsAt: new Date(now.getTime() + DAY) }),
    );
    await service.approve('c1', 'mod', now);
    expect(notifications.broadcast).not.toHaveBeenCalled();
    prisma.campaign.findFirst.mockResolvedValue(
      campaign({ status: 'PENDING', endsAt: new Date(now.getTime() - 1) }),
    );
    await expect(service.approve('c1', 'mod', now)).rejects.toMatchObject({
      code: CampaignsErrorCode.CAMPAIGN_INVALID_DATES,
    });
  });

  it('red: gerekçe sahiplere, düzenleme yolu', async () => {
    const { prisma, notifications, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue(campaign({ status: 'PENDING' }));
    await service.reject('c1', 'Koşullar eksik, ekleyin.', 'mod');
    expect(notifications.notify).toHaveBeenCalledWith(
      ['o1'],
      expect.objectContaining({
        route: '/campaigns/edit/c1',
        body: 'Sıcak içecekler: Koşullar eksik, ekleyin.',
      }),
    );
  });

  it('yayındaki kampanya silinmez, önce bitirilir', async () => {
    const { prisma, service } = setup();
    await expect(service.remove('c1', student, now)).rejects.toMatchObject({
      code: CampaignsErrorCode.CAMPAIGN_NOT_EDITABLE,
    });
    await service.end('c1', student, now);
    expect(prisma.campaign.update.mock.calls[0]?.[0].data).toEqual({ endsAt: now });
  });

  it('onaya gönderilince moderatör ve yöneticilere haber verilir', async () => {
    const { notifications, service } = setup();
    await service.create(
      {
        businessId: 'b1',
        title: 'Sıcak içecekler',
        discountLabel: '%20',
        startsAt: new Date(Date.now() + DAY).toISOString(),
        endsAt: new Date(Date.now() + 5 * DAY).toISOString(),
        submit: true,
      },
      { id: 'o1', roles: ['STUDENT'] },
    );
    expect(notifications.notifyReviewers).toHaveBeenCalledWith(
      {
        title: 'Onay bekleyen kampanya',
        body: 'Sıcak içecekler · Kahve Durağı',
        route: '/campaigns/c1',
      },
      'o1',
    );
  });

  it('hatırlat: başlamış kampanyada yalnızca bitiş bildirimi bekler', async () => {
    const { prisma, service } = setup();
    expect(await service.remind('c1', student, now)).toEqual({
      reminding: true,
      startReminder: false,
      endReminder: true,
    });
    expect(prisma.campaignReminder.upsert.mock.calls[0]?.[0].create).toMatchObject({
      startNotifiedAt: now,
      endNotifiedAt: null,
    });
  });

  it('zamanı gelen hatırlatmalar kampanya başına tek bildirimle gider', async () => {
    const { prisma, notifications, service } = setup();
    const row = (userId: string) => ({ campaignId: 'c1', userId, campaign: campaign() });
    prisma.campaignReminder.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([row('u1'), row('u2')]);
    expect(await service.sendDueReminders(now)).toBe(2);
    expect(notifications.notify).toHaveBeenCalledWith(['u1', 'u2'], {
      type: 'CAMPAIGN',
      title: 'Kahve Durağı: kampanya yarın bitiyor',
      body: 'Sıcak içecekler · %20. Kaçırma!',
      route: '/campaigns/c1',
    });
    expect(prisma.campaignReminder.updateMany).toHaveBeenCalledWith({
      where: { campaignId: 'c1', userId: { in: ['u1', 'u2'] } },
      data: { endNotifiedAt: now, startNotifiedAt: now },
    });
  });
});
