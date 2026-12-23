'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const https = require('https');
const crypto = require('crypto');

const ROOT_DIR = path.resolve(__dirname, '../..');
const RENDERER_DIR = path.join(ROOT_DIR, 'src', 'renderer');
const WEB_DIR = path.join(ROOT_DIR, 'src', 'web');
const ASSETS_DIR = path.join(ROOT_DIR, 'assets');
const NODE_MODULES_DIR = path.join(ROOT_DIR, 'node_modules');
const VENDOR_DIR = path.join(ROOT_DIR, 'vendor');

const platformPaths = require('../shared/platform');
const { handleRestApiRequest } = require('./rest-api');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.opus': 'audio/opus',
  '.webm': 'audio/webm',
  '.wasm': 'application/wasm'
};

let braccatoParsersPromise = null;
function loadBraccatoParsers() {
  if (!braccatoParsersPromise) {
    braccatoParsersPromise = import('@braccato/parsers');
  }
  return braccatoParsersPromise;
}

function getLanAddresses() {
  const nets = os.networkInterfaces();
  const out = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net && net.family === 'IPv4' && !net.internal) {
        out.push({ name, address: net.address });
      }
    }
  }
  return out;
}

function readJsonBody(req, maxBytes = 20 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function safeResolve(baseDir, relPath) {
  const decoded = decodeURIComponent(relPath.split('?')[0]);
  const normalized = path.normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  const full = path.join(baseDir, normalized);
  if (!full.startsWith(baseDir)) return null;
  return full;
}

function serveStaticFile(req, res, filePath) {
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }
    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': mime,
      'Content-Length': st.size,
      'Accept-Ranges': 'bytes',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300'
    };
    if (req.method === 'HEAD') {
      res.writeHead(200, headers);
      return res.end();
    }
    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  });
}

function getAppVersion() {
  try {
    return require('../../package.json').version || '0.8.2';
  } catch (_) {
    return '0.8.2';
  }
}

function getThemesDir() {
  const dir = path.join(platformPaths.DATA_DIR, 'themes');
  try { fs.mkdirSync(dir, { recursive: true }); } catch (_) {}
  return dir;
}

function getThemesStatePath() {
  return path.join(platformPaths.DATA_DIR, 'themes-state.json');
}

