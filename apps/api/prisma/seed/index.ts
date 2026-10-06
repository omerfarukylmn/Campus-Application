/**
 * Örnek veri yükleyici: pnpm --filter api db:seed
 * Bütün modüllerin seed fonksiyonları burada ÖNCEDEN KAYITLIDIR; bu dosyayı değiştirmeyin,
 * kendi prisma/seed/<modul>.ts dosyanızı doldurun. Sıra: önce kullanıcılar, sonra diğerleri.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { seedLinks } from './links.js';
import { seedAnnouncements } from './announcements.js';
import { seedUsers } from './users.js';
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

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL tanımlı değil (apps/api/.env)');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const seeds = [
  seedLinks,
  seedAnnouncements,
  seedUsers,
  seedCommunities,
  seedEvents,
  seedPlaces,
  seedTours,
  seedMenu,
  seedCampaigns,
  seedDorms,
  seedListings,
  // Yorumlar diğer modüllerin kayıtlarına bağlandığı için en sonda
  seedComments,
  seedReports,
];

try {
  for (const seed of seeds) {
    await seed(prisma);
    console.log(`✓ ${seed.name}`);
  }
} finally {
  await prisma.$disconnect();
}
