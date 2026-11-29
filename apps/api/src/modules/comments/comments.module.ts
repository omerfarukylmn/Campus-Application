import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ReportsModule } from '../reports/reports.module.js';
import { CommentRepliesModerationService } from './comment-replies-moderation.service.js';
import { CommentRepliesService } from './comment-replies.service.js';
import { CommentTargetRegistry } from './comment-targets.registry.js';
import { CommentsAdminController } from './comments-admin.controller.js';
import { CommentsModerationService } from './comments-moderation.service.js';
import { CommentsController } from './comments.controller.js';
import { CommentsService } from './comments.service.js';

/**
 * comments modülü — Sahibi: Üye 6
 * Ortak yorum ve puan sistemi (targetType + targetId). Yorum yapılabilen her kayıt türü kendi
 * modülünde bir CommentTargetProvider yazar, bu modülü içe aktarıp CommentTargetRegistry'ye
 * kaydeder (örnek: events/events-comment-target.ts). Ortalama puan: CommentsService.summaries().
 * Yorumlara tek seviye cevap yazılır (CommentRepliesService); cevaplar da şikayet edilebilir.
 */
@Module({
  imports: [NotificationsModule, ReportsModule],
  controllers: [CommentsController, CommentsAdminController],
  providers: [
    CommentTargetRegistry,
    CommentsService,
    CommentsModerationService,
    CommentRepliesService,
    CommentRepliesModerationService,
  ],
  exports: [CommentTargetRegistry, CommentsService],
})
export class CommentsModule {}
