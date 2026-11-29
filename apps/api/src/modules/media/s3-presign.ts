import { createHash, createHmac } from 'node:crypto';

/** AWS Signature V4 ile önceden imzalanmış adres (S3, Cloudflare R2 ve S3 uyumlu depolar). Sahibi: Üye 7 */
export interface PresignInput {
  method: 'GET' | 'PUT' | 'DELETE';
  /** https://<hesap>.r2.cloudflarestorage.com veya https://s3.eu-central-1.amazonaws.com */
  endpoint: string;
  region: string;
  bucket: string;
  key: string;
  accessKeyId: string;
  secretAccessKey: string;
  expiresSeconds: number;
  now?: Date;
  /** true: endpoint/bucket/key (R2, MinIO) · false: bucket.endpoint/key (AWS sanal barındırma) */
  pathStyle?: boolean;
}

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const hmac = (key: Buffer | string, value: string) =>
  createHmac('sha256', key).update(value).digest();
/** RFC 3986: harf, rakam ve -_.~ dışındakiler kodlanır */
const encode = (value: string) =>
  encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );

export function presignS3Url(input: PresignInput): string {
  const now = input.now ?? new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const date = amzDate.slice(0, 8);
  const endpoint = new URL(input.endpoint);
  const pathStyle = input.pathStyle ?? true;
  const host = pathStyle ? endpoint.host : `${input.bucket}.${endpoint.host}`;
  const keyPath = input.key.split('/').map(encode).join('/');
  const path = pathStyle ? `/${encode(input.bucket)}/${keyPath}` : `/${keyPath}`;
  const scope = `${date}/${input.region}/s3/aws4_request`;

  const query: [string, string][] = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', `${input.accessKeyId}/${scope}`],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(input.expiresSeconds)],
    ['X-Amz-SignedHeaders', 'host'],
  ];
  const canonicalQuery = query
    .map(([k, v]) => [encode(k), encode(v)] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
  const canonicalRequest = [
    input.method,
    path,
    canonicalQuery,
    `host:${host}\n`,
    'host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonicalRequest)].join('\n');
  const signingKey = hmac(
    hmac(hmac(hmac(`AWS4${input.secretAccessKey}`, date), input.region), 's3'),
    'aws4_request',
  );
  const signature = createHmac('sha256', signingKey).update(stringToSign).digest('hex');
  return `${endpoint.protocol}//${host}${path}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}
