import { createHmac, timingSafeEqual } from 'node:crypto';
import { mkdir, rename, rm, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import type { MediaContentType } from '@kampus/shared';
import { API_PREFIX } from '../../app.setup.js';
import { presignS3Url } from './s3-presign.js';

/** Depodaki anahtar biçimi: listing/2026/10/<uuid>.jpg */
export const MEDIA_KEY_PATTERN = /^[a-z]+\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

export interface UploadTarget {
  uploadUrl: string;
  /** Yükleme isteğine eklenecek başlıklar */
  headers: Record<string, string>;
}

/** Fotoğrafların durduğu yer. local: sunucunun diski · s3: Cloudflare R2 / AWS S3 */
export interface MediaStorage {
  readonly driver: 'local' | 's3';
  /** origin: isteğin geldiği adres (MEDIA_PUBLIC_URL yoksa adresler bundan üretilir) */
  uploadTarget(input: {
    key: string;
    contentType: MediaContentType;
    expiresAt: Date;
    origin: string;
  }): UploadTarget;
  publicUrl(key: string, origin: string): string;
  /** Adres bu deponun bir dosyasıysa anahtarı; değilse null */
  keyFromUrl(url: string): string | null;
  remove(key: string): Promise<void>;
}

// ---------------------------------------------------------------- yerel disk

interface LocalTokenPayload {
  /** anahtar */
  k: string;
  /** içerik türü */
  t: MediaContentType;
  /** son geçerlilik (sn) */
  e: number;
}

const b64 = (value: Buffer | string) => Buffer.from(value).toString('base64url');

/**
 * Sunucunun diskinde saklama. Yükleme adresi API'nin kendisidir (PUT /media/upload/<imzalı anahtar>);
 * dosyalar GET /media/files/... ile sunulur. Tek sunucu için uygundur.
 */
export class LocalMediaStorage implements MediaStorage {
  readonly driver = 'local' as const;
  private readonly root: string;

  constructor(
    dir: string,
    private readonly secret: string,
    private readonly publicBase?: string,
  ) {
    this.root = resolve(dir);
  }

  private base(origin: string): string {
    return `${this.publicBase ?? origin}/${API_PREFIX}/media`;
  }

  uploadTarget(input: {
    key: string;
    contentType: MediaContentType;
    expiresAt: Date;
    origin: string;
  }): UploadTarget {
    const payload: LocalTokenPayload = {
      k: input.key,
      t: input.contentType,
      e: Math.floor(input.expiresAt.getTime() / 1000),
    };
    const body = b64(JSON.stringify(payload));
    const token = `${body}.${this.sign(body)}`;
    return {
      uploadUrl: `${this.base(input.origin)}/upload/${token}`,
      headers: { 'content-type': input.contentType },
    };
  }

  /** Yükleme anahtarını doğrular; imza bozuksa null */
  readToken(token: string): LocalTokenPayload | null {
    const [body, signature] = token.split('.');
    if (!body || !signature) return null;
    const expected = Buffer.from(this.sign(body));
    const given = Buffer.from(signature);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    try {
      const payload = JSON.parse(
        Buffer.from(body, 'base64url').toString('utf8'),
      ) as LocalTokenPayload;
      return MEDIA_KEY_PATTERN.test(payload.k) ? payload : null;
    } catch {
      return null;
    }
  }

  publicUrl(key: string, origin: string): string {
    return `${this.base(origin)}/files/${key}`;
  }

  keyFromUrl(url: string): string | null {
    const match = /\/media\/files\/([^?#]+)$/.exec(url);
    const key = match?.[1];
    return key && MEDIA_KEY_PATTERN.test(key) ? key : null;
  }

  /** Diskteki yol (anahtar doğrulanmış olmalı) */
  pathOf(key: string): string {
    return join(this.root, ...key.split('/'));
  }

  /** Geçici dosyayı yerine taşır */
  async commit(tmpPath: string, key: string): Promise<void> {
    const target = this.pathOf(key);
    await mkdir(dirname(target), { recursive: true });
    await rename(tmpPath, target);
  }

  tmpPathOf(key: string): string {
    return join(this.root, '.tmp', key.replaceAll('/', '_'));
  }

  async ensureTmpDir(): Promise<void> {
    await mkdir(join(this.root, '.tmp'), { recursive: true });
  }

  async exists(key: string): Promise<boolean> {
    try {
      return (await stat(this.pathOf(key))).isFile();
    } catch {
      return false;
    }
  }

  async remove(key: string): Promise<void> {
    await rm(this.pathOf(key), { force: true });
  }

  private sign(body: string): string {
    return createHmac('sha256', `media-upload:${this.secret}`).update(body).digest('base64url');
  }
}

// ---------------------------------------------------------------- S3 uyumlu

export interface S3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** Kovanın herkese açık adresi (https://pub-xxxx.r2.dev) */
  publicUrl: string;
}

/** Cloudflare R2 / AWS S3: telefon dosyayı doğrudan depoya gönderir (önceden imzalanmış PUT) */
export class S3MediaStorage implements MediaStorage {
  readonly driver = 's3' as const;

  constructor(private readonly config: S3Config) {}

  private sign(method: 'PUT' | 'DELETE', key: string, expiresSeconds: number): string {
    return presignS3Url({
      method,
      endpoint: this.config.endpoint,
      region: this.config.region,
      bucket: this.config.bucket,
      key,
      accessKeyId: this.config.accessKeyId,
      secretAccessKey: this.config.secretAccessKey,
      expiresSeconds,
    });
  }

  uploadTarget(input: {
    key: string;
    contentType: MediaContentType;
    expiresAt: Date;
  }): UploadTarget {
    const seconds = Math.max(60, Math.round((input.expiresAt.getTime() - Date.now()) / 1000));
    return {
      uploadUrl: this.sign('PUT', input.key, seconds),
      headers: { 'content-type': input.contentType },
    };
  }

  publicUrl(key: string): string {
    return `${this.config.publicUrl}/${key}`;
  }

  keyFromUrl(url: string): string | null {
    const prefix = `${this.config.publicUrl}/`;
    if (!url.startsWith(prefix)) return null;
    const key = url.slice(prefix.length);
    return MEDIA_KEY_PATTERN.test(key) ? key : null;
  }

  async remove(key: string): Promise<void> {
    const response = await fetch(this.sign('DELETE', key, 60), { method: 'DELETE' });
    if (!response.ok && response.status !== 404) {
      throw new Error(`Depodan silinemedi (${response.status})`);
    }
  }
}
