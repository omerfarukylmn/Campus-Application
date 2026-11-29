import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
/** Expo tek istekte en fazla 100 mesaj kabul eder */
const BATCH_SIZE = 100;

export interface PushMessage {
  title: string;
  body: string;
  /** Telefonda bildirime dokununca açılacak uygulama içi yol */
  route?: string | null;
}

interface ExpoTicket {
  status: 'ok' | 'error';
  message?: string;
  details?: { error?: string };
}

/**
 * Telefonlara push bildirimi (Expo push servisi, arkada APNs ve FCM). Sahibi: Üye 3
 * Testlerde (NODE_ENV=test) hiçbir şey göndermez. Uygulamadan silinmiş telefonların adresi
 * (DeviceNotRegistered) kendiliğinden temizlenir.
 */
@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  private readonly enabled: boolean;
  private readonly accessToken?: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.enabled = config.get<string>('NODE_ENV') !== 'test';
    this.accessToken = config.get<string>('EXPO_ACCESS_TOKEN');
  }

  /** Koşula uyan telefonlara gönderir. Hata fırlatmaz; sorunları kayda yazar. */
  async send(where: Prisma.DeviceTokenWhereInput, message: PushMessage): Promise<void> {
    if (!this.enabled) return;
    const devices = await this.prisma.deviceToken.findMany({ where, select: { token: true } });
    for (let i = 0; i < devices.length; i += BATCH_SIZE) {
      const tokens = devices.slice(i, i + BATCH_SIZE).map((device) => device.token);
      try {
        await this.sendBatch(tokens, message);
      } catch (error) {
        this.logger.warn(`Push gönderilemedi (${tokens.length} telefon): ${String(error)}`);
      }
    }
  }

  private async sendBatch(tokens: string[], message: PushMessage): Promise<void> {
    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(this.accessToken ? { Authorization: `Bearer ${this.accessToken}` } : {}),
      },
      body: JSON.stringify(
        tokens.map((to) => ({
          to,
          title: message.title,
          body: message.body,
          sound: 'default',
          channelId: 'default',
          data: message.route ? { route: message.route } : {},
        })),
      ),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Expo push servisi ${response.status} döndü`);

    const result = (await response.json()) as { data?: ExpoTicket[] };
    const tickets = result.data ?? [];
    const gone = tokens.filter(
      (_, i) =>
        tickets[i]?.status === 'error' && tickets[i]?.details?.error === 'DeviceNotRegistered',
    );
    if (gone.length > 0) {
      await this.prisma.deviceToken.deleteMany({ where: { token: { in: gone } } });
    }
    const failed = tickets.filter((ticket) => ticket.status === 'error').length - gone.length;
    if (failed > 0) this.logger.warn(`${failed} push mesajı reddedildi`);
  }
}
