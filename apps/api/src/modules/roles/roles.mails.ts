import type { Role } from '@kampus/shared';
import type { MailMessage } from '../../common/index.js';

/** Görev: topluluk, işletme ya da yurt yöneticiliği (rol değil, o kayda atanmak) */
export type DutyKind = 'COMMUNITY' | 'BUSINESS' | 'DORM';

const DUTY_COPY: Record<DutyKind, { title: (name: string) => string; how: string }> = {
  COMMUNITY: {
    title: (name) => `${name} topluluğunun yöneticisi oldun`,
    how: 'Uygulamada Profil → Yönettiğim topluluklar bölümünden etkinlik oluşturabilir, katılımcıları görebilirsin.',
  },
  BUSINESS: {
    title: (name) => `${name} işletmesinin sahibi olarak eklendin`,
    how: 'Uygulamada Profil → İşletmelerim bölümünden kampanya hazırlayıp onaya gönderebilirsin.',
  },
  DORM: {
    title: (name) => `${name} yurdunun yetkilisi oldun`,
    how: 'Uygulamada Profil → Yönettiğim yurtlar bölümünden yurdun bilgi ve fiyat güncellemesini gönderebilirsin.',
  },
};

const ROLE_COPY: Partial<Record<Role, { name: string; how: string }>> = {
  STAFF: {
    name: 'Personel',
    how: 'Uygulamada Profil → Bölüm duyurularım bölümünden kendi bölümünün öğrencilerine duyuru yazabilirsin (profilinde bölümün seçili olmalı). Yemekhane menüsünde personel fiyatını görürsün.',
  },
  MODERATOR: {
    name: 'Moderatör',
    how: 'Uygulamada Profil → Yönetim bölümünden onayları ve şikayetleri görebilir, yönetim paneline aynı hesapla girebilirsin.',
  },
  ADMIN: {
    name: 'Yönetici',
    how: 'Uygulamada Profil → Yönetim bölümünü ve yönetim panelini aynı hesapla kullanabilirsin.',
  },
};

export function dutyTitle(kind: DutyKind, name: string): string {
  return DUTY_COPY[kind].title(name);
}

export function dutyHow(kind: DutyKind): string {
  return DUTY_COPY[kind].how;
}

/** Bildirime ve e-postaya yazılacak rol açıklaması; STUDENT için yoktur */
export function roleCopy(role: Role): { name: string; how: string } | undefined {
  return ROLE_COPY[role];
}

export function dutyMail(to: string, fullName: string, kind: DutyKind, name: string): MailMessage {
  return infoMail(to, fullName, dutyTitle(kind, name), [dutyHow(kind)]);
}

export function rolesMail(to: string, fullName: string, roles: Role[]): MailMessage | null {
  const copies = roles.map(roleCopy).filter((c): c is { name: string; how: string } => !!c);
  if (copies.length === 0) return null;
  const names = copies.map((c) => c.name).join(', ');
  return infoMail(
    to,
    fullName,
    `Kampüs Cepte'de yeni rolün: ${names}`,
    copies.map((c) => `${c.name}: ${c.how}`),
  );
}

/** Kısa bilgilendirme e-postası (düz metin + sade HTML) */
function infoMail(to: string, fullName: string, subject: string, lines: string[]): MailMessage {
  const first = escapeHtml(fullName.split(' ')[0] ?? fullName);
  const ignore =
    'Bunun bir hata olduğunu düşünüyorsan bu e-postayı yanıtlamadan yöneticine haber ver.';
  return {
    to,
    subject,
    text: `Merhaba ${fullName},\n\n${subject}.\n\n${lines.join('\n')}\n\n${ignore}\n\nKampüs Cepte`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#191C1D">
<p>Merhaba ${first},</p><p style="font-size:18px;font-weight:bold;color:#00677C">${escapeHtml(subject)}</p>
${lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('')}
<p style="color:#40484B">${ignore}<br><br>Kampüs Cepte</p></div>`,
  };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
