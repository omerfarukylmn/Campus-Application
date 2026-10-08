import { presignS3Url } from './s3-presign.js';

describe('presignS3Url', () => {
  it('AWS belgesindeki örnek imzayı üretir (GET, sanal barındırma)', () => {
    // https://docs.aws.amazon.com/AmazonS3/latest/API/sigv4-query-string-auth.html
    const url = presignS3Url({
      method: 'GET',
      endpoint: 'https://s3.amazonaws.com',
      region: 'us-east-1',
      bucket: 'examplebucket',
      key: 'test.txt',
      accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
      secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
      expiresSeconds: 86400,
      now: new Date('2013-05-24T00:00:00Z'),
      pathStyle: false,
    });
    expect(url).toBe(
      'https://examplebucket.s3.amazonaws.com/test.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256' +
        '&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request' +
        '&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host' +
        '&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404',
    );
  });

  it('R2 (yol biçimi): kova adı yolda, anahtar klasörleri korunur', () => {
    const url = presignS3Url({
      method: 'PUT',
      endpoint: 'https://acc.r2.cloudflarestorage.com',
      region: 'auto',
      bucket: 'kampus-media',
      key: 'listing/2026/10/a.jpg',
      accessKeyId: 'k',
      secretAccessKey: 's',
      expiresSeconds: 900,
      now: new Date('2026-10-08T10:00:00Z'),
    });
    expect(url).toMatch(
      /^https:\/\/acc\.r2\.cloudflarestorage\.com\/kampus-media\/listing\/2026\/10\/a\.jpg\?X-Amz-Algorithm=/,
    );
    expect(url).toContain('X-Amz-Expires=900');
    expect(url).toMatch(/X-Amz-Signature=[0-9a-f]{64}$/);
  });
});
