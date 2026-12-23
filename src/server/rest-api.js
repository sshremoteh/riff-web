'use strict';

const { EventEmitter } = require('events');

function getBaseOrigin(req) {
  const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = (req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000').split(',')[0].trim();
  return `${proto}://${host}`;
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': '*',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload, null, 2));
}

// Run an internal Riff /api/* route in-process (works identically on Vercel & localhost)
function callInternalApi(internalPath, serverToken) {
  return new Promise((resolve, reject) => {
    const { requestHandler } = require('./server');
    const fakeReq = new EventEmitter();
    fakeReq.method = 'GET';
    fakeReq.url = internalPath;
    fakeReq.headers = {
      host: '127.0.0.1',
      'x-riff-token': serverToken || ''
    };
    fakeReq.socket = { remoteAddress: '127.0.0.1' };
    fakeReq.resume = () => {};

    const chunks = [];
    let statusCode = 200;
    const headers = {};
    const fakeRes = new EventEmitter();
    fakeRes.writableEnded = false;
    fakeRes.headersSent = false;
    fakeRes.setHeader = (k, v) => { headers[String(k).toLowerCase()] = v; };
    fakeRes.getHeader = (k) => headers[String(k).toLowerCase()];
    fakeRes.removeHeader = (k) => { delete headers[String(k).toLowerCase()]; };
    fakeRes.writeHead = (code, hdrs) => {
      statusCode = code;
      fakeRes.headersSent = true;
      if (hdrs) {
        for (const [k, v] of Object.entries(hdrs)) {
          headers[String(k).toLowerCase()] = v;
        }
      }
      return fakeRes;
    };
    fakeRes.write = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return true;
    };
    fakeRes.end = (chunk) => {
      if (fakeRes.writableEnded) return fakeRes;
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      fakeRes.writableEnded = true;
      const bodyStr = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try { json = JSON.parse(bodyStr); } catch (_) {}
      resolve({ statusCode, headers, text: bodyStr, json });
      return fakeRes;
    };
    fakeRes.destroy = () => {
      if (!fakeRes.writableEnded) {
        fakeRes.writableEnded = true;
        reject(new Error('Internal request aborted'));
      }
    };

    Promise.resolve(requestHandler(fakeReq, fakeRes)).catch(reject);
  });
}

function rewriteOrigin(urlStr, origin) {
  if (typeof urlStr !== 'string') return urlStr;
  return urlStr.replace(/^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?/i, origin);
}

function normalizeTrack(tr, origin, defaultPlatform) {
  const platform = tr.platform || defaultPlatform || 'ytmusic';
  const id = tr.id || '';
  const title = tr.title || '';
  const artist = tr.artist || '';
  const url = tr.url || '';
  const rawThumb = tr.thumbnail || tr.localThumbnail || '';
  const proxyThumb = rawThumb && /^https?:\/\//i.test(rawThumb)
    ? `${origin}/api/v1/artwork?url=${encodeURIComponent(rawThumb)}`
    : rawThumb;

  const qs = new URLSearchParams({ id, platform, title, artist });
  if (url) qs.set('url', url);

  return {
    id,
    title,
    artist,
    album: tr.album || '',
    duration: Number(tr.duration) || 0,
    platform,
    explicit: Boolean(tr.isExplicit),
    url,
    thumbnail: rawThumb,
    proxyThumbnail: proxyThumb,
    endpoints: {
      stream: `${origin}/api/v1/stream?${qs.toString()}`,
      play: `${origin}/api/v1/play?${qs.toString()}`,
      download: `${origin}/api/v1/download?${qs.toString()}`,
      lyrics: `${origin}/api/v1/lyrics?${new URLSearchParams({ title, artist, duration: String(Number(tr.duration) || 0) }).toString()}`
    }
  };
}

