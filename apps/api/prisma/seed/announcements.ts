import { foldSearchText } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import type { AnnouncementCategory } from '../../src/generated/prisma/enums.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

interface SampleAnnouncement {
  title: string;
  unit: string;
  category: AnnouncementCategory;
  body: string;
  /** Şu andan kaç ms önce yayımlandı (eksi: gelecekte, zamanlanmış) */
  ago: number | null;
  isPinned?: boolean;
  keyDates?: { label: string; value: string }[];
}

/**
 * announcements verisi — Sahibi: Üye 1. Tekrar çalıştırılabilir: aynı başlıklı duyuru tekrar eklenmez.
 * Gerçek üniversite duyuruları sitelerden okunur ("Bölümüm" ve "Üniversite" sekmeleri); panelden
 * yayımlananlar uygulamanın kendi duyurularıdır. Buradakiler yalnızca uygulamanın gerçek
 * özelliklerini anlatır; uydurma tarih veya kural içermez.
 */
const SAMPLES: SampleAnnouncement[] = [
  {
    title: 'Bölüm duyuruları artık uygulamada',
    unit: 'Kampüs Cepte',
    category: 'ACADEMIC',
    ago: 2 * HOUR,
    isPinned: true,
    body: 'Duyurular ekranındaki “Bölümüm” sekmesi, profilinde seçtiğin bölümün web sitesindeki duyuruları gösterir. Yeni bir duyuru eklendiğinde bildirim alırsın.\n\nBölümünü Profil → Profili düzenle ekranından seçebilirsin. “Üniversite” sekmesinde www.firat.edu.tr duyuruları ve uygulama duyuruları birlikte listelenir.',
  },
  {
    title: 'Otobüs saatleri için Elazığ Ulaşım',
    unit: 'Kampüs Cepte',
    category: 'TRANSPORT',
    ago: DAY,
    body: 'Anasayfadaki “Ulaşım” düğmesi Elazığ Belediyesi’nin Elazığ Ulaşım uygulamasını açar; hatları, durakları ve otobüs saatlerini oradan görebilirsin. Uygulama telefonunda yüklü değilse mağaza sayfası açılır.',
  },
  {
    title: 'Yemekhane menüsü uygulamada',
    unit: 'Kampüs Cepte',
    category: 'DINING',
    ago: 2 * DAY,
    body: 'Günün ve haftanın menüsünü Yemekhane ekranında görebilirsin. Yemeklere puan verip yorum yazabilirsin.',
  },
  {
    title: 'Örnek taslak duyuru',
    unit: 'Kampüs Cepte',
    category: 'CAMPUS',
    ago: null,
    body: 'Bu taslak yalnızca panelde görünür; yayın tarihi verilmediği için uygulamada listelenmez.',
  },
];

/** Önceki sürümlerin örnek duyuruları (gerçek değildi): veritabanında varsa kaldırılır */
const RETIRED_SAMPLE_TITLES = [
  'Güz dönemi final sınav programı açıklandı',
  'Kayıt yenileme için son gün 27 Kasım',
  'Kampüs ringi sefer saatleri değişti',
  'Merkezi yemekhane cumartesi kapalı',
  'Kütüphane final haftasında 7/24 açık',
  'Erasmus+ staj hareketliliği başvuruları başladı',
  'Bahar dönemi kulüp tanıtım günleri',
];

export async function seedAnnouncements(prisma: PrismaClient): Promise<void> {
  await prisma.announcement.updateMany({
    where: { title: { in: RETIRED_SAMPLE_TITLES }, deletedAt: null },
    data: { deletedAt: new Date() },
  });

  const now = Date.now();
  for (const sample of SAMPLES) {
    const exists = await prisma.announcement.findFirst({
      where: { title: sample.title, deletedAt: null },
      select: { id: true },
    });
    const searchText = foldSearchText(`${sample.title} ${sample.unit} ${sample.body}`);
    if (exists) {
      // Uygulamanın adı değişince (Kampüs → Kampüs Cepte) eski kayıtların birimi de güncellensin
      await prisma.announcement.update({
        where: { id: exists.id },
        data: { unit: sample.unit, searchText },
      });
      continue;
    }
    await prisma.announcement.create({
      data: {
        title: sample.title,
        body: sample.body,
        category: sample.category,
        unit: sample.unit,
        isPinned: sample.isPinned ?? false,
        publishedAt: sample.ago === null ? null : new Date(now - sample.ago),
        keyDates: sample.keyDates ?? [],
        searchText,
      },
    });
  }
}

/** Personelin örnek bölüm duyurusu: yalnızca o bölümün "Bölümüm" sekmesinde görünür */
const DEPARTMENT_SAMPLES: { authorEmail: string; title: string; ago: number; body: string }[] = [
  {
    authorEmail: 'personel@firat.edu.tr',
    title: 'Bölüm duyurularımız artık Kampüs Cepte’de',
    ago: 3 * HOUR,
    body: 'Bölüm duyurularımızı bundan sonra Kampüs Cepte üzerinden de paylaşacağız. Bu duyurular yalnızca bölümümüzün öğrencilerine, Duyurular ekranındaki “Bölümüm” sekmesinde görünür; bildirim açıksa telefonuna da gelir.\n\nBölüm web sitesindeki duyurular da aynı sekmede listelenmeye devam eder.',
  },
];

/**
 * Örnek bölüm duyuruları (yalnızca geliştirme): yazan personel ve bölümü seedUsers'tan sonra
 * bulunur. Tekrar çalıştırılabilir: aynı başlıklı duyuru tekrar eklenmez.
 */
export async function seedDepartmentAnnouncements(prisma: PrismaClient): Promise<void> {
  const now = Date.now();
  for (const sample of DEPARTMENT_SAMPLES) {
    const author = await prisma.user.findUnique({
      where: { email: sample.authorEmail },
      select: { id: true, profile: { select: { department: true } } },
    });
    const department = author?.profile?.department;
    if (!author || !department) continue;
    const exists = await prisma.announcement.findFirst({
      where: { title: sample.title, deletedAt: null },
      select: { id: true },
    });
    if (exists) continue;
    await prisma.announcement.create({
      data: {
        title: sample.title,
        body: sample.body,
        category: 'ACADEMIC',
        unit: department.name,
        publishedAt: new Date(now - sample.ago),
        searchText: foldSearchText(`${sample.title} ${department.name} ${sample.body}`),
        authorId: author.id,
        departmentId: department.id,
      },
    });
  }
}
