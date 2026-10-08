import { randomUUID } from 'node:crypto';
import { open, rm } from 'node:fs/promises';
import type { Readable } from 'node:stream';
import {
  HttpStatus,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  MEDIA_CONTENT_TYPES,
  MEDIA_EXTENSIONS,
  MEDIA_RULES,
  type MediaContentType,
  type MediaPurpose,
} from '@kampus/shared';
import { AppException } from '../../common/index.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateMediaUploadDto, MediaUploadTargetDto } from './dto/media.dto.js';
import { MediaErrorCode } from './media.errors.js';
import {
  LocalMediaStorage,
  MEDIA_KEY_PATTERN,
  type MediaStorage,
  S3MediaStorage,
} from './media-storage.js';

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

/** Dosyanın ilk baytlarına bakarak gerçekten resim mi diye denetler */
function matchesMagic(head: Buffer, type: MediaContentType): boolean {
  switch (type) {
    case 'image/jpeg':
      return head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    case 'image/png':
      return head
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/webp':
      return (
        head.subarray(0, 4).toString('ascii') === 'RIFF' &&
        head.subarray(8, 12).toString('ascii') === 'WEBP'
      );
  }
}

const notOwned = () =>
  new AppException(
    MediaErrorCode.MEDIA_NOT_OWNED,
    'Fotoğraflardan biri bulunamadı; yeniden yükleyip deneyin',
    HttpStatus.BAD_REQUEST,
  );

/**
 * Fotoğraf yükleme. Sahibi: Üye 7
 * 1) POST /media/uploads → yükleme adresi (local: API'nin kendisi, s3: önceden imzalanmış adres)
 * 2) Telefon dosyayı o adrese PUT ile gönderir
 * 3) Kayıt (ilan ...) kaydedilirken claim() fotoğrafların bu kullanıcıya ait olduğunu denetler
 * Hiçbir kayda bağlanmayan yüklemeler saatlik temizlikte 24 saat sonra silinir.
 */