function buildOpenApiSpec(origin) {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Riff Music REST API',
      version: '1.0.0',
      description: 'Public REST API for searching tracks, resolving audio streams, downloading music, proxying album covers, and fetching synced lyrics across YouTube Music, YouTube, and SoundCloud.'
    },
    servers: [{ url: origin }],
    paths: {
      '/api/v1/health': {
        get: {
          summary: 'Health check',
          responses: { '200': { description: 'API status and capabilities' } }
        }
      },
      '/api/v1/search': {
        get: {
          summary: 'Search tracks',
          parameters: [
            { name: 'q', in: 'query', required: true, schema: { type: 'string' }, description: 'Search query (artist, track, album)' },
            { name: 'platform', in: 'query', schema: { type: 'string', enum: ['ytmusic', 'youtube', 'soundcloud'], default: 'ytmusic' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 15 } }
          ],
          responses: { '200': { description: 'List of matching tracks with ready stream/download/lyrics endpoints' } }
        }
      },
      '/api/v1/stream': {
        get: {
          summary: 'Resolve playable audio stream URL',
          parameters: [
            { name: 'id', in: 'query', required: true, schema: { type: 'string' }, description: 'Track ID from /api/v1/search' },
            { name: 'platform', in: 'query', schema: { type: 'string', enum: ['ytmusic', 'youtube', 'soundcloud'], default: 'ytmusic' } },
            { name: 'title', in: 'query', schema: { type: 'string' } },
            { name: 'artist', in: 'query', schema: { type: 'string' } },
            { name: 'url', in: 'query', schema: { type: 'string' } }
          ],
          responses: { '200': { description: 'Resolved stream URL, proxy stream URL, and download URL' } }
        }
      },
      '/api/v1/play': {
        get: {
          summary: 'Direct audio stream redirect (for <audio src="...">)',
          parameters: [
            { name: 'id', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'platform', in: 'query', schema: { type: 'string', default: 'ytmusic' } },
            { name: 'title', in: 'query', schema: { type: 'string' } },
            { name: 'artist', in: 'query', schema: { type: 'string' } }
          ],
          responses: { '302': { description: 'Redirects to proxied audio stream' } }
        }
      },
      '/api/v1/download': {
        get: {
          summary: 'Download track as audio file',
          parameters: [
            { name: 'id', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'platform', in: 'query', schema: { type: 'string', default: 'ytmusic' } },
            { name: 'title', in: 'query', schema: { type: 'string' } },
            { name: 'artist', in: 'query', schema: { type: 'string' } },
            { name: 'filename', in: 'query', schema: { type: 'string' } }
          ],
          responses: { '302': { description: 'Redirects to attachment download stream' } }
        }
      },
      '/api/v1/lyrics': {
        get: {
          summary: 'Fetch synced & word-level lyrics',
          parameters: [
            { name: 'title', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'artist', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'duration', in: 'query', schema: { type: 'number', default: 0 } },
            { name: 'word', in: 'query', schema: { type: 'integer', enum: [0, 1], default: 1 }, description: 'Include word-level timestamps when available' }
          ],
          responses: { '200': { description: 'Synced LRC, plain text, and optional word-level timestamps' } }
        }
      },
      '/api/v1/artwork': {
        get: {
          summary: 'Edge-cached album artwork proxy',
          parameters: [
            { name: 'url', in: 'query', required: true, schema: { type: 'string' } }
          ],
          responses: { '200': { description: 'Proxied image bytes' } }
        }
      }
    }
  };
}

