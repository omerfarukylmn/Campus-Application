import { ApiProperty } from '@nestjs/swagger';
import type { Notification } from '../../../generated/prisma/client.js';
import { NotificationType } from '../../../generated/prisma/enums.js';

export const NOTIFICATION_TYPES = Object.values(NotificationType);
/** Kullanıcının Ayarlar'dan kapatabildiği türler (sistem bildirimleri her zaman gelir) */
export const CONFIGURABLE_NOTIFICATION_TYPES = NOTIFICATION_TYPES.filter(
  (type) => type !== NotificationType.SYSTEM,
);

export class NotificationDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: NOTIFICATION_TYPES, enumName: 'NotificationType' })
  type: NotificationType;

  @ApiProperty({ example: 'Güz dönemi final sınav programı açıklandı' })
  title: string;

  @ApiProperty({ example: 'Öğrenci İşleri · Final sınavları 5–16 Ocak tarihleri arasında.' })
  body: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Dokununca açılacak uygulama içi yol',
    example: '/announcements/6f1c2c1e-2f6a-4b6e-9d0a-3f7a1f2b8c11',
  })
  route: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  readAt: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;
}

export function toNotificationDto(notification: Notification): NotificationDto {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    route: notification.route,
    readAt: notification.readAt?.toISOString() ?? null,
    createdAt: notification.createdAt.toISOString(),
  };
}

export class UnreadCountDto {
  @ApiProperty({ example: 3 })
  count: number;
}
