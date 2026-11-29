import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import type { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { MediaErrorCode } from './media.errors.js';
import type { LocalMediaStorage } from './media-storage.js';
import { MediaService } from './media.service.js';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
const ORIGIN = 'http://192.168.1.5:3000';

async function setup() {
  const dir = await mkdtemp(join(tmpdir(), 'media-'));
  const rows = new Map<string, Record<string, unknown>>();
  const prisma = {
    mediaUpload: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        rows.set(data.key as string, { id: data.key, uploadedAt: null, attachedAt: null, ...data });
      }),
      findUnique: vi.fn(
        async ({ where }: { where: { key: string } }) => rows.get(where.key) ?? null,
      ),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) =>
          Object.assign(rows.get(where.id) ?? {}, data),
      ),
      findMany: vi.fn(async ({ where }: { where: { key: { in: string[] }; ownerId: string } }) =>
        [...rows.values()].filter(
          (r) => where.key.in.includes(r.key as string) && r.ownerId === where.ownerId,
        ),
      ),
      updateMany: vi.fn(),
    },
  };
  const env: Record<string, string> = {
    MEDIA_DRIVER: 'local',
    MEDIA_DIR: dir,
    JWT_ACCESS_SECRET: 'x'.repeat(32),
  };
  const service = new MediaService(
    prisma as unknown as PrismaService,
    { get: (key: string) => env[key] } as unknown as ConfigService,
  );
  return { dir, rows, prisma, service };
}

describe('MediaService (yerel depo)', () => {
  let ctx: Awaited<ReturnType<typeof setup>>;
  beforeEach(async () => {
    ctx = await setup();
  });
  afterEach(async () => {
    await rm(ctx.dir, { recursive: true, force: true });
  });

  const tokenOf = (url: string) => url.slice(url.lastIndexOf('/') + 1);

  it('yükleme adresi isteğin geldiği adrese göre üretilir; dosya diske yazılır', async () => {
    const target = await ctx.service.createUpload(
      'u1',
      { purpose: 'LISTING', contentType: 'image/jpeg', size: 13 },
      ORIGIN,
    );
    expect(target.uploadUrl.startsWith(`${ORIGIN}/api/v1/media/upload/`)).toBe(true);
    expect(target.fileUrl).toBe(`${ORIGIN}/api/v1/media/files/${target.key}`);
    await ctx.service.receiveLocal(
      tokenOf(target.uploadUrl),
      'image/jpeg',
      JPEG.length,
      Readable.from([JPEG]),
    );
    const path = (ctx.service.storage as LocalMediaStorage).pathOf(target.key);
    expect(await readFile(path)).toEqual(JPEG);
    expect(ctx.rows.get(target.key)).toMatchObject({ size: JPEG.length });
  });

  it('süresi dolan adres, yanlış tür ve resim olmayan içerik reddedilir', async () => {
    const target = await ctx.service.createUpload(
      'u1',
      { purpose: 'LISTING', contentType: 'image/jpeg', size: 13 },
      ORIGIN,
    );
    const token = tokenOf(target.uploadUrl);
    const later = new Date(Date.now() + 16 * 60_000);
    await expect(
      ctx.service.receiveLocal(token, 'image/jpeg', 13, Readable.from([JPEG]), later),
    ).rejects.toMatchObject({ code: MediaErrorCode.MEDIA_UPLOAD_EXPIRED });
    await expect(
      ctx.service.receiveLocal(token, 'image/png', 13, Readable.from([JPEG])),
    ).rejects.toMatchObject({ code: MediaErrorCode.MEDIA_TYPE_NOT_ALLOWED });
    await expect(
      ctx.service.receiveLocal(token, 'image/jpeg', 5, Readable.from([Buffer.from('<svg>')])),
    ).rejects.toMatchObject({ code: MediaErrorCode.MEDIA_TYPE_NOT_ALLOWED });
    await expect(
      ctx.service.receiveLocal(`${token}x`, 'image/jpeg', 13, Readable.from([JPEG])),
    ).rejects.toMatchObject({ code: MediaErrorCode.MEDIA_UPLOAD_INVALID });
  });

  it('claim: yalnızca kendi yüklediği ve yüklemesi biten, başka kayda bağlı olmayan fotoğraflar', async () => {
    const mine = await ctx.service.createUpload(
      'u1',
      { purpose: 'LISTING', contentType: 'image/jpeg', size: 13 },
      ORIGIN,
    );
    await expect(ctx.service.claim('u1', [mine.fileUrl], 'LISTING', ORIGIN)).rejects.toMatchObject({
      code: MediaErrorCode.MEDIA_NOT_OWNED,
    });
    await ctx.service.receiveLocal(
      tokenOf(mine.uploadUrl),
      'image/jpeg',
      13,
      Readable.from([JPEG]),
    );
    await expect(ctx.service.claim('u2', [mine.fileUrl], 'LISTING', ORIGIN)).rejects.toMatchObject({
      code: MediaErrorCode.MEDIA_NOT_OWNED,
    });
    // Başka bir adresten (ör. telefonun IP'si değişti) gelen aynı anahtar şimdiki adrese çevrilir
    const moved = mine.fileUrl.replace(ORIGIN, 'http://10.0.0.2:3000');
    expect(await ctx.service.claim('u1', [moved], 'LISTING', ORIGIN)).toEqual([mine.fileUrl]);
    ctx.rows.get(mine.key)!.attachedAt = new Date();
    await expect(ctx.service.claim('u1', [mine.fileUrl], 'LISTING', ORIGIN)).rejects.toMatchObject({
      code: MediaErrorCode.MEDIA_NOT_OWNED,
    });
    expect(
      await ctx.service.claim('u1', [mine.fileUrl], 'LISTING', ORIGIN, [mine.fileUrl]),
    ).toHaveLength(1);
  });
});
