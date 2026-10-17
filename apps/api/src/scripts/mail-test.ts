/**
 * E-posta ayarını denemek için tek bir deneme e-postası gönderir:
 *   pnpm --filter api mail:test adresin@ornek.com
 * apps/api/.env içindeki SMTP_URL ve MAIL_FROM kullanılır. Sonuç Türkçe olarak yazılır;
 * kullanıcı adı ve SMTP anahtarı ekrana yazılmaz.
 */
import 'dotenv/config';
import { createTransport } from 'nodemailer';
import { smtpTarget } from '../common/mail/mail.service.js';

const to = process.argv[2];
const url = process.env.SMTP_URL;
const from = process.env.MAIL_FROM ?? 'Kampüs Cepte <no-reply@kampus.local>';

if (!to || !to.includes('@')) {
  console.error('Kullanım: pnpm --filter api mail:test adresin@ornek.com');
  process.exit(1);
}
if (!url) {
  console.error('SMTP_URL boş. apps/api/.env dosyasına SMTP_URL satırını yazın (.env.example).');
  process.exit(1);
}

const target = smtpTarget(url);
console.log(`Sunucu: ${target?.host}:${target?.port} · Gönderen: ${from} · Alıcı: ${to}`);

try {
  const transporter = createTransport(url);
  await transporter.verify();
  console.log('Bağlantı tamam, e-posta gönderiliyor…');
  const info = await transporter.sendMail({
    from,
    to,
    subject: 'Kampüs Cepte deneme e-postası',
    text: 'Bu e-posta geldiyse kayıt kodları ve bilgilendirme e-postaları da gelecek demektir.',
  });
  console.log(`Gönderildi (${info.messageId}). Gelen kutusuna ve Spam klasörüne bakın.`);
  if (target?.port === '1025') {
    console.log(
      'Not: Bu Mailpit; e-posta gerçek adrese gitmez, http://localhost:8025 adresinde görünür.',
    );
  }
} catch (error) {
  console.error(`Gönderilemedi: ${error instanceof Error ? error.message : String(error)}`);
  console.error(
    'Kontrol edin: SMTP kullanıcı adı (@ işareti %40 yazılır), SMTP anahtarı ve MAIL_FROM adresinin sağlayıcıda doğrulanmış olması.',
  );
  process.exit(1);
}
