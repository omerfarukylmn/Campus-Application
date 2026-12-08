import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CommonModule } from './common/common.module.js';
import { validateEnv } from './config/env.js';
import { HealthModule } from './modules/health/health.module.js';
import { LinksModule } from './modules/links/links.module.js';
import { AnnouncementsModule } from './modules/announcements/announcements.module.js';
import { SearchModule } from './modules/search/search.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { RolesModule } from './modules/roles/roles.module.js';
import { ProfileModule } from './modules/profile/profile.module.js';
import { CommunitiesModule } from './modules/communities/communities.module.js';
import { EventsModule } from './modules/events/events.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { PlacesModule } from './modules/places/places.module.js';
import { ToursModule } from './modules/tours/tours.module.js';
import { MenuModule } from './modules/menu/menu.module.js';
import { CampaignsModule } from './modules/campaigns/campaigns.module.js';
import { DormsModule } from './modules/dorms/dorms.module.js';
import { CommentsModule } from './modules/comments/comments.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { ListingsModule } from './modules/listings/listings.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { AcademicCalendarModule } from './modules/academic-calendar/academic-calendar.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

/**
 * Kök modül — Sahibi: Üye 2
 * Bütün modüller BURADA ÖNCEDEN KAYITLIDIR; yeni modül eklemek için bu dosyayı değiştirmeyin,
 * kendi modül klasörünüzdeki <modul>.module.ts dosyasını doldurun.
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    CommonModule,
    HealthModule,
    LinksModule,
    AnnouncementsModule,
    SearchModule,
    AuthModule,
    UsersModule,
    RolesModule,
    ProfileModule,
    CommunitiesModule,
    EventsModule,
    NotificationsModule,
    PlacesModule,
    ToursModule,
    MenuModule,
    CampaignsModule,
    DormsModule,
    CommentsModule,
    ReportsModule,
    ListingsModule,
    MediaModule,
    AcademicCalendarModule,
  ],
})
export class AppModule {}
