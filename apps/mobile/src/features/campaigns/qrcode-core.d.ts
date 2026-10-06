/**
 * qrcode paketinin yalnızca matris üreten çekirdeği (Node'a özgü fs/zlib içermez).
 * Tipler @types/qrcode'dan gelir.
 */
declare module 'qrcode/lib/core/qrcode' {
  import type { QRCode, QRCodeOptions } from 'qrcode';

  export function create(text: string, options?: QRCodeOptions): QRCode;
}
