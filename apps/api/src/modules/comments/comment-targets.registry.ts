import { Injectable } from '@nestjs/common';
import type { CommentTargetType } from '@kampus/shared';

/** Yorum yapılan kayıt (etkinlik, yemek, yurt ...) hakkında yorum modülünün bilmesi gerekenler */
export interface CommentTarget {
  /** "Yorumlarım" ve panelde görünen ad: etkinlik başlığı, yurt adı ... */
  title: string;
  /** Uygulama içi yol: '/events/<id>' */
  route: string;
  /** Yeni yorumdan haberdar edilecekler (etkinliği düzenleyenler, işletme sahibi); boş olabilir */
  ownerIds: string[];
}

/**
 * Yorum yapılabilen bir kayıt türü. Modül bunu bir servis olarak yazar, CommentsModule'ü içe aktarır
 * ve kaydeder:  onModuleInit() { this.commentTargets.register(this); }
 * Örnek: events/events-comment-target.ts. Kayıtlı olmayan türe yorum yazılamaz.
 */
export interface CommentTargetProvider {
  readonly type: CommentTargetType;
  /** Yorum yapılabilen (yayındaki) kayıtlar; olmayanlar haritada bulunmaz */
  resolve(ids: string[]): Promise<Map<string, CommentTarget>>;
}

export const targetKey = (type: string, id: string) => `${type}:${id}`;

/** Yorum yapılabilen kayıt türlerinin listesi. Sahibi: Üye 6 */
@Injectable()
export class CommentTargetRegistry {
  private readonly byType = new Map<CommentTargetType, CommentTargetProvider>();

  register(provider: CommentTargetProvider): void {
    if (this.byType.has(provider.type)) {
      throw new Error(`${provider.type} için yorum hedefi zaten kayıtlı`);
    }
    this.byType.set(provider.type, provider);
  }

  get(type: CommentTargetType): CommentTargetProvider | undefined {
    return this.byType.get(type);
  }

  /** Farklı türdeki hedefleri tek seferde çözer; anahtar targetKey(type, id) */
  async resolveMany(
    targets: { type: CommentTargetType; id: string }[],
  ): Promise<Map<string, CommentTarget>> {
    const byType = new Map<CommentTargetType, Set<string>>();
    for (const { type, id } of targets) {
      byType.set(type, (byType.get(type) ?? new Set()).add(id));
    }
    const result = new Map<string, CommentTarget>();
    await Promise.all(
      [...byType].map(async ([type, ids]) => {
        const resolved = await this.byType.get(type)?.resolve([...ids]);
        for (const [id, target] of resolved ?? []) result.set(targetKey(type, id), target);
      }),
    );
    return result;
  }
}
