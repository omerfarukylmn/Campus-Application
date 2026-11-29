import { Injectable } from '@nestjs/common';
import type { ReportTargetType } from '@kampus/shared';

/** Şikayet edilen içeriğin moderatöre görünen hali */
export interface ReportTargetPreview {
  /** Bağlam: yorumun yazıldığı etkinliğin/yurdun adı, ilanın başlığı */
  title: string;
  /** İçeriğin kendisi (yorum metni, ilan açıklaması) */
  body: string;
  rating: number | null;
  authorId: string | null;
  authorName: string | null;
  /** Uygulama içindeki yeri; içerik silindiyse null olabilir */
  route: string | null;
  state: 'VISIBLE' | 'HIDDEN' | 'DELETED';
  /** Şikayet eşiğini geçip kendiliğinden gizlendi (moderatör kararı bekliyor) */
  autoHidden: boolean;
  hiddenReason: string | null;
  createdAt: Date;
}

/**
 * Şikayet edilebilen bir içerik türü. Modül bunu bir servis olarak yazar ve kaydeder:
 *   onModuleInit() { this.reportTargets.register(this); }
 * Örnek: comments-moderation.service.ts (COMMENT). İlanlar listings modülüyle eklenecek (LISTING).
 */
export interface ReportTargetProvider {
  readonly type: ReportTargetType;
  /** Silinmiş içerik de döner (state: DELETED); hiç yoksa haritada bulunmaz */
  preview(ids: string[]): Promise<Map<string, ReportTargetPreview>>;
  /** İçeriği yayından kaldırır. actorId boşsa şikayet eşiğiyle otomatik gizlenmiştir. */
  hide(id: string, reason: string, actorId: string | null): Promise<void>;
  restore(id: string, actorId: string): Promise<void>;
}

/** Şikayet edilebilen içerik türlerinin listesi. Sahibi: Üye 6 */
@Injectable()
export class ReportTargetRegistry {
  private readonly byType = new Map<ReportTargetType, ReportTargetProvider>();

  register(provider: ReportTargetProvider): void {
    if (this.byType.has(provider.type)) {
      throw new Error(`${provider.type} için şikayet sağlayıcısı zaten kayıtlı`);
    }
    this.byType.set(provider.type, provider);
  }

  get(type: ReportTargetType): ReportTargetProvider | undefined {
    return this.byType.get(type);
  }
}
