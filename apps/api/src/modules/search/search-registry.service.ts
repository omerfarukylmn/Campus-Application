import { Injectable } from '@nestjs/common';
import type { SearchType } from '@kampus/shared';

/** Arama sonucundaki tek kayıt */
export interface SearchHit {
  id: string;
  title: string;
  /** İkinci satır: tarih, yer, fiyat ... */
  subtitle: string;
  /** Uygulama içi yol (/events/<id>); dış bağlantıysa null */
  route: string | null;
  /** Dış bağlantı (önemli linkler); uygulama içiyse null */
  url: string | null;
  imageUrl: string | null;
}

/**
 * Bir modülün aramaya katkısı. Modül bunu bir servis olarak yazar ve onModuleInit'te kaydeder:
 *   onModuleInit() { this.registry.register(this); }
 * `query` zaten foldSearchText'ten geçmiştir; modül kendi searchText alanında `contains` ile arar.
 */
export interface SearchProvider {
  readonly type: SearchType;
  search(query: string, limit: number): Promise<{ total: number; items: SearchHit[] }>;
}

/** Aramaya katılan modüllerin listesi. Sahibi: Üye 1 */
@Injectable()
export class SearchRegistry {
  private readonly byType = new Map<SearchType, SearchProvider>();

  register(provider: SearchProvider): void {
    if (this.byType.has(provider.type)) {
      throw new Error(`${provider.type} için arama zaten kayıtlı`);
    }
    this.byType.set(provider.type, provider);
  }

  providers(): SearchProvider[] {
    return [...this.byType.values()];
  }
}
