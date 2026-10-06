import { Injectable, Logger } from '@nestjs/common';
import { foldSearchText, SEARCH_RULES, SEARCH_TYPES } from '@kampus/shared';
import type { SearchQueryDto } from './dto/search-query.dto.js';
import type { SearchGroupDto, SearchResultDto } from './dto/search-result.dto.js';
import { SearchRegistry } from './search-registry.service.js';

/**
 * Tek arama kutusu: kayıtlı bütün modüllerde aynı anda arar. Sahibi: Üye 1
 * Bir modülün hatası diğer sonuçları engellemez; o grup boş gelir.
 */
@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);

  constructor(private readonly registry: SearchRegistry) {}

  async search(dto: SearchQueryDto): Promise<SearchResultDto> {
    const query = foldSearchText(dto.q);
    const limit = dto.type ? SEARCH_RULES.TYPE_LIMIT : SEARCH_RULES.GROUP_LIMIT;
    const providers = this.registry
      .providers()
      .filter((provider) => !dto.type || provider.type === dto.type);

    const results = await Promise.all(
      providers.map(async (provider): Promise<SearchGroupDto | null> => {
        try {
          return { type: provider.type, ...(await provider.search(query, limit)) };
        } catch (error) {
          this.logger.error(`${provider.type} araması başarısız`, error);
          return null;
        }
      }),
    );

    const groups = results
      .filter((group): group is SearchGroupDto => group !== null && group.total > 0)
      .sort((a, b) => SEARCH_TYPES.indexOf(a.type) - SEARCH_TYPES.indexOf(b.type));
    return { query: dto.q, groups };
  }
}
