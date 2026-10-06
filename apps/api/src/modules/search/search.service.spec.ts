import type { SearchProvider } from './search-registry.service.js';
import { SearchRegistry } from './search-registry.service.js';
import { SearchService } from './search.service.js';

const hit = (id: string) => ({
  id,
  title: id,
  subtitle: '',
  route: `/x/${id}`,
  url: null,
  imageUrl: null,
});

function provider(
  type: SearchProvider['type'],
  search: SearchProvider['search'],
): SearchProvider & { search: ReturnType<typeof vi.fn> } {
  return { type, search: vi.fn(search) };
}

function setup(...providers: SearchProvider[]) {
  const registry = new SearchRegistry();
  providers.forEach((p) => registry.register(p));
  return new SearchService(registry);
}

describe('SearchService', () => {
  it('sorguyu sadeleştirip her modüle sorar, boş grupları atar ve sabit sırayla dizer', async () => {
    const links = provider('LINK', async () => ({ total: 1, items: [hit('obs')] }));
    const announcements = provider('ANNOUNCEMENT', async () => ({ total: 7, items: [hit('a1')] }));
    const empty = provider('DORM', async () => ({ total: 0, items: [] }));
    const service = setup(links, announcements, empty);

    const result = await service.search({ q: 'Sınav' });

    expect(announcements.search).toHaveBeenCalledWith('sinav', 5);
    expect(result.groups.map((g) => g.type)).toEqual(['ANNOUNCEMENT', 'LINK']);
    expect(result.groups[0]).toMatchObject({ total: 7 });
  });

  it('tür seçilince yalnızca o modülde ve daha çok sonuçla arar', async () => {
    const links = provider('LINK', async () => ({ total: 1, items: [hit('obs')] }));
    const announcements = provider('ANNOUNCEMENT', async () => ({ total: 0, items: [] }));
    const service = setup(links, announcements);

    await service.search({ q: 'obs', type: 'LINK' });

    expect(links.search).toHaveBeenCalledWith('obs', 30);
    expect(announcements.search).not.toHaveBeenCalled();
  });

  it('bir modülün hatası diğer sonuçları engellemez', async () => {
    const broken = provider('EVENT', async () => {
      throw new Error('db');
    });
    const links = provider('LINK', async () => ({ total: 1, items: [hit('obs')] }));
    const service = setup(broken, links);

    const result = await service.search({ q: 'obs' });

    expect(result.groups.map((g) => g.type)).toEqual(['LINK']);
  });

  it('aynı tür iki kez kaydedilemez', () => {
    const registry = new SearchRegistry();
    registry.register(provider('LINK', async () => ({ total: 0, items: [] })));
    expect(() =>
      registry.register(provider('LINK', async () => ({ total: 0, items: [] }))),
    ).toThrow();
  });
});
