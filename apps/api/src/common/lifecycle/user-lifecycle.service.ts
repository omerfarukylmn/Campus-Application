import { Injectable, Logger } from '@nestjs/common';

type UserDeletedHandler = (userId: string) => Promise<void>;

/**
 * Hesap silindiğinde modüllerin kendi verisini temizlemesi için kanca. Sahibi: Üye 2
 * Bir modül kullanıcıya ait içerik tutuyorsa (ilan, yorum, katılım ...) servisinde şunu yapar:
 *   onModuleInit() { this.lifecycle.onUserDeleted((userId) => this.removeAllOf(userId)); }
 * profile modülü hesap silinince userDeleted() çağırır.
 */
@Injectable()
export class UserLifecycleService {
  private readonly logger = new Logger(UserLifecycleService.name);
  private readonly handlers: UserDeletedHandler[] = [];

  onUserDeleted(handler: UserDeletedHandler): void {
    this.handlers.push(handler);
  }

  async userDeleted(userId: string): Promise<void> {
    for (const handler of this.handlers) {
      try {
        await handler(userId);
      } catch (error) {
        // Bir modülün hatası diğerlerinin temizliğini durdurmasın
        this.logger.error(`Hesap silme temizliği başarısız (${userId})`, error);
      }
    }
  }
}
