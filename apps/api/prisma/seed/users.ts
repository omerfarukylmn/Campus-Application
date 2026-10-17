import { Role } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { hashPassword } from '../../src/modules/auth/password.js';

/**
 * users örnek verisi — Sahibi: Üye 2. Tekrar çalıştırılabilir (var olan kayıtlar güncellenir).
 * Bölümler ve web siteleri Fırat Üniversitesi fakülte sitelerindeki "Bölümler" menüsünden alındı
 * (Ekim 2026). Bölüm duyuruları bu sitelerin /announcements-all sayfasından okunur (announcements).
 * Listede olmayan eski bölümler silinmez, pasife alınır. Güncel liste panelden (Kullanıcılar → Bölümler) düzenlenir.
 * Teknoloji Fakültesi'nde Mühendislik Fakültesi'yle aynı adlı bölümler "(Teknoloji F.)" ekiyle ayrılır.
 */
const site = (subdomain: string) => `https://${subdomain}.firat.edu.tr`;
const DEPARTMENTS: Record<string, [name: string, websiteUrl: string][]> = {
  'Mühendislik Fakültesi': [
    ['Bilgisayar Mühendisliği', site('bilgisayarmf')],
    ['Biyomühendislik', site('bmmf')],
    ['Çevre Mühendisliği', site('cevremf')],
    ['Elektrik-Elektronik Mühendisliği', site('eemmf')],
    ['İnşaat Mühendisliği', site('insaatmf')],
    ['Jeoloji Mühendisliği', site('jeolojimf')],
    ['Kimya Mühendisliği', site('kimyamf')],
    ['Makine Mühendisliği', site('makinamf')],
    ['Mekatronik Mühendisliği', site('mekatronikmf')],
    ['Metalurji ve Malzeme Mühendisliği', site('mmmf')],
    ['Yapay Zeka ve Veri Mühendisliği', site('yzvm')],
    ['Yazılım Mühendisliği', site('yazmf')],
  ],
  'Teknoloji Fakültesi': [
    ['Adli Bilişim Mühendisliği', site('abmtf')],
    ['Elektrik-Elektronik Mühendisliği (Teknoloji F.)', site('eemtf')],
    ['Enerji Sistemleri Mühendisliği', site('entf')],
    ['İnşaat Mühendisliği (Teknoloji F.)', site('insaattf')],
    ['Makine Mühendisliği (Teknoloji F.)', site('makinatf')],
    ['Mekatronik Mühendisliği (Teknoloji F.)', site('mekatroniktf')],
    ['Metalurji ve Malzeme Mühendisliği (Teknoloji F.)', site('mmtf')],
    ['Otomotiv Mühendisliği', site('otomotivmf')],
    ['Yazılım Mühendisliği (Teknoloji F.)', site('yazilimtf')],
    ['Yazılım Mühendisliği (UOLP)', site('yazilimmuholp')],
  ],
  'Fen Fakültesi': [
    ['Biyoloji', site('biyoloji')],
    ['Fizik', site('fizik')],
    ['İstatistik', site('istatistik')],
    ['Kimya', site('kimya')],
    ['Matematik', site('matematik')],
    ['Moleküler Biyoloji ve Genetik', site('biyoloji')],
  ],
  'İktisadi ve İdari Bilimler Fakültesi': [
    ['Çalışma Ekonomisi ve Endüstri İlişkileri', site('ceeib')],
    ['İktisat', site('iktisat')],
    ['İşletme', site('isletme')],
    ['Maliye', site('maliye')],
    ['Sağlık Yönetimi', site('sagyon')],
    ['Siyaset Bilimi ve Kamu Yönetimi', site('sbkyb')],
    ['Sosyal Hizmet', site('shb')],
    ['Yönetim Bilişim Sistemleri', site('yonbil')],
  ],
  'İnsan ve Toplum Bilimleri Fakültesi': [
    ['Arkeoloji', site('arkeoloji.isb')],
    ['Batı Dilleri ve Edebiyatları', site('bdeb')],
    ['Coğrafya', site('cb')],
    ['Çağdaş Türk Lehçeleri ve Edebiyatları', site('ctleb')],
    ['Mütercim ve Tercümanlık', site('imt')],
    ['Sanat Tarihi', site('sanattarihi')],
    ['Sosyoloji', site('sosyoloji')],
    ['Tarih', site('tarih')],
    ['Türk Dili ve Edebiyatı', site('turkdiliedb')],
  ],
  'Eğitim Fakültesi': [
    ['Bilgisayar ve Öğretim Teknolojileri Eğitimi', site('bote')],
    ['Fen Bilgisi Öğretmenliği', site('fbeabd')],
    ['Güzel Sanatlar Eğitimi (Resim-İş Öğretmenliği)', site('gseb')],
    ['İlköğretim Matematik Öğretmenliği', site('imo')],
    ['İngilizce Öğretmenliği', site('ydebegitimf')],
    ['Okul Öncesi Öğretmenliği', site('ooe')],
    ['Rehberlik ve Psikolojik Danışmanlık', site('pdrabd')],
    ['Sınıf Öğretmenliği', site('soabd')],
    ['Sosyal Bilgiler Öğretmenliği', site('sbeabd')],
    ['Türkçe Öğretmenliği', site('teabdegitimf')],
  ],
  'Sağlık Bilimleri Fakültesi': [
    ['Beslenme ve Diyetetik', site('bd')],
    ['Ebelik', site('ebe')],
    ['Fizyoterapi ve Rehabilitasyon', site('ftr')],
    ['Hemşirelik', site('hemsirelik')],
  ],
  'İletişim Fakültesi': [
    ['Gazetecilik', site('gazetecilik')],
    ['Görsel İletişim Tasarımı', site('gorseliletisim')],
    ['Halkla İlişkiler ve Tanıtım', site('hitb')],
    ['Radyo, Televizyon ve Sinema', site('radyotv')],
  ],
  'Mimarlık Fakültesi': [
    ['Endüstri Ürünleri Tasarımı', site('endustrimimarlik')],
    ['İç Mimarlık', site('icmimarlik')],
    ['Mimarlık', site('mimarlik')],
    ['Şehir ve Bölge Planlama', site('planlamamimarlik')],
  ],
  'Spor Bilimleri Fakültesi': [
    ['Antrenörlük Eğitimi', site('aeb')],
    ['Beden Eğitimi ve Spor Öğretmenliği', site('beso')],
    ['Rekreasyon', site('rek')],
    ['Spor Yöneticiliği', site('sy')],
  ],
  'Tıp Fakültesi': [['Tıp', site('tip')]],
  'Diş Hekimliği Fakültesi': [['Diş Hekimliği', site('disf')]],
  'Eczacılık Fakültesi': [['Eczacılık', site('eczacilikf')]],
  'Veteriner Fakültesi': [['Veteriner Hekimliği', site('veterinerf')]],
  'İlahiyat Fakültesi': [['İlahiyat', site('ilahiyatf')]],
  'Su Ürünleri Fakültesi': [['Su Ürünleri Mühendisliği', site('suuf')]],
  'Sivil Havacılık Yüksekokulu': [
    ['Hava Trafik Kontrolü', site('htkb')],
    ['Havacılık Elektrik ve Elektroniği', site('heeb')],
    ['Uçak Bakım ve Onarım', site('ubob')],
  ],
  'Devlet Konservatuvarı': [['Devlet Konservatuvarı', site('kyo')]],
};

