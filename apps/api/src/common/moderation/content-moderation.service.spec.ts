import type { ConfigService } from '@nestjs/config';
import { CommonErrorCode } from '@kampus/shared';
import { AppException } from '../errors/app.exception.js';
import { ContentModerationService } from './content-moderation.service.js';

function setup(env: Record<string, string> = {}) {
  const config = { get: vi.fn((key: string) => env[key]) };
  return new ContentModerationService(config as unknown as ConfigService);
}

/** Claude yanıtı: karar aracının girdisi */
function aiReplies(input: Record<string, unknown>, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ content: [{ type: 'tool_use', name: 'karar', input }] }), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function caught(promise: Promise<unknown>): Promise<AppException> {
  try {
    await promise;
  } catch (error) {
    return error as AppException;
  }
  throw new Error('hata bekleniyordu');
}

const comment = (text: string) => [{ field: 'body', place: 'Yorumunda', text }];

afterEach(() => vi.unstubAllGlobals());

describe('ContentModerationService', () => {
  it('kelime listesine takılanı kibar mesaj ve kelimeyle reddeder; yapay zekâya sormaz', async () => {
    const fetchMock = aiReplies({ uygun: true });
    const service = setup({ ANTHROPIC_API_KEY: 'test-anahtari' });
    const error = await caught(service.assertClean(comment('Yemekler berbat amk')));
    expect(error).toBeInstanceOf(AppException);
    expect(error.code).toBe(CommonErrorCode.CONTENT_REJECTED);
    expect(error.getStatus()).toBe(400);
    expect(error.message).toContain('Yorumunda uygun olmayan bir ifade var: “amk”');
    expect(error.details).toEqual([{ field: 'body', word: 'amk', reason: null, source: 'list' }]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('anahtar yoksa yalnızca liste çalışır; temiz metin geçer', async () => {
    const fetchMock = aiReplies({ uygun: false });
    await expect(setup().assertClean(comment('Çok güzeldi'))).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('boş alanlar denetlenmez', async () => {
    const fetchMock = aiReplies({ uygun: false });
    const service = setup({ ANTHROPIC_API_KEY: 'test-anahtari' });
    await service.assertClean([{ field: 'body', place: 'Yorumunda', text: '   ' }]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('yapay zekâ hakaret bulursa alanı, nedeni ve ifadeyi (metindeki gibi) gösterir', async () => {
    const fetchMock = aiReplies({
      uygun: false,
      alan: 'description',
      ifade: 'beyinsiz',
      neden: 'hakaret',
    });
    const service = setup({ ANTHROPIC_API_KEY: 'test-anahtari', MODERATION_MODEL: 'model-x' });
    const error = await caught(
      service.assertClean([
        { field: 'title', place: 'İlan başlığında', text: 'Masa satılık' },
        { field: 'description', place: 'İlan açıklamasında', text: 'Alan Beyinsiz olmasın' },
      ]),
    );
    expect(error.message).toContain(
      'İlan açıklamasında uygun olmayan bir ifade var (hakaret): “Beyinsiz”',
    );
    expect(error.details).toEqual([
      { field: 'description', word: 'Beyinsiz', reason: 'hakaret', source: 'ai' },
    ]);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect((init.headers as Record<string, string>)['x-api-key']).toBe('test-anahtari');
    const body = JSON.parse(init.body as string);
    expect(body.model).toBe('model-x');
    expect(body.tool_choice).toEqual({ type: 'tool', name: 'karar' });
    expect(body.messages[0].content).toContain('<metin alan="description">');
  });

  it('metinde geçmeyen ifadeyi ve bilinmeyen nedeni göstermez', async () => {
    aiReplies({ uygun: false, ifade: 'uydurma söz', neden: 'başka bir şey' });
    const service = setup({ ANTHROPIC_API_KEY: 'test-anahtari' });
    const error = await caught(service.assertClean(comment('Sen kimsin ki')));
    expect(error.message).toMatch(/^Yorumunda uygun olmayan bir ifade var\. /);
    expect(error.details).toEqual([{ field: 'body', word: null, reason: null, source: 'ai' }]);
  });

  it('yapay zekâ uygun derse geçer', async () => {
    aiReplies({ uygun: true });
    const service = setup({ ANTHROPIC_API_KEY: 'test-anahtari' });
    await expect(
      service.assertClean(comment('Hoca biraz sıkıcı anlatıyor')),
    ).resolves.toBeUndefined();
  });

  it('yapay zekâya ulaşılamazsa ya da hata dönerse metni engellemez', async () => {
    const service = setup({ ANTHROPIC_API_KEY: 'test-anahtari' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('zaman aşımı')));
    await expect(service.assertClean(comment('Güzel'))).resolves.toBeUndefined();
    aiReplies({ error: 'overloaded' }, 529);
    await expect(service.assertClean(comment('Güzel'))).resolves.toBeUndefined();
  });
});
