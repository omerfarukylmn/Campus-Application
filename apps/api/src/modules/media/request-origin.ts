import type { Request } from 'express';

/** İsteğin dışarıdan görünen adresi (vekil sunucu arkasında X-Forwarded-* başlıklarına bakar) */
export function requestOrigin(req: Request): string {
  const first = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value[0] : value)?.split(',')[0]?.trim();
  const proto = first(req.headers['x-forwarded-proto']) ?? req.protocol;
  const host = first(req.headers['x-forwarded-host']) ?? req.headers.host ?? 'localhost';
  return `${proto}://${host}`;
}
