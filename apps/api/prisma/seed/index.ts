/**
 * Veri yükleyici: pnpm --filter api db:seed
 * Bütün modüllerin seed fonksiyonları burada ÖNCEDEN KAYITLIDIR; bu dosyayı değiştirmeyin,
 * kendi prisma/seed/<modul>.ts dosyanızı doldurun.
 * - Gerçek veriler (bölümler, linkler, harita, turlar, yurtlar, uygulama duyuruları, akademik takvim)
 *   her ortamda yüklenir.
 * - Örnek hesaplar ve içerikler (topluluk, etkinlik, menü, kampanya, ilan, yorum) yalnızca
 *   geliştirmede yüklenir; NODE_ENV=production iken atlanır (ilk yönetici: pnpm --filter api create-admin).
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { seedLinks } from './links.js';
import { seedAnnouncements, seedDepartmentAnnouncements } from './announcements.js';
import { seedDepartments, seedUsers } from './users.js';
import { seedCommunities } from './communities.js';
import { seedEvents } from './events.js';
import { seedPlaces } from './places.js';
import { seedTours } from './tours.js';
import { seedMenu } from './menu.js';
import { seedCampaigns } from './campaigns.js';
import { seedDorms } from './dorms.js';
import { seedListings } from './listings.js';
import { seedComments } from './comments.js';
import { seedReports } from './reports.js';
import { seedAcademicCalendar } from './academic-calendar.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL tanımlı değil (apps/api/.env)');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const production = process.env.NODE_ENV === 'production';

type Seed = (client: PrismaClient) => Promise<unknown>;
const named = (name: string, run: Seed) => ({ name, run });

/** Gerçek veriler — sunucuda da yüklenir. Tekrar çalıştırmak güvenlidir. */
const referenceSeeds = [
  named('seedLinks', seedLinks),
  named('seedAnnouncements', seedAnnouncements),
  named('seedDepartments', seedDepartments),
  named('seedPlaces', seedPlaces),
  named('seedTours', seedTours),
  named('seedDorms', seedDorms),
  named('seedAcademicCalendar', seedAcademicCalendar),
];

/** Örnek hesaplar ve içerikler — yalnızca geliştirme. Sıra: önce kullanıcılar, yorumlar en sonda. */
const demoSeeds = [
  named('seedUsers', seedUsers),
  named('seedDepartmentAnnouncements', seedDepartmentAnnouncements),
  named('seedCommunities', seedCommunities),
  named('seedEvents', seedEvents),
  named('seedMenu', seedMenu),
  named('seedCampaigns', seedCampaigns),
  named('seedListings', seedListings),
  named('seedComments', seedComments),
  named('seedReports', seedReports),
];

try {
  for (const seed of production ? referenceSeeds : [...referenceSeeds, ...demoSeeds]) {
    await seed.run(prisma);
    console.log(`✓ ${seed.name}`);
  }
  if (production) console.log('Üretim: örnek hesaplar ve içerikler yüklenmedi.');
} finally {
  await prisma.$disconnect();
}