@Injectable()
export class MediaService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MediaService.name);
  private timer?: ReturnType<typeof setInterval>;
  readonly storage: MediaStorage;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    const publicUrl = config.get<string>('MEDIA_PUBLIC_URL');
    this.storage =
      config.get<string>('MEDIA_DRIVER') === 's3'
        ? new S3MediaStorage({
            endpoint: config.get<string>('S3_ENDPOINT') ?? '',
            region: config.get<string>('S3_REGION') ?? 'auto',
            bucket: config.get<string>('S3_BUCKET') ?? '',
            accessKeyId: config.get<string>('S3_ACCESS_KEY_ID') ?? '',
            secretAccessKey: config.get<string>('S3_SECRET_ACCESS_KEY') ?? '',
            publicUrl: publicUrl ?? '',
          })
        : new LocalMediaStorage(
            config.get<string>('MEDIA_DIR') ?? 'uploads',
            config.get<string>('JWT_ACCESS_SECRET') ?? '',
            publicUrl,
          );
  }

  onApplicationBootstrap(): void {
    if (this.config.get<string>('NODE_ENV') === 'test') return;
    this.timer = setInterval(() => {
      this.cleanupOrphans().catch((error: unknown) =>
        this.logger.error('Bağlanmamış yüklemeler temizlenemedi', error),
      );
    }, CLEANUP_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async createUpload(
    ownerId: string,
    dto: CreateMediaUploadDto,
    origin: string,
    now = new Date(),
  ): Promise<MediaUploadTargetDto> {
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const key = `${dto.purpose.toLowerCase()}/${now.getUTCFullYear()}/${month}/${randomUUID()}.${MEDIA_EXTENSIONS[dto.contentType]}`;
    const expiresAt = new Date(now.getTime() + MEDIA_RULES.UPLOAD_TTL_MINUTES * 60_000);
    await this.prisma.mediaUpload.create({
      data: { key, ownerId, purpose: dto.purpose, contentType: dto.contentType },
    });
    const target = this.storage.uploadTarget({
      key,
      contentType: dto.contentType,
      expiresAt,
      origin,
    });
    return {
      key,
      uploadUrl: target.uploadUrl,
      method: 'PUT',
      headers: target.headers,
      fileUrl: this.storage.publicUrl(key, origin),
      expiresAt: expiresAt.toISOString(),
    };
  }

  /** Yerel depo: PUT /media/upload/:token gövdesini diske yazar */
  async receiveLocal(
    token: string,
    contentType: string | undefined,
    contentLength: number,
    body: Readable,
    now = new Date(),
  ): Promise<void> {
    const storage = this.localOrThrow();
    const payload = storage.readToken(token);
    if (!payload) {
      throw new AppException(
        MediaErrorCode.MEDIA_UPLOAD_INVALID,
        'Yükleme adresi geçersiz',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (payload.e * 1000 < now.getTime()) {
      throw new AppException(
        MediaErrorCode.MEDIA_UPLOAD_EXPIRED,
        'Yükleme adresinin süresi doldu; yeniden deneyin',
        HttpStatus.BAD_REQUEST,
      );
    }
    const type = contentType?.split(';')[0]?.trim().toLowerCase();
    if (type !== payload.t) {
      throw new AppException(
        MediaErrorCode.MEDIA_TYPE_NOT_ALLOWED,
        'Dosya türü yükleme isteğiyle uyuşmuyor',
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
      );
    }
    if (contentLength > MEDIA_RULES.MAX_BYTES) throw this.tooLarge();
    const row = await this.prisma.mediaUpload.findUnique({ where: { key: payload.k } });
    if (!row) {
      throw new AppException(
        MediaErrorCode.MEDIA_UPLOAD_INVALID,
        'Yükleme kaydı bulunamadı',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (row.uploadedAt) {
      throw new AppException(
        MediaErrorCode.MEDIA_ALREADY_UPLOADED,
        'Bu dosya zaten yüklendi',
        HttpStatus.CONFLICT,
      );
    }

    await storage.ensureTmpDir();
    const tmp = `${storage.tmpPathOf(payload.k)}.${randomUUID()}`;
    const file = await open(tmp, 'w');
    let size = 0;
    let head = Buffer.alloc(0);
    try {
      for await (const chunk of body as AsyncIterable<Buffer>) {
        size += chunk.length;
        if (size > MEDIA_RULES.MAX_BYTES) throw this.tooLarge();
        if (head.length < 12) head = Buffer.concat([head, chunk.subarray(0, 12 - head.length)]);
        await file.write(chunk);
      }
    } catch (error) {
      await file.close();
      await rm(tmp, { force: true });
      throw error;
    }
    await file.close();
    if (size === 0 || !matchesMagic(head, payload.t)) {
      await rm(tmp, { force: true });
      throw new AppException(
        MediaErrorCode.MEDIA_TYPE_NOT_ALLOWED,
        'Dosya bir fotoğraf (JPEG, PNG, WebP) değil',
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
      );
    }
    await storage.commit(tmp, payload.k);
    await this.prisma.mediaUpload.update({
      where: { id: row.id },
      data: { size, uploadedAt: now },
    });
  }

  /** Yerel depo: GET /media/files/... için diskteki dosya */
  async openLocal(key: string): Promise<{ path: string; contentType: MediaContentType } | null> {
    if (this.storage.driver !== 'local' || !MEDIA_KEY_PATTERN.test(key)) return null;
    const storage = this.storage as LocalMediaStorage;
    if (!(await storage.exists(key))) return null;
    const ext = key.slice(key.lastIndexOf('.') + 1);
    const contentType =
      MEDIA_CONTENT_TYPES.find((t) => MEDIA_EXTENSIONS[t] === ext) ?? 'image/jpeg';
    return { path: storage.pathOf(key), contentType };
  }

  /**
   * Kayda yazılacak fotoğrafları denetler: hepsi bu kişinin bu amaçla yüklediği (ve yüklemesi biten)
   * dosyalar olmalı. Bağlandı olarak işaretler ve depodaki gerçek adreslerini döndürür.
   */
  async claim(
    ownerId: string,
    urls: string[],
    purpose: MediaPurpose,
    origin: string,
    /** Düzenlenen kaydın şu anki fotoğrafları (zaten bağlı olanlar yalnızca bunlar olabilir) */
    current: string[] = [],
    now = new Date(),
  ): Promise<string[]> {
    if (urls.length === 0) return [];
    const keys = urls.map((url) => this.storage.keyFromUrl(url));
    if (keys.some((key) => key === null)) throw notOwned();
    const unique = [...new Set(keys as string[])];
    const own = new Set(current.map((url) => this.storage.keyFromUrl(url)).filter(Boolean));
    const rows = await this.prisma.mediaUpload.findMany({
      where: { key: { in: unique }, ownerId, purpose },
      select: { key: true, uploadedAt: true, attachedAt: true },
    });
    // Başka bir kayda bağlı fotoğraf ikinci kez kullanılamaz (biri silinince diğeri bozulmasın)
    const ready = new Set(
      rows
        .filter((r) => this.storage.driver === 's3' || r.uploadedAt)
        .filter((r) => !r.attachedAt || own.has(r.key))
        .map((r) => r.key),
    );
    if (unique.some((key) => !ready.has(key))) throw notOwned();
    await this.prisma.mediaUpload.updateMany({
      where: { key: { in: unique }, attachedAt: null },
      data: { attachedAt: now },
    });
    return unique.map((key) => this.storage.publicUrl(key, origin));
  }

  /** Kayıttan çıkarılan fotoğraflar: temizlikte silinmek üzere bağlantısı kaldırılır */
  async release(urls: string[], now = new Date()): Promise<void> {
    const keys = urls.map((url) => this.storage.keyFromUrl(url)).filter((k): k is string => !!k);
    if (keys.length === 0) return;
    await this.prisma.mediaUpload.updateMany({
      where: { key: { in: keys } },
      // createdAt geri alınmaz; çıkarılan fotoğraf bir sonraki temizlikte silinir
      data: { attachedAt: null, updatedAt: now },
    });
  }

  /** Bağlanmamış ve 24 saati geçmiş yüklemeleri siler; silinen sayısı */
  async cleanupOrphans(now = new Date()): Promise<number> {
    const rows = await this.prisma.mediaUpload.findMany({
      where: {
        attachedAt: null,
        createdAt: { lt: new Date(now.getTime() - MEDIA_RULES.ORPHAN_HOURS * HOUR) },
      },
      select: { id: true, key: true },
      take: 500,
    });
    for (const row of rows) {
      await this.storage.remove(row.key);
      await this.prisma.mediaUpload.delete({ where: { id: row.id } });
    }
    return rows.length;
  }

  private localOrThrow(): LocalMediaStorage {
    if (this.storage.driver !== 'local') {
      throw new AppException(
        MediaErrorCode.MEDIA_NOT_FOUND,
        'Bu sunucuda yükleme depoya doğrudan yapılır',
        HttpStatus.NOT_FOUND,
      );
    }
    return this.storage as LocalMediaStorage;
  }

  private tooLarge() {
    return new AppException(
      MediaErrorCode.MEDIA_TOO_LARGE,
      'Fotoğraf en fazla 10 MB olabilir',
      HttpStatus.PAYLOAD_TOO_LARGE,
    );
  }
}