function buildDocsHtml(origin) {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Riff REST API — Документация</title>
  <link rel="icon" type="image/png" href="/assets/icon-512x512.png">
  <style>
    :root {
      --bg: #0b0b0e;
      --surface: #141419;
      --surface-2: #1c1c24;
      --border: rgba(255,255,255,0.09);
      --text: #f4f4f6;
      --muted: #9ca3af;
      --accent: #d0bcff;
      --green: #34d399;
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--sans);
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }
    .wrap {
      max-width: 960px;
      margin: 0 auto;
      padding: 28px 18px 80px;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      padding-bottom: 24px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 28px;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand img { width: 40px; height: 40px; border-radius: 10px; }
    h1 { margin: 0; font-size: 24px; letter-spacing: -0.02em; }
    .sub { color: var(--muted); font-size: 14px; margin-top: 2px; }
    .nav-links { display: flex; gap: 10px; flex-wrap: wrap; }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 36px;
      padding: 0 14px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      text-decoration: none;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .pill.primary { background: var(--accent); color: #161028; border-color: transparent; }
    .base-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 14px 16px;
      margin-bottom: 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .base-box code { font-family: var(--mono); color: var(--accent); font-size: 14px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 18px 20px;
      margin-bottom: 18px;
    }
    .ep-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }
    .ep-title { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .method {
      font-family: var(--mono);
      font-size: 12px;
      font-weight: 700;
      padding: 4px 9px;
      border-radius: 8px;
      background: rgba(52, 211, 153, 0.16);
      color: var(--green);
    }
    .path { font-family: var(--mono); font-size: 15px; font-weight: 600; color: #fff; }
    .desc { color: var(--muted); font-size: 14px; margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 14px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; }
    td code { font-family: var(--mono); color: var(--accent); font-size: 12.5px; }
    pre {
      margin: 10px 0 0;
      padding: 12px 14px;
      border-radius: 12px;
      background: #0d0d12;
      border: 1px solid var(--border);
      overflow-x: auto;
      font-family: var(--mono);
      font-size: 12.5px;
      color: #e5e7eb;
    }
    .try-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
    .try-row input, .try-row select {
      height: 36px;
      padding: 0 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: #fff;
      font-size: 13px;
      min-width: 140px;
      flex: 1 1 160px;
    }
    .output {
      margin-top: 12px;
      max-height: 280px;
      overflow: auto;
      display: none;
    }
    .output.show { display: block; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand">
        <img src="/assets/icon-512x512.png" alt="Riff">
        <div>
          <h1>Riff Music REST API</h1>
          <div class="sub">Поиск треков, аудиопотоки, скачивание, обложки и синхронизированные тексты</div>
        </div>
      </div>
      <div class="nav-links">
        <a class="pill" href="/">Открыть плеер</a>
        <a class="pill" href="/api/v1/openapi.json" target="_blank">OpenAPI JSON</a>
      </div>
    </header>

    <div class="base-box">
      <div><strong>Base URL:</strong> <code id="base-url">${origin}</code></div>
      <div style="color:var(--muted);font-size:13px;">CORS: <code>*</code> · Авторизация: не требуется</div>
    </div>

    <div class="card">
      <div class="ep-head">
        <div class="ep-title"><span class="method">GET</span><span class="path">/api/v1/health</span></div>
        <button class="pill primary" onclick="tryHealth()">Проверить</button>
      </div>
      <p class="desc">Проверка статуса API, версии и доступных платформ.</p>
      <pre>curl "${origin}/api/v1/health"</pre>
      <pre class="output" id="out-health"></pre>
    </div>

    <div class="card">
      <div class="ep-head">
        <div class="ep-title"><span class="method">GET</span><span class="path">/api/v1/search</span></div>
      </div>
      <p class="desc">Поиск треков в YouTube Music, YouTube или SoundCloud. Возвращает готовые ссылки на поток, скачивание, обложку и текст.</p>
      <table>
        <thead><tr><th>Параметр</th><th>Обязателен</th><th>Описание</th></tr></thead>
        <tbody>
          <tr><td><code>q</code></td><td>Да</td><td>Поисковый запрос (например, <code>daft punk</code>)</td></tr>
          <tr><td><code>platform</code></td><td>Нет</td><td><code>ytmusic</code> (по умолчанию), <code>youtube</code> или <code>soundcloud</code></td></tr>
          <tr><td><code>limit</code></td><td>Нет</td><td>Количество результатов от <code>1</code> до <code>50</code> (по умолчанию <code>15</code>)</td></tr>
        </tbody>
      </table>
      <pre>curl "${origin}/api/v1/search?q=daft+punk&amp;platform=ytmusic&amp;limit=5"</pre>
      <div class="try-row">
        <input id="s-q" value="daft punk" placeholder="Запрос">
        <select id="s-plat">
          <option value="ytmusic">ytmusic</option>
          <option value="soundcloud">soundcloud</option>
          <option value="youtube">youtube</option>
        </select>
        <input id="s-lim" value="3" style="max-width:80px;flex:0 0 80px;">
        <button class="pill primary" onclick="trySearch()">Выполнить</button>
      </div>
      <pre class="output" id="out-search"></pre>
    </div>

    <div class="card">
      <div class="ep-head">
        <div class="ep-title"><span class="method">GET</span><span class="path">/api/v1/stream</span></div>
      </div>
      <p class="desc">Получить прямую и проксированную ссылку на аудиопоток для воспроизведения.</p>
      <table>
        <thead><tr><th>Параметр</th><th>Обязателен</th><th>Описание</th></tr></thead>
        <tbody>
          <tr><td><code>id</code></td><td>Да</td><td>ID трека из <code>/api/v1/search</code></td></tr>
          <tr><td><code>platform</code></td><td>Нет</td><td><code>ytmusic</code>, <code>youtube</code> или <code>soundcloud</code></td></tr>
          <tr><td><code>title</code> / <code>artist</code></td><td>Нет</td><td>Улучшают точность резервного поиска потока</td></tr>
        </tbody>
      </table>
      <pre>curl "${origin}/api/v1/stream?id=4D7u5KF7SP8&amp;platform=ytmusic"</pre>
    </div>

    <div class="card">
      <div class="ep-head">
        <div class="ep-title"><span class="method">GET</span><span class="path">/api/v1/play</span></div>
      </div>
      <p class="desc">Прямой редирект на аудиопоток — можно вставлять прямо в HTML5 <code>&lt;audio src="..."&gt;</code> или VLC.</p>
      <pre>&lt;audio controls src="${origin}/api/v1/play?id=4D7u5KF7SP8&amp;platform=ytmusic"&gt;&lt;/audio&gt;</pre>
    </div>

    <div class="card">
      <div class="ep-head">
        <div class="ep-title"><span class="method">GET</span><span class="path">/api/v1/download</span></div>
      </div>
      <p class="desc">Скачать трек как аудиофайл (с заголовком <code>Content-Disposition: attachment</code>).</p>
      <pre>curl -L -o track.m4a "${origin}/api/v1/download?id=4D7u5KF7SP8&amp;platform=ytmusic&amp;filename=Daft+Punk+-+Get+Lucky.m4a"</pre>
    </div>

    <div class="card">
      <div class="ep-head">
        <div class="ep-title"><span class="method">GET</span><span class="path">/api/v1/lyrics</span></div>
      </div>
      <p class="desc">Получить синхронизированный текст песни (LRC) и пословные таймкоды караоке.</p>
      <table>
        <thead><tr><th>Параметр</th><th>Обязателен</th><th>Описание</th></tr></thead>
        <tbody>
          <tr><td><code>title</code></td><td>Да</td><td>Название трека</td></tr>
          <tr><td><code>artist</code></td><td>Да</td><td>Исполнитель</td></tr>
          <tr><td><code>duration</code></td><td>Нет</td><td>Длительность в секундах</td></tr>
          <tr><td><code>word</code></td><td>Нет</td><td><code>1</code> — включить пословные таймкоды (по умолчанию <code>1</code>)</td></tr>
        </tbody>
      </table>
      <div class="try-row">
        <input id="l-title" value="Get Lucky" placeholder="Название">
        <input id="l-artist" value="Daft Punk" placeholder="Артист">
        <button class="pill primary" onclick="tryLyrics()">Выполнить</button>
      </div>
      <pre class="output" id="out-lyrics"></pre>
    </div>

    <div class="card">
      <div class="ep-head">
        <div class="ep-title"><span class="method">GET</span><span class="path">/api/v1/artwork</span></div>
      </div>
      <p class="desc">Прокси для обложек (YouTube / SoundCloud) с кэшированием на CDN — работает без VPN.</p>
      <pre>${origin}/api/v1/artwork?url=https%3A%2F%2Fyt3.googleusercontent.com%2F...</pre>
    </div>
  </div>

  <script>
    const BASE = window.location.origin;
    async function run(url, outId) {
      const el = document.getElementById(outId);
      el.classList.add('show');
      el.textContent = 'Loading...';
      try {
        const res = await fetch(url);
        const data = await res.json();
        el.textContent = JSON.stringify(data, null, 2);
      } catch (e) {
        el.textContent = 'Error: ' + e.message;
      }
    }
    function tryHealth() { run(BASE + '/api/v1/health', 'out-health'); }
    function trySearch() {
      const q = encodeURIComponent(document.getElementById('s-q').value);
      const p = encodeURIComponent(document.getElementById('s-plat').value);
      const l = encodeURIComponent(document.getElementById('s-lim').value);
      run(BASE + '/api/v1/search?q=' + q + '&platform=' + p + '&limit=' + l, 'out-search');
    }
    function tryLyrics() {
      const t = encodeURIComponent(document.getElementById('l-title').value);
      const a = encodeURIComponent(document.getElementById('l-artist').value);
      run(BASE + '/api/v1/lyrics?title=' + t + '&artist=' + a + '&word=1', 'out-lyrics');
    }
  </script>
</body>
</html>`;
}

async function handleRestApiRequest(req, res, parsedUrl, ctx) {
  const pathname = parsedUrl.pathname || '/';
  const origin = getBaseOrigin(req);

  // Interactive Docs page
  if (pathname === '/docs' || pathname === '/docs/' || pathname === '/api/docs') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache'
    });
    res.end(buildDocsHtml(origin));
    return true;
  }

  if (!pathname.startsWith('/api/v1/')) return false;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': '*'
    });
    res.end();
    return true;
  }

  // OpenAPI 3.0 spec
  if (pathname === '/api/v1/openapi.json') {
    sendJson(res, 200, buildOpenApiSpec(origin));
    return true;
  }

  // Health
  if (pathname === '/api/v1/health') {
    sendJson(res, 200, {
      ok: true,
      service: 'riff-rest-api',
      version: '1.0.0',
      platforms: ['ytmusic', 'youtube', 'soundcloud'],
      docs: `${origin}/docs`,
      openapi: `${origin}/api/v1/openapi.json`
    });
    return true;
  }

  // Search
  if (pathname === '/api/v1/search') {
    const q = String((parsedUrl.query && parsedUrl.query.q) || '').trim();
    if (!q) {
      sendJson(res, 400, { ok: false, error: 'Missing required query parameter: q' });
      return true;
    }
    const platform = String((parsedUrl.query && parsedUrl.query.platform) || 'ytmusic').toLowerCase();
    const limit = Math.max(1, Math.min(50, parseInt((parsedUrl.query && parsedUrl.query.limit) || '15', 10) || 15));

    try {
      const qs = new URLSearchParams({ q, platform, limit: String(limit) });
      const resp = await callInternalApi(`/api/search?${qs.toString()}`, ctx.serverToken);
      const rawTracks = (resp.json && Array.isArray(resp.json.tracks)) ? resp.json.tracks : [];
      const tracks = rawTracks.slice(0, limit).map((tr) => normalizeTrack(tr, origin, platform));
      sendJson(res, 200, {
        ok: true,
        query: q,
        platform,
        count: tracks.length,
        tracks
      });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err && err.message ? err.message : 'Search failed' });
    }
    return true;
  }

  // Stream / Play / Download
  if (pathname === '/api/v1/stream' || pathname === '/api/v1/play' || pathname === '/api/v1/download') {
    const query = parsedUrl.query || {};
    const id = String(query.id || '').trim();
    const urlParam = String(query.url || '').trim();
    if (!id && !urlParam) {
      sendJson(res, 400, { ok: false, error: 'Missing required query parameter: id (or url)' });
      return true;
    }
    const platform = String(query.platform || 'ytmusic').toLowerCase();
    const title = String(query.title || '');
    const artist = String(query.artist || '');
    const duration = String(query.duration || '0');
    const quality = String(query.quality || 'high');

    try {
      const qs = new URLSearchParams({ id, url: urlParam, platform, title, artist, duration, quality });
      const resp = await callInternalApi(`/api/stream-info?${qs.toString()}`, ctx.serverToken);
      const data = resp.json || {};
      if (!data.success || !data.streamUrl) {
        sendJson(res, 404, { ok: false, error: data.error || 'Could not resolve audio stream' });
        return true;
      }

      const resolvedUrl = rewriteOrigin(String(data.streamUrl), origin);
      const proxyStreamUrl = resolvedUrl.startsWith(origin)
        ? resolvedUrl
        : `${origin}/api/audio-proxy?url=${encodeURIComponent(resolvedUrl)}`;

      const defaultName = `${artist ? artist + ' - ' : ''}${title || id || 'track'}.m4a`.replace(/[<>:"/\\|?*]/g, '');
      const filename = String(query.filename || defaultName);
      const downloadUrl = `${origin}/api/web/download-track?url=${encodeURIComponent(resolvedUrl)}&filename=${encodeURIComponent(filename)}`;

      if (pathname === '/api/v1/play') {
        res.writeHead(302, { Location: proxyStreamUrl, 'Access-Control-Allow-Origin': '*' });
        res.end();
        return true;
      }

      if (pathname === '/api/v1/download') {
        res.writeHead(302, { Location: downloadUrl, 'Access-Control-Allow-Origin': '*' });
        res.end();
        return true;
      }

      sendJson(res, 200, {
        ok: true,
        id,
        platform,
        title,
        artist,
        isHls: Boolean(data.isHls),
        duration: Number(data.duration) || Number(duration) || 0,
        streamUrl: resolvedUrl,
        proxyStreamUrl,
        downloadUrl
      });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err && err.message ? err.message : 'Stream resolution failed' });
    }
    return true;
  }

  // Lyrics
  if (pathname === '/api/v1/lyrics') {
    const query = parsedUrl.query || {};
    const title = String(query.title || '').trim();
    const artist = String(query.artist || '').trim();
    const duration = String(query.duration || '0');
    const wantWords = query.word !== '0';

    if (!title) {
      sendJson(res, 400, { ok: false, error: 'Missing required query parameter: title' });
      return true;
    }

    try {
      const qs = new URLSearchParams({ title, artist, duration, online: '1' });
      const [lrcResp, wordResp] = await Promise.all([
        callInternalApi(`/api/lyrics?${qs.toString()}`, ctx.serverToken).catch(() => ({ json: {} })),
        wantWords
          ? callInternalApi(`/api/lyrics-words?${qs.toString()}`, ctx.serverToken).catch(() => ({ json: {} }))
          : Promise.resolve({ json: null })
      ]);

      const lrc = lrcResp.json || {};
      const words = wordResp.json || {};
      sendJson(res, 200, {
        ok: Boolean(lrc.synced || lrc.plain || (Array.isArray(words.lines) && words.lines.length > 0)),
        title,
        artist,
        provider: lrc.provider || words.provider || '',
        synced: lrc.synced || lrc.lyrics || null,
        plain: lrc.plain || null,
        words: Array.isArray(words.lines) ? words.lines : []
      });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err && err.message ? err.message : 'Lyrics fetch failed' });
    }
    return true;
  }

  // Artwork proxy redirect
  if (pathname === '/api/v1/artwork') {
    const rawUrl = String((parsedUrl.query && parsedUrl.query.url) || '').trim();
    if (!rawUrl) {
      sendJson(res, 400, { ok: false, error: 'Missing required query parameter: url' });
      return true;
    }
    res.writeHead(302, { Location: `${origin}/api/web/img?url=${encodeURIComponent(rawUrl)}`, 'Access-Control-Allow-Origin': '*' });
    res.end();
    return true;
  }

  sendJson(res, 404, { ok: false, error: 'Unknown /api/v1 endpoint. See /docs or /api/v1/openapi.json' });
  return true;
}

module.exports = { handleRestApiRequest };
