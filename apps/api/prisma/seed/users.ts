import { Role } from '@kampus/shared';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { hashPassword } from '../../src/modules/auth/password.js';

/**
 * users örnek verisi — Sahibi: Üye 2. Tekrar çalıştırılabilir (var olan kayıtlar güncellenir).
 * Bölüm listesi başlangıç içindir; doğru ve güncel liste admin panelinden (Kullanıcılar → Bölümler) düzenlenir.
 */
const DEPARTMENTS: Record<string, string[]> = {
  'Mühendislik Fakültesi': [
    'Bilgisayar Mühendisliği',
    'Elektrik-Elektronik Mühendisliği',
    'Makine Mühendisliği',
    'İnşaat Mühendisliği',
    'Kimya Mühendisliği',
    'Metalurji ve Malzeme Mühendisliği',
    'Jeoloji Mühendisliği',
    'Çevre Mühendisliği',
    'Biyomühendislik',
  ],
  'Teknoloji Fakültesi': [
    'Yazılım Mühendisliği',
    'Adli Bilişim Mühendisliği',
    'Mekatronik Mühendisliği',
    'Otomotiv Mühendisliği',
    'Enerji Sistemleri Mühendisliği',
  ],
  'Fen Fakültesi': [
    'Matematik',
    'Fizik',
    'Kimya',
    'Biyoloji',
    'İstatistik',
    'Moleküler Biyoloji ve Genetik',
  ],
  'İnsani ve Sosyal Bilimler Fakültesi': [
    'Türk Dili ve Edebiyatı',
    'Tarih',
    'Coğrafya',
    'Psikoloji',
    'Sosyoloji',
    'Felsefe',
    'Arkeoloji',
    'İngiliz Dili ve Edebiyatı',
    'Alman Dili ve Edebiyatı',
  ],
  'İktisadi ve İdari Bilimler Fakültesi': [
    'İktisat',
    'İşletme',
    'Kamu Yönetimi',
    'Uluslararası İlişkiler',
    'Çalışma Ekonomisi ve Endüstri İlişkileri',
    'Ekonometri',
  ],
  'Eğitim Fakültesi': [
    'Sınıf Öğretmenliği',
    'İlköğretim Matematik Öğretmenliği',
    'Fen Bilgisi Öğretmenliği',
    'Okul Öncesi Öğretmenliği',
    'Rehberlik ve Psikolojik Danışmanlık',
    'İngilizce Öğretmenliği',
    'Türkçe Öğretmenliği',
    'Sosyal Bilgiler Öğretmenliği',
  ],
  'Sağlık Bilimleri Fakültesi': [
    'Hemşirelik',
    'Beslenme ve Diyetetik',
    'Fizyoterapi ve Rehabilitasyon',
  ],
  'İletişim Fakültesi': [
    'Gazetecilik',
    'Halkla İlişkiler ve Tanıtım',
    'Radyo, Televizyon ve Sinema',
  ],
  'Mimarlık Fakültesi': ['Mimarlık', 'Şehir ve Bölge Planlama'],
  'Spor Bilimleri Fakültesi': [
    'Antrenörlük Eğitimi',
    'Beden Eğitimi ve Spor Öğretmenliği',
    'Spor Yöneticiliği',
    'Rekreasyon',
  ],
  'Tıp Fakültesi': ['Tıp'],
  'Diş Hekimliği Fakültesi': ['Diş Hekimliği'],
  'Eczacılık Fakültesi': ['Eczacılık'],
  'Veteriner Fakültesi': ['Veteriner Hekimliği'],
  'İlahiyat Fakültesi': ['İlahiyat'],
  'Su Ürünleri Fakültesi': ['Su Ürünleri Mühendisliği'],
  'Sivil Havacılık Yüksekokulu': ['Havacılık Elektrik ve Elektroniği'],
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
    email: 'moderator@firat.edu.tr',
    fullName: 'Deniz Moderatör',
    roles: [Role.MODERATOR, Role.STUDENT],
  },
  {
    email: 'kulup@firat.edu.tr',
    fullName: 'Kerem Topluluk',
    roles: [Role.COMMUNITY_MANAGER, Role.STUDENT],
    department: 'Yazılım Mühendisliği',
    classYear: 'YEAR_4',
  },
  { email: 'isletme@firat.edu.tr', fullName: 'Kahve Durağı', roles: [Role.BUSINESS] },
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
    department: 'Psikoloji',
    classYear: 'YEAR_1',
    interests: ['BOOK_CLUB', 'VOLUNTEERING', 'MUSIC'],
  },
];

export async function seedUsers(prisma: PrismaClient): Promise<void> {
  const departmentIds = new Map<string, string>();
  for (const [faculty, names] of Object.entries(DEPARTMENTS)) {
    for (const [sortOrder, name] of names.entries()) {
      const department = await prisma.department.upsert({
        where: { name },
        create: { name, faculty, sortOrder },
        update: { faculty, sortOrder },
      });
      departmentIds.set(name, department.id);
    }
  }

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
