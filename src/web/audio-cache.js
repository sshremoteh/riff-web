'use strict';

(() => {
  const CACHE_NAME = 'riff-audio-cache-v1';
  const META_KEY = 'riff_web_audio_cache_meta_v1';
  const AUTO_CACHE_KEY = 'riff_web_auto_cache_enabled';

  const activeBlobUrls = new Map();
  const inflightCaches = new Map();
  const listeners = new Set();

  function emitChange() {
    listeners.forEach((fn) => {
      try { fn(); } catch (_) {}
    });
    window.dispatchEvent(new CustomEvent('riff-audio-cache-change'));
  }

  function readMetaMap() {
    try {
      const raw = window.localStorage.getItem(META_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeMetaMap(map) {
    try {
      window.localStorage.setItem(META_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function isAutoCacheEnabled() {
    try {
      const v = window.localStorage.getItem(AUTO_CACHE_KEY);
      return v === null ? true : v === '1' || v === 'true';
    } catch (_) {
      return true;
    }
  }

  function setAutoCacheEnabled(enabled) {
    try {
      window.localStorage.setItem(AUTO_CACHE_KEY, enabled ? '1' : '0');
    } catch (_) {}
    emitChange();
  }

  function normalizeKeyPart(s) {
    return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 120);
  }

  function makeTrackKey(info) {
    if (!info) return '';
    const id = String(info.id || '').trim();
    const plat = normalizeKeyPart(info.platform || 'ytmusic');
    if (id && id !== 'undefined' && id !== 'null') {
      return `${plat}:${id}`;
    }
    const title = normalizeKeyPart(info.title);
    const artist = normalizeKeyPart(info.artist);
    if (title) return `ta:${title}::${artist}`;
    return '';
  }

  function cacheUrlForKey(key) {
    return `${window.location.origin}/__riff_audio_cache__/${encodeURIComponent(key)}`;
  }

  function guessExtFromMime(mime) {
    const m = String(mime || '').toLowerCase();
    if (m.includes('mpeg') || m.includes('mp3')) return 'mp3';
    if (m.includes('mp4') || m.includes('m4a') || m.includes('aac')) return 'm4a';
    if (m.includes('webm')) return 'webm';
    if (m.includes('ogg') || m.includes('opus')) return 'ogg';
    if (m.includes('flac')) return 'flac';
    if (m.includes('wav')) return 'wav';
    return 'm4a';
  }

  function sanitizeFilename(name) {
    return String(name || 'track')
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120) || 'track';
  }

  async function openAudioCache() {
    if (!('caches' in window)) return null;
    return window.caches.open(CACHE_NAME);
  }

  function isCached(infoOrKey) {
    const key = typeof infoOrKey === 'string' ? infoOrKey : makeTrackKey(infoOrKey);
    if (!key) return false;
    const meta = readMetaMap();
    return !!meta[key];
  }

  function listCachedTracks() {
    const meta = readMetaMap();
    return Object.keys(meta)
      .map((key) => Object.assign({ cacheKey: key }, meta[key]))
      .sort((a, b) => (b.cachedAt || 0) - (a.cachedAt || 0));
  }

  function getTotalCachedBytes() {
    const meta = readMetaMap();
    let total = 0;
    for (const k of Object.keys(meta)) {
      total += Number(meta[k] && meta[k].size) || 0;
    }
    return total;
  }

  async function getCachedBlob(infoOrKey) {
    const key = typeof infoOrKey === 'string' ? infoOrKey : makeTrackKey(infoOrKey);
    if (!key) return null;
    const cache = await openAudioCache();
    if (!cache) return null;
    const resp = await cache.match(cacheUrlForKey(key));
    if (!resp) {
      const meta = readMetaMap();
      if (meta[key]) {
        delete meta[key];
        writeMetaMap(meta);
        emitChange();
      }
      return null;
    }
    return resp.blob();
  }

  async function getCachedStreamUrl(infoOrKey) {
    const key = typeof infoOrKey === 'string' ? infoOrKey : makeTrackKey(infoOrKey);
    if (!key) return null;
    if (activeBlobUrls.has(key)) {
      return activeBlobUrls.get(key);
    }
    const blob = await getCachedBlob(key);
    if (!blob || blob.size === 0) return null;
    const blobUrl = URL.createObjectURL(blob);
    activeBlobUrls.set(key, blobUrl);
    return blobUrl;
  }

  async function cacheStreamFromUrl(trackInfo, streamUrl, { silent = false } = {}) {
    const key = makeTrackKey(trackInfo);
    if (!key || !streamUrl) return false;
    if (streamUrl.startsWith('blob:')) return isCached(key);
    if (inflightCaches.has(key)) return inflightCaches.get(key);

    const task = (async () => {
      try {
        const cache = await openAudioCache();
        if (!cache) return false;

        // Use same-origin proxy if external URL
        let fetchTarget = streamUrl;
        if (/^https?:\/\//i.test(streamUrl) && !streamUrl.startsWith(window.location.origin)) {
          fetchTarget = `${window.location.origin}/api/web/download-track?url=${encodeURIComponent(streamUrl)}`;
        }

        const resp = await fetch(fetchTarget);
        if (!resp.ok) return false;

        const contentType = resp.headers.get('content-type') || 'audio/mp4';
        if (contentType.includes('text/html') || contentType.includes('application/json') || contentType.includes('mpegurl')) {
          return false;
        }

        const blob = await resp.blob();
        if (!blob || blob.size < 4096) return false;

        const headers = new Headers({
          'Content-Type': blob.type || contentType,
          'Content-Length': String(blob.size)
        });
        await cache.put(cacheUrlForKey(key), new Response(blob, { status: 200, headers }));

        const meta = readMetaMap();
        meta[key] = {
          id: trackInfo.id || '',
          platform: trackInfo.platform || 'ytmusic',
          title: trackInfo.title || 'Unknown Track',
          artist: trackInfo.artist || 'Unknown Artist',
          thumbnail: trackInfo.thumbnail || trackInfo.localThumbnail || '',
          duration: Number(trackInfo.duration) || 0,
          url: trackInfo.url || '',
          mime: blob.type || contentType,
          ext: guessExtFromMime(blob.type || contentType),
          size: blob.size,
          cachedAt: Date.now()
        };
        writeMetaMap(meta);
        emitChange();
        return true;
      } catch (err) {
        if (!silent) console.warn('[RiffAudioCache] cache failed:', err);
        return false;
      } finally {
        inflightCaches.delete(key);
      }
    })();

    inflightCaches.set(key, task);
    return task;
  }

  async function removeCachedTrack(infoOrKey) {
    const key = typeof infoOrKey === 'string' ? infoOrKey : makeTrackKey(infoOrKey);
    if (!key) return false;
    try {
      const cache = await openAudioCache();
      if (cache) await cache.delete(cacheUrlForKey(key));
    } catch (_) {}
    if (activeBlobUrls.has(key)) {
      try { URL.revokeObjectURL(activeBlobUrls.get(key)); } catch (_) {}
      activeBlobUrls.delete(key);
    }
    const meta = readMetaMap();
    delete meta[key];
    writeMetaMap(meta);
    emitChange();
    return true;
  }

  async function clearAllCachedTracks() {
    try {
      if ('caches' in window) await window.caches.delete(CACHE_NAME);
    } catch (_) {}
    for (const u of activeBlobUrls.values()) {
      try { URL.revokeObjectURL(u); } catch (_) {}
    }
    activeBlobUrls.clear();
    writeMetaMap({});
    emitChange();
    return true;
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try { a.remove(); } catch (_) {}
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function getCurrentTrackInfo() {
    const st = window.state;
    if (st && st.currentTrack) return st.currentTrack;
    const title = (document.getElementById('playbar-title') || {}).textContent || '';
    const artist = (document.getElementById('playbar-artist') || {}).textContent || '';
    if (!title || title === 'No track playing') return null;
    return { title: title.trim(), artist: artist.trim(), platform: (st && st.platform) || 'ytmusic' };
  }

  async function resolveStreamUrlForTrack(track) {
    const audioEl = document.getElementById('native-audio');
    const cur = getCurrentTrackInfo();
    if (
      audioEl &&
      audioEl.src &&
      !audioEl.src.startsWith('blob:') &&
      cur &&
      makeTrackKey(cur) === makeTrackKey(track)
    ) {
      return audioEl.src;
    }

    const q = new URLSearchParams({
      id: track.id || '',
      url: track.url || '',
      platform: track.platform || 'ytmusic',
      title: track.title || '',
      artist: track.artist || '',
      duration: String(track.duration || 0),
      quality: 'high'
    });
    const resp = await fetch(`/api/stream-info?${q.toString()}&nocache=1`).then((r) => r.json());
    if (resp && resp.success && resp.streamUrl) return resp.streamUrl;
    throw new Error((resp && resp.error) || 'Could not resolve audio stream');
  }

  async function cacheTrackNow(track) {
    const target = track || getCurrentTrackInfo();
    if (!target) return { success: false, error: 'No track selected' };
    const key = makeTrackKey(target);
    if (isCached(key)) return { success: true, alreadyCached: true };

    try {
      const streamUrl = await resolveStreamUrlForTrack(target);
      const ok = await cacheStreamFromUrl(target, streamUrl, { silent: false });
      return { success: ok };
    } catch (err) {
      return { success: false, error: err && err.message ? err.message : String(err) };
    }
  }

  async function downloadTrack(track) {
    const target = track || getCurrentTrackInfo();
    if (!target) return { success: false, error: 'No track selected' };

    const key = makeTrackKey(target);
    const baseName = sanitizeFilename(
      target.artist ? `${target.artist} - ${target.title}` : (target.title || 'track')
    );

    // 1. Instant download from browser cache if already cached
    const cachedBlob = await getCachedBlob(key);
    if (cachedBlob && cachedBlob.size > 0) {
      const ext = guessExtFromMime(cachedBlob.type);
      triggerBlobDownload(cachedBlob, `${baseName}.${ext}`);
      return { success: true, fromCache: true };
    }

    // 2. Otherwise resolve stream, cache it AND download it
    try {
      const streamUrl = await resolveStreamUrlForTrack(target);
      const ok = await cacheStreamFromUrl(target, streamUrl, { silent: false });
      if (ok) {
        const blob = await getCachedBlob(key);
        if (blob && blob.size > 0) {
          const ext = guessExtFromMime(blob.type);
          triggerBlobDownload(blob, `${baseName}.${ext}`);
          return { success: true, cachedNow: true };
        }
      }

      // Fallback: direct server attachment download (for HLS or large files)
      const dlUrl = `${window.location.origin}/api/web/download-track?url=${encodeURIComponent(streamUrl)}&filename=${encodeURIComponent(baseName + '.m4a')}`;
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `${baseName}.m4a`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { try { a.remove(); } catch (_) {} }, 1000);
      return { success: true, fallback: true };
    } catch (err) {
      return { success: false, error: err && err.message ? err.message : String(err) };
    }
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  window.RiffAudioCache = {
    makeTrackKey,
    isCached,
    isAutoCacheEnabled,
    setAutoCacheEnabled,
    listCachedTracks,
    getTotalCachedBytes,
    getCachedBlob,
    getCachedStreamUrl,
    cacheStreamFromUrl,
    cacheTrackNow,
    downloadTrack,
    removeCachedTrack,
    clearAllCachedTracks,
    getCurrentTrackInfo,
    formatBytes,
    onChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }
  };
})();
