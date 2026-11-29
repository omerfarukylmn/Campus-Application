import { AUTH_RULES } from '@kampus/shared';
import type { MailMessage } from '../../common/index.js';
import type { EmailCodePurpose } from '../../generated/prisma/enums.js';

const COPY: Record<EmailCodePurpose, { subject: string; intro: string }> = {
  VERIFY_EMAIL: {
    subject: 'Kampüs Cepte doğrulama kodun',
    intro: 'Kampüs Cepte hesabını etkinleştirmek için uygulamaya şu kodu gir:',
  },
  RESET_PASSWORD: {
    subject: 'Kampüs Cepte şifre sıfırlama kodun',
    intro: 'Şifreni sıfırlamak için uygulamaya şu kodu gir:',
  },
};

/** Doğrulama ve şifre sıfırlama e-postası (düz metin + sade HTML) */
export function codeMail(
  purpose: EmailCodePurpose,
  to: string,
  fullName: string,
  code: string,
): MailMessage {
  const { subject, intro } = COPY[purpose];
  const ttl = `Kod ${AUTH_RULES.CODE_TTL_MINUTES} dakika geçerlidir.`;
  const ignore = 'Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.';
  const name = escapeHtml(fullName.split(' ')[0] ?? fullName);
  return {
    to,
    subject,
    text: `Merhaba ${fullName},\n\n${intro}\n\n${code}\n\n${ttl}\n${ignore}\n\nKampüs Cepte`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#191C1D">
<p>Merhaba ${name},</p><p>${intro}</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#00677C;margin:24px 0">${code}</p>
<p>${ttl}<br>${ignore}</p><p style="color:#40484B">Kampüs Cepte</p></div>`,
  };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
