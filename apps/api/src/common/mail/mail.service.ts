import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  /** Düz metin sürümü (zorunlu; bazı e-posta istemcileri HTML göstermez) */
  text: string;
  html?: string;
}

/**
 * E-posta gönderimi. Sahibi: Üye 2
 * SMTP_URL tanımlıysa (geliştirmede docker compose'daki Mailpit) gerçekten gönderir;
 * tanımlı değilse e-postayı terminale yazar. Testlerde bu servis sahte nesneyle değiştirilir.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(config: ConfigService) {
    const url = config.get<string>('SMTP_URL');
    this.transporter = url ? createTransport(url) : null;
    this.from = config.get<string>('MAIL_FROM', 'Kampüs Cepte <no-reply@kampus.local>');
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.transporter) {
      this.logger.log(`E-posta (SMTP_URL yok, gönderilmedi) → ${message.to}\n${message.text}`);
      return;
    }
    await this.transporter.sendMail({ from: this.from, ...message });
  }
}
