import { Injectable } from '@nestjs/common';

const TIMEOUT_MS = 10_000;
/** Bir duyuru sayfası birkaç yüz KB; bundan büyüğü kesilir */
const MAX_CHARS = 3_000_000;
const USER_AGENT = 'KampusUygulamasi/1.0 (Firat Universitesi ogrenci uygulamasi; duyuru okuyucu)';

/**
 * Üniversite sitelerinden sayfa indirir (yalnızca GET, 10 sn zaman aşımı). Sahibi: Üye 1
 * Testlerde bu sınıf sahte sürümle değiştirilir; gerçek siteye istek gitmez.
 */
@Injectable()
export class WebPageFetcher {
  async get(url: string): Promise<string> {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        'user-agent': USER_AGENT,
        accept: 'text/html,application/xhtml+xml',
        'accept-language': 'tr-TR,tr;q=0.9',
      },
    });
    if (!response.ok) throw new Error(`Site ${response.status} yanıtı verdi`);
    const type = response.headers.get('content-type') ?? '';
    if (type && !type.includes('html')) throw new Error(`Site HTML yerine ${type} döndürdü`);
    const text = await response.text();
    return text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) : text;
  }
}
