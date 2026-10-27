// Sınıf sunumu için web sunucusu — Sahibi: Üye 4 (mobil) · Üye 7 (altyapı)
// pnpm sinif bunu çalıştırır. Uygulamanın web sürümünü ve API'yi TEK adresten sunar:
//   /api/v1/...  → API'ye aktarılır (fotoğraflar da /api/v1/media/files altında)
//   /karekod     → projeksiyon için büyük karekod (yalnızca bu bilgisayardan açılır)
//   diğer her şey → web sürümünün dosyaları (bilinmeyen yol index.html'e düşer)
// Bağımlılık yok: yalnızca Node'un kendi modülleri (karekod için Expo'nun getirdiği toqr varsa o).
//
// node scripts/class-server.mjs --dir apps/mobile/dist/web --port 8090 \
//   --api http://localhost:3000 --public-url https://….trycloudflare.com
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .map((arg, i, all) => (arg.startsWith('--') ? [arg.slice(2), all[i + 1]] : null))
    .filter(Boolean),
);
// --qr <adres>: yalnızca terminale karekod çizer ve çıkar
if (args.qr) {
  try {
    const { toQR } = await import('toqr');
    const cells = toQR(args.qr);
    const n = Math.sqrt(cells.length);
    const dark = (x, y) => x >= 0 && y >= 0 && x < n && y < n && cells[y * n + x] === 1;
    const lines = [];
    // Her satırda iki modül (üst/alt yarım blok). Renkler sabit: siyah zemin, beyaz yazı; böylece
    // terminal açık ya da koyu temada olsun karekod doğru renkte çıkar
    for (let y = -2; y < n + 2; y += 2) {
      let line = '';
      for (let x = -2; x < n + 2; x++) {
        const top = dark(x, y);
        const bottom = dark(x, y + 1);
        line += top && bottom ? ' ' : top ? '▄' : bottom ? '▀' : '█';
      }
      lines.push(`  \x1b[40;97m${line}\x1b[0m`);
    }
    process.stdout.write(`${lines.join('\n')}\n`);
  } catch {
    // toqr yoksa karekod çizilmez; adres yine yazılır
  }
  process.exit(0);
}

const ROOT = path.resolve(args.dir ?? 'apps/mobile/dist/web');
const PORT = Number(args.port ?? 8090);
const API = new URL(args.api ?? 'http://localhost:3000');
const PUBLIC_URL = args['public-url'] ?? `http://localhost:${PORT}`;

if (!existsSync(path.join(ROOT, 'index.html'))) {
  process.stderr.write(`Web sürümü bulunamadı: ${ROOT}/index.html\n`);
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
};
const COMPRESSIBLE = new Set([
  '.html',
  '.js',
  '.json',
  '.css',
  '.svg',
  '.ttf',
  '.otf',
  '.map',
  '.ico',
]);
/** Sıkıştırılmış dosyalar bellekte tutulur: 50 telefon aynı 5 MB'lık dosyayı ister */
const gzipCache = new Map();

/** Expo'nun ürettiği sayfa İngilizce işaretli; tarayıcı "çevir" önermesin diye Türkçe yapılır */
const read = (file) =>
  path.basename(file) === 'index.html'
    ? Buffer.from(
        readFileSync(file, 'utf8')
          .replace('<html lang="en">', '<html lang="tr">')
          .replace(
            'You need to enable JavaScript to run this app.',
            'Uygulamayı açmak için JavaScript gerekli.',
          ),
      )
    : readFileSync(file);

const api = new http.Agent({ keepAlive: true, maxSockets: 64 });

/** Tünelden gelen istekte Cloudflare ziyaretçinin adresini ekler; yoksa istek bu bilgisayardandır */
const isLocal = (req) =>
  !req.headers['cf-connecting-ip'] &&
  ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '');

function proxy(req, res) {
  const upstream = http.request(
    {
      host: API.hostname,
      port: API.port || 80,
      method: req.method,
      path: req.url,
      agent: api,
      headers: {
        ...req.headers,
        'x-forwarded-host': req.headers['x-forwarded-host'] ?? req.headers.host ?? '',
        'x-forwarded-proto': req.headers['x-forwarded-proto'] ?? 'http',
      },
    },
    (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(res);
    },
  );
  upstream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(502, { 'content-type': 'application/json; charset=utf-8' });
    }
    res.end(
      JSON.stringify({
        error: {
          code: 'API_UNREACHABLE',
          message: 'Sunucuya ulaşılamadı, biraz sonra tekrar deneyin.',
        },
      }),
    );
  });
  req.pipe(upstream);
}

