import type { ConfigService } from '@nestjs/config';
import { MailService, smtpTarget } from './mail.service.js';

const config = (values: Record<string, string | undefined>) =>
  ({
    get: (key: string, fallback?: string) => values[key] ?? fallback,
  }) as unknown as ConfigService;

describe('MailService', () => {
  it('SMTP adresinden yalnızca sunucu ve port çıkar (kullanıcı adı ve anahtar atılır)', () => {
    expect(smtpTarget('smtp://8a1b%40smtp-brevo.com:gizli@smtp-relay.brevo.com:587')).toEqual({
      host: 'smtp-relay.brevo.com',
      port: '587',
    });
    expect(smtpTarget('smtps://u:p@mail.ornek.com')).toEqual({
      host: 'mail.ornek.com',
      port: '465',
    });
    expect(smtpTarget('gecersiz')).toBeNull();
  });

  it('localhost:1025 Mailpit sayılır; Brevo sayılmaz', () => {
    expect(new MailService(config({ SMTP_URL: 'smtp://localhost:1025' })).usesMailpit).toBe(true);
    expect(
      new MailService(config({ SMTP_URL: 'smtp://u:p@smtp-relay.brevo.com:587' })).usesMailpit,
    ).toBe(false);
  });

  it('SMTP_URL yoksa e-posta gönderilmez, hata da verilmez', async () => {
    const mail = new MailService(config({}));
    await expect(
      mail.send({ to: 'a@firat.edu.tr', subject: 'Kod', text: '123456' }),
    ).resolves.toBeUndefined();
  });

  it('gönderim başarısızsa Türkçe 503 hatası döner', async () => {
    // Kapalı bir porta bağlanmaya çalışır; bağlantı hemen reddedilir
    const mail = new MailService(config({ SMTP_URL: 'smtp://127.0.0.1:9' }));
    await expect(
      mail.send({ to: 'a@firat.edu.tr', subject: 'Kod', text: '123456' }),
    ).rejects.toMatchObject({ status: 503 });
  });
});
