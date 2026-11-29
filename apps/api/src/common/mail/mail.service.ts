import { HttpStatus, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommonErrorCode } from '@kampus/shared';
import { createTransport, type Transporter } from 'nodemailer';
import { AppException } from '../errors/app.exception.js';

export interface MailMessage {
  to: string;
  subject: string;
  /** Düz metin sürümü (zorunlu; bazı e-posta istemcileri HTML göstermez) */
  text: string;
  html?: string;
}

/** Geliştirmedeki Mailpit: e-postalar gerçek adrese gitmez, bu adreste görünür */
const MAILPIT_PORT = '1025';
const MAILPIT_WEB = 'http://localhost:8025';

/**
 * E-posta gönderimi. Sahibi: Üye 2
 * - SMTP_URL yoksa e-posta terminale yazılır (gönderilmez).
 * - SMTP_URL Mailpit'i gösteriyorsa (localhost:1025) e-postalar http://localhost:8025 adresine düşer;
 *   gerçek gelen kutusuna gitmez.
 * - Gerçek gönderim için SMTP_URL bir SMTP sağlayıcısını gösterir (ör. Brevo; .env.example'a bakın).
 * Açılışta bağlantı denenir ve sonuç terminale yazılır (şifre yazılmaz). Testlerde sahte nesneyle değişir.
 */
@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;
  /** Yalnızca sunucu ve port (kullanıcı adı ve anahtar loglara yazılmaz) */
  private readonly target: { host: string; port: string } | null;

  constructor(private readonly config: ConfigService) {
    const url = config.get<string>('SMTP_URL');
    this.transporter = url ? createTransport(url) : null;
    this.target = url ? smtpTarget(url) : null;
    this.from = config.get<string>('MAIL_FROM', 'Kampüs Cepte <no-reply@kampus.local>');
  }

  get usesMailpit(): boolean {
    return isMailpit(this.target);
  }

  /** Açılışta SMTP bağlantısını dener; sorun varsa nedenini Türkçe yazar (uygulama yine açılır) */
  async onModuleInit(): Promise<void> {
    if (this.config.get<string>('NODE_ENV') === 'test') return;
    if (!this.transporter || !this.target) {
      this.logger.warn('SMTP_URL boş: e-postalar gönderilmez, kodlar terminale yazılır.');
      return;
    }
    try {
      await this.transporter.verify();
      this.logger.log(
        this.usesMailpit
          ? `E-postalar Mailpit'e gidiyor (gerçek adrese gitmez): ${MAILPIT_WEB}`
          : `E-postalar ${this.target.host}:${this.target.port} üzerinden gönderilecek (gönderen: ${this.from}).`,
      );
    } catch (error) {
      this.logger.error(
        `SMTP sunucusuna bağlanılamadı (${this.target.host}:${this.target.port}): ${reason(error)}. ` +
          (this.usesMailpit
            ? "Mailpit çalışmıyor olabilir: 'docker compose up -d' komutunu çalıştırın."
            : 'apps/api/.env içindeki SMTP_URL kullanıcı adını ve anahtarını kontrol edin.'),
      );
    }
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.transporter) {
      this.logger.log(`E-posta (SMTP_URL yok, gönderilmedi) → ${message.to}\n${message.text}`);
      return;
    }
    try {
      await this.transporter.sendMail({ from: this.from, ...message });
    } catch (error) {
      this.logger.error(`E-posta gönderilemedi → ${message.to}: ${reason(error)}`);
      throw new AppException(
        CommonErrorCode.INTERNAL_ERROR,
        'E-posta şu an gönderilemedi. Biraz sonra tekrar dene.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    if (this.usesMailpit) {
      this.logger.log(`E-posta Mailpit'e düştü → ${message.to} (${MAILPIT_WEB})`);
    }
  }
}

/** smtp://kullanici:anahtar@sunucu:587 → { host, port } (kimlik bilgisi atılır) */
export function smtpTarget(url: string): { host: string; port: string } | null {
  try {
    const parsed = new URL(url);
    const port = parsed.port || (parsed.protocol === 'smtps:' ? '465' : '587');
    return { host: parsed.hostname, port };
  } catch {
    return null;
  }
}

function isMailpit(target: { host: string; port: string } | null): boolean {
  return (
    !!target &&
    target.port === MAILPIT_PORT &&
    ['localhost', '127.0.0.1', 'mailpit'].includes(target.host)
  );
}

function reason(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