function sendFile(req, res, file) {
  const ext = path.extname(file).toLowerCase();
  const type = TYPES[ext] ?? 'application/octet-stream';
  // Adında içerik özeti olan dosyalar değişmez; index.html her seferinde yeniden sorulur
  const hashed = /[.-][0-9a-f]{16,}\./.test(path.basename(file));
  const headers = {
    'content-type': type,
    'cache-control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
    'x-content-type-options': 'nosniff',
  };
  if (COMPRESSIBLE.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
    let body = gzipCache.get(file);
    if (!body) {
      body = gzipSync(read(file), { level: 9 });
      gzipCache.set(file, body);
    }
    res.writeHead(200, {
      ...headers,
      'content-encoding': 'gzip',
      'content-length': body.length,
      vary: 'Accept-Encoding',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }
  if (path.basename(file) === 'index.html') {
    const body = read(file);
    res.writeHead(200, { ...headers, 'content-length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }
  res.writeHead(200, { ...headers, 'content-length': statSync(file).size });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
}

function serveStatic(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  const file = path.join(ROOT, path.normalize(pathname));
  if (file.startsWith(ROOT + path.sep) && existsSync(file) && statSync(file).isFile()) {
    sendFile(req, res, file);
    return;
  }
  // Uygulama içi yol (/menu, /events/…): tek sayfalık uygulama index.html ile açılır
  if (path.extname(pathname) === '' || pathname.endsWith('.html')) {
    sendFile(req, res, path.join(ROOT, 'index.html'));
    return;
  }
  res.writeHead(404).end();
}

let qrSvg = null;
async function karekod(res) {
  if (qrSvg === null) {
    try {
      const { toQR } = await import('toqr');
      const cells = toQR(PUBLIC_URL);
      const n = Math.sqrt(cells.length);
      let d = '';
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) if (cells[y * n + x]) d += `M${x + 4} ${y + 4}h1v1h-1z`;
      qrSvg = `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#12262C"/></svg>`;
    } catch {
      qrSvg = '';
    }
  }
  const host = PUBLIC_URL.replace(/^https?:\/\//, '');
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Kampüs Cepte — karekod</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;gap:6vw;background:#00677C;color:#fff;font-family:system-ui,sans-serif}
.qr{width:min(78vh,48vw);background:#fff;border-radius:24px;padding:12px}.qr svg{display:block;width:100%}
h1{font-size:5vw;margin:0 0 2vh}p{font-size:2vw;line-height:1.4;margin:0 0 2vh;max-width:36vw}code{font-size:1.6vw;word-break:break-all;background:#0B5465;padding:.4em .6em;border-radius:10px;display:inline-block}</style>
</head><body>${qrSvg ? `<div class="qr">${qrSvg}</div>` : ''}<div><h1>Kampüs Cepte</h1>
<p>Telefonun kamerasıyla karekodu okut; uygulama tarayıcıda açılır. Kurulum gerekmez.</p>
<p>Giriş için okul e-postanla kayıt ol; doğrulama kodu e-postana gelir. İstersen giriş yapmadan da gezebilirsin.</p>
<code>${host}</code></div></body></html>`);
}

const server = http.createServer((req, res) => {
  const url = req.url ?? '/';
  if (url === '/api/v1' || url.startsWith('/api/v1/') || url.startsWith('/api/v1?')) {
    proxy(req, res);
    return;
  }
  // Swagger ve diğer API sayfaları sınıfa açılmaz
  if (url.startsWith('/api/')) {
    res.writeHead(404).end();
    return;
  }
  if (url === '/karekod' && isLocal(req)) {
    void karekod(res);
    return;
  }
  serveStatic(req, res);
});
server.keepAliveTimeout = 65_000;
server.listen(PORT, () =>
  process.stdout.write(`Sınıf sunucusu hazır: http://localhost:${PORT} → API ${API.origin}\n`),
);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => server.close(() => process.exit(0)));
