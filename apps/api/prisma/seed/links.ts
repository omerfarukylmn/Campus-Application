import type { PrismaClient } from '../../src/generated/prisma/client.js';

/**
 * links verisi — Sahibi: Üye 1. Tekrar çalıştırılabilir: başlığa göre bulunur, adresler güncellenir.
 * Adresler Fırat Üniversitesi'nin resmi adresleridir (Ekim 2026). Panelden eklenen başka linklere dokunmaz.
 * Ulaşım: Elazığ Belediyesi'nin "Elazığ Ulaşım" uygulaması (otobüs saatleri ve duraklar). Android'de
 * uygulama yüklüyse doğrudan açılır (mobil: features/links/open-link.ts), değilse Google Play sayfası;
 * iPhone'da App Store sayfası açılır, uygulama yüklüyse oradan "Aç" denir.
 */
const LINKS = [
  {
    title: 'OBS',
    url: 'https://jasig.firat.edu.tr/cas/login?service=https://obs.firat.edu.tr/oibs/std',
    icon: 'school',
  },
  { title: 'UZEM', url: 'https://dbs.firat.edu.tr/', icon: 'laptop' },
  { title: 'Kütüphane', url: 'https://kutuphanedb.firat.edu.tr/', icon: 'library' },
  {
    title: 'Akademik takvim',
    url: 'https://tarih.firat.edu.tr/files/181/2026-2027%20AKADEM%C4%B0K%20TAKV%C4%B0M%C4%B0.pdf',
    icon: 'calendar',
  },
  // Üniversite e-postası (@firat.edu.tr): web posta, üniversite hesabıyla (CAS) açılır
  { title: 'E-posta', url: 'https://posta.firat.edu.tr/', icon: 'mail' },
  {
    title: 'Ulaşım',
    url: 'https://play.google.com/store/apps/details?id=com.asis.elazigulasim',
    iosUrl: 'https://apps.apple.com/tr/app/elaz%C4%B1%C4%9F-ula%C5%9F%C4%B1m/id1128652035',
    androidUrl: 'https://play.google.com/store/apps/details?id=com.asis.elazigulasim',
    icon: 'bus',
  },
];

export async function seedLinks(prisma: PrismaClient): Promise<void> {
  for (const [sortOrder, link] of LINKS.entries()) {
    const data = {
      url: link.url,
      iosUrl: link.iosUrl ?? null,
      androidUrl: link.androidUrl ?? null,
      icon: link.icon,
      sortOrder,
      isActive: true,
    };
    const existing = await prisma.link.findFirst({ where: { title: link.title } });
    if (existing) {
      await prisma.link.update({ where: { id: existing.id }, data });
    } else {
      await prisma.link.create({ data: { title: link.title, ...data } });
    }
  }
}