/** Yerel geliştirme hesapları — hepsinin şifresi: kampus2026 (yalnızca yerelde) */
const DEV_PASSWORD = 'kampus2026';
const DEV_USERS: {
  email: string;
  fullName: string;
  roles: Role[];
  department?: string;
  classYear?: string;
  interests?: string[];
}[] = [
  { email: 'admin@firat.edu.tr', fullName: 'Kampüs Yönetici', roles: [Role.ADMIN] },
  {
    // Proje yöneticisi (Üye 1): panel + öğrenci + personel ekranlarını tek hesapla denemek için
    email: 'omerfarukyelman@firat.edu.tr',
    fullName: 'Ömer Faruk Yelman',
    roles: [Role.ADMIN, Role.STUDENT, Role.STAFF],
    department: 'Bilgisayar Mühendisliği',
  },
  {
    email: 'moderator@firat.edu.tr',
    fullName: 'Deniz Moderatör',
    roles: [Role.MODERATOR, Role.STUDENT],
  },
  {
    email: 'kulup@firat.edu.tr',
    fullName: 'Kerem Topluluk',
    // Topluluk yöneticiliği görevdir: communities örnek verisi bu kişiyi topluluklara atar
    roles: [Role.STUDENT],
    department: 'Yazılım Mühendisliği',
    classYear: 'YEAR_4',
  },
  // İşletme sahipliği görevdir: campaigns örnek verisi bu hesabı işletmeye atar
  { email: 'isletme@firat.edu.tr', fullName: 'Kahve Durağı', roles: [Role.STUDENT] },
  {
    // Personel (akademik/idari): bölüm duyurusu yazar, yemekhanede personel fiyatını görür.
    // Kayıtta isimli adres personel olur; örnek duyurusu announcements seed'inde
    email: 'personel@firat.edu.tr',
    fullName: 'Burak Aydın',
    roles: [Role.STAFF],
    department: 'Bilgisayar Mühendisliği',
  },
  {
    email: 'ayse.yilmaz@firat.edu.tr',
    fullName: 'Ayşe Yılmaz',
    roles: [Role.STUDENT],
    department: 'Bilgisayar Mühendisliği',
    classYear: 'YEAR_3',
    interests: ['SOFTWARE', 'PHOTOGRAPHY', 'HIKING'],
  },
  {
    email: 'mert.kaya@firat.edu.tr',
    fullName: 'Mert Kaya',
    roles: [Role.STUDENT],
    department: 'Makine Mühendisliği',
    classYear: 'YEAR_2',
    interests: ['FOOTBALL', 'GAMING'],
  },
  {
    email: 'zeynep.demir@firat.edu.tr',
    fullName: 'Zeynep Demir',
    roles: [Role.STUDENT],
    department: 'Sosyoloji',
    classYear: 'YEAR_1',
    interests: ['BOOK_CLUB', 'VOLUNTEERING', 'MUSIC'],
  },
];

