'use strict';

(() => {
  const cfg = window.__RIFF_WEB_CONFIG__ || {
    isWebPort: true,
    serverToken: '',
    serverPort: Number(window.location.port) || 3000,
    version: '0.8.2',
    platform: 'web',
    lanIps: []
  };

  const ORIGIN = window.location.origin;
  const LOCAL_API_RE = /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(\/.*)?$/i;
  const BLOCKED_IMG_HOST_RE = /^https?:\/\/[^/]*(?:googleusercontent\.com|ytimg\.com|ggpht\.com)\//i;

  function rewriteLocalUrl(input) {
    if (typeof input !== 'string') return input;
    const m = input.match(LOCAL_API_RE);
    if (!m) return input;
    return ORIGIN + (m[1] || '/');
  }

  function rewriteImageUrl(input) {
    if (typeof input !== 'string') return input;
    const localRewritten = rewriteLocalUrl(input);
    if (BLOCKED_IMG_HOST_RE.test(localRewritten)) {
      return `${ORIGIN}/api/web/img?url=${encodeURIComponent(localRewritten)}`;
    }
    return localRewritten;
  }

  function isSameOriginApi(urlStr) {
    if (typeof urlStr !== 'string') return false;
    return urlStr.startsWith('/api/') || urlStr.startsWith(ORIGIN + '/api/');
  }

  // 1. Patch fetch() to rewrite 127.0.0.1 -> current origin, inject x-riff-token,
  //    and intercept /api/stream-info for instant browser audio caching!
  const nativeFetch = window.fetch.bind(window);
  window.fetch = function patchedFetch(input, init) {
    let url = input;
    let nextInit = init ? Object.assign({}, init) : undefined;

    if (typeof input === 'string') {
      url = rewriteLocalUrl(input);
    } else if (input instanceof URL) {
      url = rewriteLocalUrl(input.toString());
    } else if (input && typeof input === 'object' && typeof input.url === 'string') {
      const rewritten = rewriteLocalUrl(input.url);
      if (rewritten !== input.url) {
        url = new Request(rewritten, input);
      }
    }

    const finalUrl = typeof url === 'string' ? url : (url && url.url ? url.url : '');
    if (cfg.serverToken && isSameOriginApi(finalUrl)) {
      const headers = new Headers((nextInit && nextInit.headers) || (url instanceof Request ? url.headers : undefined));
      if (!headers.has('x-riff-token')) {
        headers.set('x-riff-token', cfg.serverToken);
      }
      nextInit = Object.assign({}, nextInit, { headers });
    }

    // Intercept /api/stream-info for instant offline/browser audio cache
    const audioCache = window.RiffAudioCache;
    if (audioCache && finalUrl.includes('/api/stream-info')) {
      try {
        const parsed = new URL(finalUrl, ORIGIN);
        const sp = parsed.searchParams;
        const nocache = sp.get('nocache') === '1' || sp.has('bust');
        const isPrefetch = sp.get('prefetch') === '1';
        const trackInfo = {
          id: sp.get('id') || '',
          platform: sp.get('platform') || 'ytmusic',
          title: sp.get('title') || '',
          artist: sp.get('artist') || '',
          thumbnail: sp.get('thumbnail') || '',
          duration: Number(sp.get('duration')) || 0,
          url: sp.get('url') || ''
        };
        const cacheKey = audioCache.makeTrackKey(trackInfo);

        if (!nocache && cacheKey && audioCache.isCached(cacheKey)) {
          return audioCache.getCachedStreamUrl(cacheKey).then((blobUrl) => {
            if (blobUrl) {
              return new Response(JSON.stringify({
                success: true,
                streamUrl: blobUrl,
                isHls: false,
                cached: true,
                fromBrowserCache: true
              }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
              });
            }
            return nativeFetch(url, nextInit);
          });
        }

        // Cache miss -> fetch normally, then auto-cache in background
        return nativeFetch(url, nextInit).then((resp) => {
          if (resp && resp.ok && !isPrefetch && cacheKey && audioCache.isAutoCacheEnabled()) {
            resp.clone().json().then((data) => {
              if (data && data.success && data.streamUrl && !data.isHls) {
                const resolvedStream = rewriteLocalUrl(String(data.streamUrl));
                audioCache.cacheStreamFromUrl(trackInfo, resolvedStream, { silent: true });
              }
            }).catch(() => {});
          }
          return resp;
        });
      } catch (_) {}
    }

    return nativeFetch(url, nextInit);
  };

  // 2. Patch XMLHttpRequest.prototype.open & send
  const nativeXhrOpen = XMLHttpRequest.prototype.open;
  const nativeXhrSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function patchedOpen(method, url, async, user, password) {
    const rewritten = rewriteLocalUrl(typeof url === 'string' ? url : String(url || ''));
    this.__riffUrl = rewritten;
    return nativeXhrOpen.call(this, method, rewritten, async !== undefined ? async : true, user, password);
  };
  XMLHttpRequest.prototype.send = function patchedSend(body) {
    try {
      if (cfg.serverToken && isSameOriginApi(this.__riffUrl)) {
        this.setRequestHeader('x-riff-token', cfg.serverToken);
      }
    } catch (_) {}
    return nativeXhrSend.call(this, body);
  };

  // 3. Patch EventSource
  if (typeof window.EventSource === 'function') {
    const NativeEventSource = window.EventSource;
    window.EventSource = function PatchedEventSource(url, config) {
      return new NativeEventSource(rewriteLocalUrl(String(url || '')), config);
    };
    window.EventSource.prototype = NativeEventSource.prototype;
    Object.assign(window.EventSource, NativeEventSource);
  }

  // 4. Patch HTMLMediaElement.src, HTMLImageElement.src, HTMLSourceElement.src, and setAttribute
  function patchSrcProperty(proto, rewriter) {
    if (!proto) return;
    const desc = Object.getOwnPropertyDescriptor(proto, 'src');
    if (!desc || !desc.set || !desc.get) return;
    Object.defineProperty(proto, 'src', {
      configurable: true,
      enumerable: desc.enumerable,
      get() {
        return desc.get.call(this);
      },
      set(val) {
        return desc.set.call(this, typeof val === 'string' ? rewriter(val) : val);
      }
    });
  }
  try { patchSrcProperty(HTMLMediaElement.prototype, rewriteLocalUrl); } catch (_) {}
  try { patchSrcProperty(HTMLImageElement.prototype, rewriteImageUrl); } catch (_) {}
  try { patchSrcProperty(HTMLSourceElement.prototype, rewriteLocalUrl); } catch (_) {}

  const nativeSetAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function patchedSetAttribute(name, value) {
    if (typeof name === 'string' && name.toLowerCase() === 'src' && typeof value === 'string') {
      value = this.tagName === 'IMG' ? rewriteImageUrl(value) : rewriteLocalUrl(value);
    }
    return nativeSetAttribute.call(this, name, value);
  };

  // Helper: pick browser files
  function pickBrowserFiles({ accept = '*/*', multiple = false } = {}) {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept;
      input.multiple = !!multiple;
      input.style.display = 'none';
      document.body.appendChild(input);
      let settled = false;
      const done = (files) => {
        if (settled) return;
        settled = true;
        try { input.remove(); } catch (_) {}
        resolve(files || []);
      };
      input.addEventListener('change', () => done(Array.from(input.files || [])));
      input.addEventListener('cancel', () => done([]));
      window.addEventListener('focus', () => setTimeout(() => {
        if (!settled && (!input.files || input.files.length === 0)) done([]);
      }, 400), { once: true });
      input.click();
    });
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(reader.error || new Error('File read failed'));
      reader.readAsDataURL(file);
    });
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('File read failed'));
      reader.readAsDataURL(file);
    });
  }

  function downloadJsonFile(filename, data) {
    try {
      const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
      const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try { a.remove(); } catch (_) {}
        URL.revokeObjectURL(url);
      }, 200);
      return true;
    } catch (_) {
      return false;
    }
  }

  // Apply custom CSS themes from server
  async function syncCustomThemeStyles(themes) {
    try {
      const list = Array.isArray(themes) ? themes : await fetch('/api/web/themes').then((r) => r.json());
      document.querySelectorAll('style[data-riff-web-theme]').forEach((el) => el.remove());
      for (const t of list || []) {
        if (t && t.enabled && t.css) {
          const style = document.createElement('style');
          style.setAttribute('data-riff-web-theme', t.id);
          style.textContent = t.css;
          document.head.appendChild(style);
        }
      }
    } catch (_) {}
  }

  // Mark document as web browser port
  document.documentElement.classList.add('riff-web-port');
  const clearZoomOnMobile = () => {
    if (window.innerWidth <= 900) {
      document.documentElement.style.zoom = '';
      if (document.body) document.body.style.zoom = '';
    }
  };
  window.addEventListener('resize', clearZoomOnMobile);
  window.addEventListener('DOMContentLoaded', () => {
    document.body.classList.add('riff-web-mode');
    clearZoomOnMobile();
    syncCustomThemeStyles();
  });

  const noop = () => {};
  const resolvedPort = Number(window.location.port) || (window.location.protocol === 'https:' ? 443 : 80);

  window.electronAPI = {
    isWebPort: true,
    serverToken: cfg.serverToken || '',
    isWindows: false,
    platform: cfg.platform || 'linux',

    minimizeWindow: noop,
    maximizeWindow: noop,
    closeWindow: noop,
    setWindowButtonsVisible: noop,
    setTrayOnClose: noop,
    restartApp: () => window.location.reload(),

    getServerPort: async () => resolvedPort,
    setAppProxy: async () => ({ success: true }),
    getGpuCompositing: async () => 'enabled',
    getAppVersion: async () => cfg.version || '0.8.2',

    onWindowVisibility: (callback) => {
      if (typeof callback !== 'function') return;
      document.addEventListener('visibilitychange', () => {
        callback(!document.hidden);
      });
    },

    setZoomFactor: (factor) => {
      if (window.innerWidth <= 900) {
        document.documentElement.style.zoom = '';
        if (document.body) document.body.style.zoom = '';
        return;
      }
      const clamped = Math.max(0.7, Math.min(1.5, Number(factor) || 1));
      document.documentElement.style.zoom = String(clamped);
    },
    getZoomFactor: () => {
      const z = parseFloat(document.documentElement.style.zoom);
      return Number.isFinite(z) && z > 0 ? z : 1.0;
    },
    clearWebFrameCache: noop,

    pickMedia: async () => {
      const files = await pickBrowserFiles({ accept: 'image/*', multiple: false });
      if (!files.length) return null;
      return fileToDataUrl(files[0]);
    },

    importAudioFiles: async () => {
      const files = await pickBrowserFiles({ accept: 'audio/*,.flac,.mp3,.wav,.ogg,.m4a,.opus', multiple: true });
      const uploaded = [];
      for (const file of files) {
        try {
          const data = await fileToBase64(file);
          const resp = await fetch('/api/web/upload-audio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: file.name, data })
          }).then((r) => r.json());
          if (resp && resp.success && resp.track) {
            uploaded.push(resp.track);
          }
        } catch (_) {}
      }
      return uploaded;
    },
    pickLocalFiles: async () => window.electronAPI.importAudioFiles(),
    pickLocalFolder: async () => window.electronAPI.importAudioFiles(),
    rescanLocalMetadata: async () => [],

    // Discord RPC (not applicable in browser)
    discordRpcUpdate: noop,
    discordRpcClear: noop,
    discordRpcSetEnabled: noop,
    discordRpcGetEnabled: async () => false,
    discordRpcGetConnected: async () => false,
    discordRpcReconnect: async () => false,

    // Cache management (combines server cache + persistent browser audio cache)
    getCacheSize: async () => {
      const serverStats = await fetch('/api/web/cache-size').then((r) => r.json()).catch(() => ({ audio: 0, web: 0, tracks: 0, covers: 0, other: 0, extra: 0, localData: 0 }));
      const browserBytes = window.RiffAudioCache ? window.RiffAudioCache.getTotalCachedBytes() : 0;
      return Object.assign({}, serverStats, {
        audio: (serverStats.audio || 0) + browserBytes,
        tracks: (serverStats.tracks || 0) + browserBytes
      });
    },
    clearCache: async () => {
      if (window.RiffAudioCache) {
        await window.RiffAudioCache.clearAllCachedTracks().catch(() => {});
      }
      return fetch('/api/web/clear-cache', { method: 'POST' }).then((r) => r.json()).then((d) => !!d.success).catch(() => true);
    },
    getCacheLimit: async () => fetch('/api/web/cache-limit').then((r) => r.json()).catch(() => ({ success: true, limitGb: 5 })),
    setCacheLimit: async (limitGb) => fetch('/api/web/cache-limit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ limitGb })
    }).then((r) => r.json()).catch(() => ({ success: true, limitGb })),

    getDataDir: async () => 'Server storage',
    pickDataDir: async () => null,
    setDataDir: async () => ({ success: false }),
    getDownloadDir: async () => 'Browser downloads',
    pickDownloadDir: async () => null,
    setDownloadDir: async () => ({ success: false }),
    resetDownloadDir: async () => ({ success: false }),

    // Updates (managed on host)
    checkForUpdates: async () => ({ available: false }),
    updateAction: noop,
    installUpdateNow: noop,
    onUpdateAvailable: noop,
    onUpdateDownloaded: noop,
    onUpdateProgress: noop,
    onUpdateReady: noop,
    onUpdateError: noop,
    onUpdateNotAvailable: noop,

    getMultiInstance: async () => false,
    setMultiInstance: noop,
    getGlobalShortcuts: async () => false,
    setGlobalShortcuts: noop,
    getAutoMiniOnMinimize: async () => false,
    setAutoMiniOnMinimize: noop,
    onMiniWindowState: noop,
    onMediaCommand: noop,
    onMediaControl: noop,
    toggleMiniWindow: async () => false,
    setMiniLyrics: async () => false,
    setMediaKeys: noop,
    mediaKeysActive: noop,
    welcomeFinish: noop,
    onWelcomeResult: noop,
    getLauncherInfo: async () => ({ supported: false, installed: false }),
    installLauncher: async () => ({ success: false }),

    // Themes
    listThemes: async () => fetch('/api/web/themes').then((r) => r.json()).catch(() => []),
    importThemes: async () => {
      const files = await pickBrowserFiles({ accept: '.css,text/css', multiple: true });
      for (const f of files) {
        const css = await f.text();
        await fetch('/api/web/themes/install', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: f.name, css })
        });
      }
      const list = await window.electronAPI.listThemes();
      syncCustomThemeStyles(list);
      return list;
    },
    setThemeEnabled: (id, on) => {
      fetch('/api/web/themes/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, enabled: !!on })
      }).then((r) => r.json()).then((d) => syncCustomThemeStyles(d.themes)).catch(() => {});
    },
    disableAllThemes: () => {
      fetch('/api/web/themes/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ disableAll: true })
      }).then((r) => r.json()).then((d) => syncCustomThemeStyles(d.themes)).catch(() => {});
    },
    removeTheme: (id) => {
      fetch('/api/web/themes/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      }).then(() => syncCustomThemeStyles()).catch(() => {});
    },
    installThemeRaw: async (payload) => {
      const resp = await fetch('/api/web/themes/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {})
      }).then((r) => r.json());
      if (resp && resp.themes) syncCustomThemeStyles(resp.themes);
      return resp;
    },

    // Plugins (safe browser stubs)
    listPlugins: async () => [],
    setPluginEnabled: noop,
    disableAllPlugins: noop,
    openPluginsFolder: noop,
    removePlugin: noop,
    importPlugins: async () => [],
    installPluginRaw: async () => ({ success: false }),

    mktFetch: async (url) => fetch('/api/web/mkt-fetch?url=' + encodeURIComponent(String(url || ''))).then((r) => r.json()).catch(() => ({ ok: false, status: 0, body: '' })),
    getAppCss: async () => fetch('/api/web/app-css').then((r) => r.text()).catch(() => ''),
    openExternal: (u) => {
      if (typeof u === 'string' && /^https?:\/\//i.test(u)) {
        window.open(u, '_blank', 'noopener,noreferrer');
      }
    },
    logError: (level, message, stack) => {
      try {
        fetch('/api/web/log-error', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ level, message, stack })
        }).catch(() => {});
      } catch (_) {}
    },
    openLogsFolder: noop,
    getDiagnostics: async () => fetch('/api/web/diagnostics').then((r) => r.json()).catch(() => ({})),
    getAudioOutputInfo: async () => ({ device: 'Browser Audio Output', sampleRate: 48000 }),

    // Auth stubs
    googleLogin: async () => ({ success: false, error: 'Desktop only' }),
    googleLogout: async () => ({ success: true }),
    googleAuthStatus: async () => ({ loggedIn: false }),
    googleAccountInfo: async () => null,
    googleImportLibrary: async () => ({ success: false }),
    youtubePlaybackLogin: async () => ({ success: false }),
    youtubePlaybackLogout: async () => ({ success: true }),
    youtubePlaybackStatus: async () => ({ loggedIn: false }),
    onYoutubePlaybackAuth: noop,

    // Export / Import
    savePlaylistsJson: async (payload) => {
      const ok = downloadJsonFile('riff-playlists.json', payload);
      return { success: ok };
    },
    showPlaylistContextMenu: async () => null,
    accountExport: async (payload) => {
      const ok = downloadJsonFile('riff-backup.json', payload);
      return { success: ok };
    },
    accountImport: async () => {
      const files = await pickBrowserFiles({ accept: '.json,application/json', multiple: false });
      if (!files.length) return { canceled: true };
      try {
        const text = await files[0].text();
        return { success: true, data: JSON.parse(text) };
      } catch (e) {
        return { success: false, error: e.message };
      }
    },

    // Storage (IndexedDB handled by storage-shim.js)
    readLegacyStorageJson: async () => null,
    storageInitSync: () => null,
    storageSaveBatch: noop,
    storageSaveSync: () => true,
    readCacheFile: async () => null,
    writeCacheFile: noop,

    // Syllable-synced lyrics parser (@braccato/parsers on server)
    parseBraccatoLyrics: async (payload) => {
      try {
        return await fetch('/api/web/braccato-parse-lyrics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload || {})
        }).then((r) => r.json());
      } catch (error) {
        return { success: false, format: 'plain', lyrics: [], songwriters: [], error: String(error) };
      }
    },

    // LAN sync info
    lanSync: {
      getInfo: async () => ({
        ip: (cfg.lanIps && cfg.lanIps[0] && cfg.lanIps[0].address) || window.location.hostname,
        port: resolvedPort,
        name: 'Riff Web'
      }),
      scanDevices: async () => [],
      connectIp: async () => ({ success: false }),
      handoffToDevice: async () => ({ success: false }),
      pullFromDevice: async () => ({ success: false }),
      mergeWithDevice: async () => ({ success: false }),
      updatePlaybackState: noop,
      replyState: noop,
      replyMerge: noop,
      onRemoteHandoff: noop,
      onMergeRequest: noop,
      onStateRequest: noop
    }
  };
})();