function readThemesState() {
  try {
    const raw = fs.readFileSync(getThemesStatePath(), 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function writeThemesState(stateObj) {
  try {
    fs.mkdirSync(platformPaths.DATA_DIR, { recursive: true });
    fs.writeFileSync(getThemesStatePath(), JSON.stringify(stateObj, null, 2), 'utf8');
  } catch (_) {}
}

function listThemes() {
  const dir = getThemesDir();
  const enabledMap = readThemesState();
  const out = [];
  try {
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.css')) continue;
      const full = path.join(dir, file);
      if (!fs.statSync(full).isFile()) continue;
      const css = fs.readFileSync(full, 'utf8');
      const id = file.replace(/\.css$/i, '');
      const nameMatch = css.match(/@name\s+([^\n*]+)/i);
      const authorMatch = css.match(/@author\s+([^\n*]+)/i);
      const descMatch = css.match(/@description\s+([^\n*]+)/i);
      out.push({
        id,
        file,
        name: nameMatch ? nameMatch[1].trim() : id,
        author: authorMatch ? authorMatch[1].trim() : 'Custom',
        description: descMatch ? descMatch[1].trim() : '',
        enabled: !!enabledMap[id],
        css
      });
    }
  } catch (_) {}
  return out;
}

function getCacheStats() {
  let tracksSize = 0;
  let coversSize = 0;
  let otherSize = 0;
  let extraSize = 0;
  let localDataSize = 0;

  const tracksDir = platformPaths.CACHE_DIR;
  const thumbnailsDir = platformPaths.THUMBNAILS_DIR;
  const dataDir = platformPaths.DATA_DIR || path.dirname(tracksDir);
  const audioExtRegex = /\.(opus|webm|m4a|mp3|wav|flac|ogg)$/i;
  const imgExtRegex = /\.(jpg|jpeg|png|webp|gif|avif)$/i;

  try {
    if (fs.existsSync(tracksDir)) {
      for (const file of fs.readdirSync(tracksDir)) {
        try {
          const st = fs.statSync(path.join(tracksDir, file));
          if (!st.isFile()) continue;
          if (audioExtRegex.test(file)) tracksSize += st.size;
          else if (imgExtRegex.test(file)) coversSize += st.size;
          else otherSize += st.size;
        } catch (_) {}
      }
    }
  } catch (_) {}

  try {
    if (fs.existsSync(thumbnailsDir)) {
      for (const file of fs.readdirSync(thumbnailsDir)) {
        try {
          const st = fs.statSync(path.join(thumbnailsDir, file));
          if (st.isFile()) coversSize += st.size;
        } catch (_) {}
      }
    }
  } catch (_) {}

  try {
    if (fs.existsSync(dataDir)) {
      for (const entry of fs.readdirSync(dataDir)) {
        if (entry === path.basename(tracksDir) || entry === path.basename(thumbnailsDir)) continue;
        const full = path.join(dataDir, entry);
        try {
          const st = fs.statSync(full);
          if (st.isFile()) {
            if (/\.json$/i.test(entry)) localDataSize += st.size;
            else extraSize += st.size;
          } else if (st.isDirectory()) {
            for (const sub of fs.readdirSync(full)) {
              try {
                const subSt = fs.statSync(path.join(full, sub));
                if (subSt.isFile()) {
                  if (/i18n|lyrics|state|storage/i.test(entry)) localDataSize += subSt.size;
                  else extraSize += subSt.size;
                }
              } catch (_) {}
            }
          }
        } catch (_) {}
      }
    }
  } catch (_) {}

  return {
    audio: tracksSize + coversSize,
    web: 0,
    tracks: tracksSize,
    covers: coversSize,
    other: otherSize,
    extra: extraSize,
    localData: localDataSize
  };
}

function clearServerCache() {
  const tracksDir = platformPaths.CACHE_DIR;
  const thumbnailsDir = platformPaths.THUMBNAILS_DIR;
  const audioExtRegex = /\.(opus|webm|m4a|mp3)$/i;
  try {
    if (fs.existsSync(tracksDir)) {
      for (const file of fs.readdirSync(tracksDir)) {
        if (audioExtRegex.test(file)) {
          try { fs.unlinkSync(path.join(tracksDir, file)); } catch (_) {}
        }
      }
    }
  } catch (_) {}
  try {
    if (fs.existsSync(thumbnailsDir)) {
      for (const file of fs.readdirSync(thumbnailsDir)) {
        try { fs.unlinkSync(path.join(thumbnailsDir, file)); } catch (_) {}
      }
    }
  } catch (_) {}
  return true;
}

function fetchUrlText(targetUrl, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error('Too many redirects'));
    let parsed;
    try { parsed = new URL(targetUrl); } catch (e) { return reject(e); }
    if (!['http:', 'https:'].includes(parsed.protocol)) return reject(new Error('Invalid protocol'));
    const lib = parsed.protocol === 'https:' ? https : http;
    const req = lib.get(parsed, { headers: { 'User-Agent': 'Riff-Web/1.0' }, timeout: 15000 }, (resp) => {
      if (resp.statusCode >= 300 && resp.statusCode < 400 && resp.headers.location) {
        const next = new URL(resp.headers.location, parsed).toString();
        resp.resume();
        return resolve(fetchUrlText(next, redirects + 1));
      }
      const chunks = [];
      resp.on('data', (c) => chunks.push(c));
      resp.on('end', () => resolve({ status: resp.statusCode || 200, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

function buildInjectedIndexHtml({ serverToken, activePort }) {
  const rawHtml = fs.readFileSync(path.join(RENDERER_DIR, 'index.html'), 'utf8');
  const lanIps = getLanAddresses();
  const webConfig = {
    isWebPort: true,
    serverToken: serverToken || '',
    serverPort: activePort,
    version: getAppVersion(),
    platform: process.platform,
    lanIps
  };

  const headInjection = `
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
  <meta name="theme-color" content="#0d0d10">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Riff">
  <link rel="manifest" href="/manifest.json">
  <link rel="icon" type="image/png" href="/assets/icon-512x512.png">
  <link rel="apple-touch-icon" href="/assets/icon-512x512.png">
  <script>window.__RIFF_WEB_CONFIG__ = ${JSON.stringify(webConfig)};</script>
  <script src="/web/audio-cache.js?v=9"></script>
  <script src="/web/browser-shim.js?v=9"></script>`;

  let html = rawHtml.replace(
    /<meta\s+name="viewport"[^>]*>/i,
    headInjection
  );

  // Inject mobile stylesheet right after styles.css
  html = html.replace(
    /<link\s+rel="stylesheet"\s+href="styles\.css">/i,
    `<link rel="stylesheet" href="styles.css">\n  <link rel="stylesheet" href="/web/mobile.css?v=9">`
  );

  // Inject mobile-ui.js right after app.js in the dynamic script loader
  html = html.replace(
    /'app\.js'/,
    `'app.js',\n        '/web/mobile-ui.js?v=9'`
  );

  return html;
}

async function handleWebRequest(req, res, parsedUrl, ctx) {
  const pathname = parsedUrl.pathname || '/';

  // 0. Public REST API (/api/v1/*) & Interactive Docs (/docs)
  if (await handleRestApiRequest(req, res, parsedUrl, ctx)) {
    return true;
  }

  // 1. PWA manifest
  if (pathname === '/manifest.json') {
    const manifest = {
      name: 'Riff Music Player',
      short_name: 'Riff',
      description: 'Stream YouTube Music, YouTube, SoundCloud, and local audio',
      start_url: '/',
      display: 'standalone',
      orientation: 'any',
      background_color: '#0d0d10',
      theme_color: '#0d0d10',
      icons: [
        { src: '/assets/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        { src: '/assets/icon-1024.png', sizes: '1024x1024', type: 'image/png' }
      ]
    };
    res.writeHead(200, { 'Content-Type': 'application/manifest+json; charset=utf-8' });
    res.end(JSON.stringify(manifest));
    return true;
  }

  // 2. Web Bridge APIs
  if (pathname.startsWith('/api/web/')) {
    if (pathname === '/api/web/bootstrap' && req.method === 'GET') {
      sendJson(res, 200, {
        success: true,
        serverToken: ctx.serverToken,
        serverPort: ctx.activePort,
        version: getAppVersion(),
        platform: process.platform,
        lanIps: getLanAddresses()
      });
      return true;
    }

    if (pathname === '/api/web/braccato-parse-lyrics' && req.method === 'POST') {
      try {
        const payload = await readJsonBody(req);
        const raw = payload && typeof payload.raw === 'string' ? payload.raw : '';
        const durationMs = payload && Number.isFinite(Number(payload.durationMs)) && Number(payload.durationMs) > 0
          ? Number(payload.durationMs)
          : 0;
        if (!raw.trim()) {
          sendJson(res, 200, { success: false, format: 'plain', lyrics: [], songwriters: [] });
          return true;
        }
        const mod = await loadBraccatoParsers();
        const format = typeof mod.detectFormat === 'function' ? mod.detectFormat(raw) : 'plain';
        const parser = mod.detectParser(raw);
        let lyrics = [];
        if (format === 'ttml' && typeof mod.parseTTMLContent === 'function') {
          const parsed = mod.parseTTMLContent(
            raw,
            durationMs > 0
              ? { songDurationMs: durationMs, instrumentalGapMs: 5000 }
              : { instrumentalGapMs: 5000 }
          );
          lyrics = Array.isArray(parsed && parsed.lyrics) ? parsed.lyrics : [];
        } else if (format === 'lrc' && typeof mod.parseLRC === 'function') {
          lyrics = mod.parseLRC(raw, durationMs, { instrumentalGapMs: 5000 });
        } else if (format === 'qrc' && typeof mod.parseQRC === 'function') {
          lyrics = mod.parseQRC(raw, durationMs, {
            title: (payload && payload.title) || '',
            artist: (payload && payload.artist) || ''
          });
        } else if (parser && typeof parser.parse === 'function') {
          lyrics = parser.parse(raw, durationMs);
        }
        const meta = parser && typeof parser.metadata === 'function' ? parser.metadata(raw) : { songwriters: [] };
        sendJson(res, 200, {
          success: true,
          format,
          lyrics: Array.isArray(lyrics) ? lyrics : [],
          songwriters: Array.isArray(meta && meta.songwriters) ? meta.songwriters : []
        });
      } catch (error) {
        sendJson(res, 200, {
          success: false,
          format: 'plain',
          lyrics: [],
          songwriters: [],
          error: error && error.message ? error.message : String(error)
        });
      }
      return true;
    }

    if (pathname === '/api/web/cache-size' && req.method === 'GET') {
      sendJson(res, 200, getCacheStats());
      return true;
    }

    if (pathname === '/api/web/clear-cache' && req.method === 'POST') {
      sendJson(res, 200, { success: clearServerCache() });
      return true;
    }

    if (pathname === '/api/web/cache-limit' && req.method === 'GET') {
      const limitPath = path.join(platformPaths.DATA_DIR, 'cache-limit.json');
      const allowed = [0, 1, 5, 10];
      let limitGb = 5;
      try {
        if (fs.existsSync(limitPath)) {
          const parsed = JSON.parse(fs.readFileSync(limitPath, 'utf8'));
          const v = Number(parsed && parsed.limitGb);
          if (allowed.includes(v)) limitGb = v;
        }
      } catch (_) {}
      sendJson(res, 200, { success: true, limitGb });
      return true;
    }

    if (pathname === '/api/web/cache-limit' && req.method === 'POST') {
      const body = await readJsonBody(req).catch(() => ({}));
      const allowed = [0, 1, 5, 10];
      const v = Number(body && body.limitGb);
      const limitGb = allowed.includes(v) ? v : 5;
      try {
        fs.mkdirSync(platformPaths.DATA_DIR, { recursive: true });
        fs.writeFileSync(path.join(platformPaths.DATA_DIR, 'cache-limit.json'), JSON.stringify({ limitGb }), 'utf8');
      } catch (_) {}
      sendJson(res, 200, { success: true, limitGb });
      return true;
    }

    if (pathname === '/api/web/app-css' && req.method === 'GET') {
      try {
        const css = fs.readFileSync(path.join(RENDERER_DIR, 'styles.css'), 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
        res.end(css);
      } catch (_) {
        res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
        res.end('');
      }
      return true;
    }

    if (pathname === '/api/web/themes' && req.method === 'GET') {
      sendJson(res, 200, listThemes());
      return true;
    }

    if (pathname === '/api/web/themes/toggle' && req.method === 'POST') {
      const body = await readJsonBody(req).catch(() => ({}));
      const st = readThemesState();
      if (body.disableAll) {
        for (const k of Object.keys(st)) st[k] = false;
      } else if (body.id) {
        st[body.id] = !!body.enabled;
      }
      writeThemesState(st);
      sendJson(res, 200, { success: true, themes: listThemes() });
      return true;
    }

    if (pathname === '/api/web/themes/install' && req.method === 'POST') {
      const body = await readJsonBody(req).catch(() => ({}));
      const name = String(body.name || body.id || 'custom-theme').replace(/[^a-zA-Z0-9._-]/g, '_');
      const file = name.endsWith('.css') ? name : `${name}.css`;
      const css = String(body.css || body.content || '');
      const full = path.join(getThemesDir(), file);
      fs.writeFileSync(full, css, 'utf8');
      const st = readThemesState();
      st[file.replace(/\.css$/i, '')] = true;
      writeThemesState(st);
      sendJson(res, 200, { success: true, id: file.replace(/\.css$/i, ''), themes: listThemes() });
      return true;
    }

    if (pathname === '/api/web/themes/remove' && req.method === 'POST') {
      const body = await readJsonBody(req).catch(() => ({}));
      const id = String(body.id || '').replace(/[^a-zA-Z0-9._-]/g, '');
      if (id) {
        try { fs.unlinkSync(path.join(getThemesDir(), `${id}.css`)); } catch (_) {}
        const st = readThemesState();
        delete st[id];
        writeThemesState(st);
      }
      sendJson(res, 200, { success: true });
      return true;
    }

    if (pathname === '/api/web/mkt-fetch' && req.method === 'GET') {
      const target = parsedUrl.query && parsedUrl.query.url;
      if (!target) {
        sendJson(res, 400, { ok: false, error: 'Missing url' });
        return true;
      }
      try {
        const result = await fetchUrlText(String(target));
        sendJson(res, 200, { ok: result.status >= 200 && result.status < 300, status: result.status, body: result.body });
      } catch (err) {
        sendJson(res, 200, { ok: false, status: 0, error: err && err.message ? err.message : String(err) });
      }
      return true;
    }

    if (pathname === '/api/web/upload-audio' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req, 120 * 1024 * 1024);
        const filename = String(body.name || 'track.mp3').replace(/[^a-zA-Z0-9._\-\u0400-\u04FF ]/g, '_');
        const ext = path.extname(filename).toLowerCase() || '.mp3';
        const dataBase64 = String(body.data || '');
        const buf = Buffer.from(dataBase64, 'base64');
        fs.mkdirSync(platformPaths.LIBRARY_DIR, { recursive: true });
        const id = 'local_' + crypto.randomBytes(6).toString('hex');
        const outPath = path.join(platformPaths.LIBRARY_DIR, `${id}${ext}`);
        fs.writeFileSync(outPath, buf);
        const baseTitle = path.basename(filename, ext).replace(/[_-]+/g, ' ').trim();
        sendJson(res, 200, {
          success: true,
          track: {
            id,
            title: body.title || baseTitle || 'Local Track',
            artist: body.artist || 'Local Audio',
            album: body.album || 'Local Files',
            duration: Number(body.duration) || 0,
            isLocal: true,
            localPath: outPath,
            platform: 'local',
            streamUrl: `/api/web/local-file/${encodeURIComponent(id + ext)}`
          }
        });
      } catch (err) {
        sendJson(res, 500, { success: false, error: err && err.message ? err.message : String(err) });
      }
      return true;
    }

    if (pathname.startsWith('/api/web/local-file/')) {
      const fname = decodeURIComponent(pathname.slice('/api/web/local-file/'.length));
      const full = safeResolve(platformPaths.LIBRARY_DIR, fname);
      if (!full || !fs.existsSync(full)) {
        res.writeHead(404);
        res.end('Not found');
        return true;
      }
      const st = fs.statSync(full);
      const ext = path.extname(full).toLowerCase();
      const mime = MIME_TYPES[ext] || 'audio/mpeg';
      const range = req.headers.range;
      if (range) {
        const m = range.match(/bytes=(\d*)-(\d*)/);
        const start = m && m[1] ? parseInt(m[1], 10) : 0;
        const end = m && m[2] ? Math.min(parseInt(m[2], 10), st.size - 1) : st.size - 1;
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${st.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': mime
        });
        fs.createReadStream(full, { start, end }).pipe(res);
      } else {
        res.writeHead(200, {
          'Accept-Ranges': 'bytes',
          'Content-Length': st.size,
          'Content-Type': mime
        });
        fs.createReadStream(full).pipe(res);
      }
      return true;
    }

    if (pathname === '/api/web/img' && req.method === 'GET') {
      const rawUrl = parsedUrl.query && parsedUrl.query.url ? String(parsedUrl.query.url) : '';
      let parsed;
      try { parsed = new URL(rawUrl); } catch (_) {
        res.writeHead(400);
        res.end('Invalid url');
        return true;
      }
      const allowedHost = /(?:^|\.)(?:googleusercontent\.com|ytimg\.com|ggpht\.com|sndcdn\.com|scdn\.co|mzstatic\.com)$/i.test(parsed.hostname);
      if (!['http:', 'https:'].includes(parsed.protocol) || !allowedHost) {
        res.writeHead(403);
        res.end('Forbidden host');
        return true;
      }
      const fetchImg = (u, redirects = 0) => {
        if (redirects > 4) { res.writeHead(502); return res.end(); }
        let p;
        try { p = new URL(u); } catch (_) { res.writeHead(400); return res.end(); }
        const lib = p.protocol === 'https:' ? https : http;
        const up = lib.get(p, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
          timeout: 12000
        }, (upRes) => {
          if (upRes.statusCode >= 300 && upRes.statusCode < 400 && upRes.headers.location) {
            const next = new URL(upRes.headers.location, p).toString();
            upRes.resume();
            return fetchImg(next, redirects + 1);
          }
          res.writeHead(upRes.statusCode || 200, {
            'Content-Type': upRes.headers['content-type'] || 'image/jpeg',
            'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
            'Access-Control-Allow-Origin': '*'
          });
          upRes.pipe(res);
        });
        up.on('error', () => { if (!res.headersSent) { res.writeHead(502); res.end(); } });
        up.on('timeout', () => { up.destroy(); if (!res.headersSent) { res.writeHead(504); res.end(); } });
      };
      fetchImg(rawUrl);
      return true;
    }

    if (pathname === '/api/web/download-track' && req.method === 'GET') {
      const rawTarget = parsedUrl.query && parsedUrl.query.url ? String(parsedUrl.query.url) : '';
      const rawFilename = parsedUrl.query && parsedUrl.query.filename ? String(parsedUrl.query.filename) : '';
      if (!rawTarget) {
        sendJson(res, 400, { success: false, error: 'Missing url' });
        return true;
      }
      // If url is our own /api/audio-proxy?url=..., unwrap inner target
      let targetUrl = rawTarget;
      try {
        const parsedTarget = new URL(rawTarget, 'http://localhost');
        if (parsedTarget.pathname === '/api/audio-proxy' && parsedTarget.searchParams.get('url')) {
          targetUrl = parsedTarget.searchParams.get('url');
        }
      } catch (_) {}

      const streamDownload = (u, redirects = 0) => {
        if (redirects > 5) {
          if (!res.headersSent) { res.writeHead(502); res.end('Too many redirects'); }
          return;
        }
        let pUrl;
        try { pUrl = new URL(u); } catch (_) {
          if (!res.headersSent) { res.writeHead(400); res.end('Invalid URL'); }
          return;
        }
        if (!['http:', 'https:'].includes(pUrl.protocol)) {
          if (!res.headersSent) { res.writeHead(400); res.end('Invalid protocol'); }
          return;
        }
        const lib = pUrl.protocol === 'https:' ? https : http;
        const upstream = lib.get(pUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            'Accept': '*/*'
          },
          timeout: 30000
        }, (upRes) => {
          if (upRes.statusCode >= 300 && upRes.statusCode < 400 && upRes.headers.location) {
            const next = new URL(upRes.headers.location, pUrl).toString();
            upRes.resume();
            return streamDownload(next, redirects + 1);
          }
          const ct = upRes.headers['content-type'] || 'audio/mp4';
          const outHeaders = {
            'Content-Type': ct,
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=3600'
          };
          if (upRes.headers['content-length']) {
            outHeaders['Content-Length'] = upRes.headers['content-length'];
          }
          if (rawFilename) {
            const asciiSafe = rawFilename.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '');
            outHeaders['Content-Disposition'] = `attachment; filename="${asciiSafe}"; filename*=UTF-8''${encodeURIComponent(rawFilename)}`;
          }
          res.writeHead(upRes.statusCode || 200, outHeaders);
          upRes.pipe(res);
        });
        upstream.on('error', () => {
          if (!res.headersSent) { res.writeHead(502); res.end('Upstream error'); }
        });
        upstream.on('timeout', () => {
          upstream.destroy();
          if (!res.headersSent) { res.writeHead(504); res.end('Upstream timeout'); }
        });
      };

      streamDownload(targetUrl);
      return true;
    }

    if (pathname === '/api/web/diagnostics' && req.method === 'GET') {
      sendJson(res, 200, {
        version: getAppVersion(),
        mode: 'web-browser-port',
        platform: process.platform,
        nodeVersion: process.version,
        dataDir: platformPaths.DATA_DIR,
        lanIps: getLanAddresses(),
        port: ctx.activePort
      });
      return true;
    }

    if (pathname === '/api/web/log-error' && req.method === 'POST') {
      await readJsonBody(req).catch(() => {});
      sendJson(res, 200, { ok: true });
      return true;
    }

    sendJson(res, 404, { success: false, error: 'Unknown web api route' });
    return true;
  }

  // 3. Do not intercept Riff's own /api/* routes
  if (pathname.startsWith('/api/')) {
    return false;
  }

  // 4. Root / index.html -> injected browser port HTML
  if (pathname === '/' || pathname === '/index.html' || pathname === '/src/renderer/index.html') {
    try {
      const html = buildInjectedIndexHtml(ctx);
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache'
      });
      res.end(html);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Failed to render index.html: ' + (err && err.message));
    }
    return true;
  }

  // 5. Static asset routing
  let targetFile = null;
  if (pathname.startsWith('/web/')) {
    targetFile = safeResolve(WEB_DIR, pathname.slice('/web/'.length));
  } else if (pathname.startsWith('/assets/')) {
    targetFile = safeResolve(ASSETS_DIR, pathname.slice('/assets/'.length));
  } else if (pathname.startsWith('/node_modules/')) {
    targetFile = safeResolve(NODE_MODULES_DIR, pathname.slice('/node_modules/'.length));
  } else if (pathname.startsWith('/vendor/')) {
    targetFile = safeResolve(VENDOR_DIR, pathname.slice('/vendor/'.length));
  } else if (pathname.startsWith('/src/renderer/')) {
    targetFile = safeResolve(RENDERER_DIR, pathname.slice('/src/renderer/'.length));
  } else {
    targetFile = safeResolve(RENDERER_DIR, pathname.replace(/^\/+/, ''));
  }

  if (targetFile && fs.existsSync(targetFile) && fs.statSync(targetFile).isFile()) {
    serveStaticFile(req, res, targetFile);
    return true;
  }

  return false;
}

module.exports = { handleWebRequest, getLanAddresses };