/** Gerçek bölüm listesi — üretimde de yüklenir. Ad → id eşlemesini döndürür. */
export async function seedDepartments(prisma: PrismaClient): Promise<Map<string, string>> {
  const departmentIds = new Map<string, string>();
  for (const [faculty, departments] of Object.entries(DEPARTMENTS)) {
    for (const [sortOrder, [name, websiteUrl]] of departments.entries()) {
      const department = await prisma.department.upsert({
        where: { name },
        create: { name, faculty, sortOrder, websiteUrl },
        update: { faculty, sortOrder, websiteUrl, isActive: true },
      });
      departmentIds.set(name, department.id);
    }
  }
  // Eski örnek listede olup gerçek listede olmayan bölümler (ör. Psikoloji) seçim listesinden kalkar
  await prisma.department.updateMany({
    where: { name: { notIn: [...departmentIds.keys()] } },
    data: { isActive: false },
  });
  return departmentIds;
}

/** Yerel geliştirme hesapları (örnek veri) — üretimde yüklenmez */
export async function seedUsers(prisma: PrismaClient): Promise<void> {
  const departmentIds = await seedDepartments(prisma);
  const passwordHash = await hashPassword(DEV_PASSWORD);
  for (const dev of DEV_USERS) {
    const profile = {
      departmentId: dev.department ? (departmentIds.get(dev.department) ?? null) : null,
      classYear: dev.classYear ?? null,
      interests: dev.interests ?? [],
    };
    const user = await prisma.user.upsert({
      where: { email: dev.email },
      create: {
        email: dev.email,
        fullName: dev.fullName,
        passwordHash,
        isEmailVerified: true,
        kvkkAcceptedAt: new Date(),
        profile: { create: profile },
      },
      // Yerelde bozulan hesabı da sıfırlar (kilit, askı, silinme)
      update: {
        fullName: dev.fullName,
        passwordHash,
        isEmailVerified: true,
        failedLoginCount: 0,
        lockedUntil: null,
        suspendedAt: null,
        suspendReason: null,
        deletedAt: null,
      },
    });
    await prisma.profile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...profile },
      update: profile,
    });
    await prisma.userRole.deleteMany({ where: { userId: user.id } });
    await prisma.userRole.createMany({
      data: dev.roles.map((role) => ({ userId: user.id, role })),
    });
  }
}
