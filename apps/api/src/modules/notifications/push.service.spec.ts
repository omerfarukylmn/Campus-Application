import type { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { PushService } from './push.service.js';

function setup(nodeEnv = 'development') {
  const prisma = {
    deviceToken: {
      findMany: vi
        .fn()
        .mockResolvedValue([{ token: 'ExponentPushToken[a]' }, { token: 'ExponentPushToken[b]' }]),
      deleteMany: vi.fn(),
    },
  };
  const config = { get: vi.fn((key: string) => (key === 'NODE_ENV' ? nodeEnv : undefined)) };
  const service = new PushService(
    prisma as unknown as PrismaService,
    config as unknown as ConfigService,
  );
  return { prisma, service };
}

describe('PushService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('Expo push servisine gönderir ve uygulaması silinmiş telefonu temizler', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          { status: 'ok', id: '1' },
          { status: 'error', details: { error: 'DeviceNotRegistered' } },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const { prisma, service } = setup();

    await service.send({}, { title: 'Başlık', body: 'Metin', route: '/announcements/1' });

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body).toHaveLength(2);
    expect(body[0]).toMatchObject({
      to: 'ExponentPushToken[a]',
      title: 'Başlık',
      data: { route: '/announcements/1' },
    });
    expect(prisma.deviceToken.deleteMany).toHaveBeenCalledWith({
      where: { token: { in: ['ExponentPushToken[b]'] } },
    });
  });

  it('servis hata verirse fırlatmaz', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ağ yok')));
    const { service } = setup();
    await expect(service.send({}, { title: 'a', body: 'b' })).resolves.toBeUndefined();
  });

  it('testlerde hiçbir şey göndermez', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { prisma, service } = setup('test');
    await service.send({}, { title: 'a', body: 'b' });
    expect(prisma.deviceToken.findMany).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
