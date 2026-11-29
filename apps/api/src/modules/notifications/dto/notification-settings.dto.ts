import { ApiProperty } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsIn } from 'class-validator';
import { NotificationType } from '../../../generated/prisma/enums.js';
import { CONFIGURABLE_NOTIFICATION_TYPES } from './notification.dto.js';

/** Bildirim tercihleri: listede olan türler kullanıcıya hiç gönderilmez (ne kutuya ne telefona). */
export class NotificationSettingsDto {
  @ApiProperty({
    enum: CONFIGURABLE_NOTIFICATION_TYPES,
    enumName: 'ConfigurableNotificationType',
    isArray: true,
    example: [NotificationType.CAMPAIGN],
  })
  @IsArray()
  @ArrayUnique()
  @IsIn(CONFIGURABLE_NOTIFICATION_TYPES, {
    each: true,
    message: 'Bu bildirim türü kapatılamaz',
  })
  disabledTypes: NotificationType[];
}
