'use strict';

(() => {
  const ICONS = {
    download: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    cache: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>'
  };

  function initWebDesktopTools() {
    if (document.getElementById('btn-web-download')) return;

    let toastTimer = null;
    function showToast(msg) {
      let el = document.getElementById('riff-web-toast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'riff-web-toast';
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
    }

    const playbarLeft = document.querySelector('.playbar-left');
    if (playbarLeft) {
      const dlBtn = document.createElement('button');
      dlBtn.type = 'button';
      dlBtn.id = 'btn-web-download';
      dlBtn.className = 'btn-icon-pill riff-web-playbar-btn';
      dlBtn.title = 'Download track';
      dlBtn.setAttribute('aria-label', 'Download track');
      dlBtn.innerHTML = ICONS.download;

      const cacheBtn = document.createElement('button');
      cacheBtn.type = 'button';
      cacheBtn.id = 'btn-web-cache';
      cacheBtn.className = 'btn-icon-pill riff-web-playbar-btn';
      cacheBtn.title = 'Offline cache manager';
      cacheBtn.setAttribute('aria-label', 'Offline cache manager');
      cacheBtn.innerHTML = ICONS.cache;

      playbarLeft.appendChild(dlBtn);
      playbarLeft.appendChild(cacheBtn);

      dlBtn.addEventListener('click', () => handleDownloadCurrent(dlBtn));
      cacheBtn.addEventListener('click', () => openCacheDrawer());
    }

    const drawerBackdrop = document.createElement('div');
    drawerBackdrop.id = 'riff-cache-drawer-backdrop';
    drawerBackdrop.innerHTML = `
      <div class="riff-cache-sheet" role="dialog" aria-label="Offline Audio Cache">
        <div class="riff-cache-header">
          <div class="riff-cache-title-group">
            <div class="riff-cache-title">Offline Audio Cache</div>
            <div class="riff-cache-sub" id="riff-cache-summary">0 tracks · 0 B</div>
          </div>
          <button type="button" class="riff-cache-close" id="riff-cache-close" aria-label="Close">✕</button>
        </div>
        <div class="riff-cache-controls">
          <label class="riff-cache-toggle-label">
            <input type="checkbox" id="riff-auto-cache-toggle" checked>
            <span>Auto-cache on play</span>
          </label>
          <div class="riff-cache-bar-actions">
            <button type="button" class="riff-cache-pill-btn primary" id="riff-cache-save-cur">Cache current</button>
            <button type="button" class="riff-cache-pill-btn danger" id="riff-cache-clear-all">Clear</button>
          </div>
        </div>
        <div class="riff-cache-list" id="riff-cache-list"></div>
      </div>
    `;
    document.body.appendChild(drawerBackdrop);

    function openCacheDrawer() {
      renderCacheDrawer();
      drawerBackdrop.classList.add('open');
    }

    function closeCacheDrawer() {
      drawerBackdrop.classList.remove('open');
    }

    drawerBackdrop.addEventListener('click', (e) => {
      if (e.target === drawerBackdrop) closeCacheDrawer();
    });
    document.getElementById('riff-cache-close').addEventListener('click', closeCacheDrawer);

    const autoCacheToggle = document.getElementById('riff-auto-cache-toggle');
    if (autoCacheToggle && window.RiffAudioCache) {
      autoCacheToggle.checked = window.RiffAudioCache.isAutoCacheEnabled();
      autoCacheToggle.addEventListener('change', () => {
        window.RiffAudioCache.setAutoCacheEnabled(autoCacheToggle.checked);
        showToast(autoCacheToggle.checked ? 'Auto-cache enabled' : 'Auto-cache paused');
      });
    }

    document.getElementById('riff-cache-save-cur').addEventListener('click', async () => {
      if (!window.RiffAudioCache) return;
      const btn = document.getElementById('riff-cache-save-cur');
      btn.disabled = true;
      btn.textContent = 'Caching...';
      const res = await window.RiffAudioCache.cacheTrackNow();
      btn.disabled = false;
      btn.textContent = 'Cache current';
      if (res && res.success) {
        showToast(res.alreadyCached ? 'Already in cache' : 'Saved to offline cache');
        renderCacheDrawer();
        syncCacheButton();
      } else {
        showToast((res && res.error) || 'No track playing');
      }
    });

    document.getElementById('riff-cache-clear-all').addEventListener('click', async () => {
      if (!window.RiffAudioCache) return;
      await window.RiffAudioCache.clearAllCachedTracks();
      renderCacheDrawer();
      syncCacheButton();
      showToast('Offline audio cache cleared');
    });

    function renderCacheDrawer() {
      const cacheApi = window.RiffAudioCache;
      const listEl = document.getElementById('riff-cache-list');
      const sumEl = document.getElementById('riff-cache-summary');
      if (!cacheApi || !listEl || !sumEl) return;

      const tracks = cacheApi.listCachedTracks();
      const totalBytes = cacheApi.getTotalCachedBytes();
      sumEl.textContent = `${tracks.length} ${tracks.length === 1 ? 'track' : 'tracks'} · ${cacheApi.formatBytes(totalBytes)}`;

      if (!tracks.length) {
        listEl.innerHTML = '<div class="riff-cache-empty">No cached tracks yet.<br>Play any track with Auto-cache on, or click "Cache current" so it plays instantly without reloading.</div>';
        return;
      }

      listEl.innerHTML = '';
      tracks.forEach((tr) => {
        const row = document.createElement('div');
        row.className = 'riff-cache-row';
        const thumb = tr.thumbnail || '/assets/icon-512x512.png';
        row.innerHTML = `
          <img src="${thumb.replace(/"/g, '&quot;')}" alt="" loading="lazy">
          <div class="riff-cache-row-meta">
            <div class="riff-cache-row-title"></div>
            <div class="riff-cache-row-sub"></div>
          </div>
          <div class="riff-cache-row-actions">
            <button type="button" class="riff-cache-icon-btn btn-dl" title="Download">${ICONS.download}</button>
            <button type="button" class="riff-cache-icon-btn btn-rm" title="Remove from cache">${ICONS.trash}</button>
          </div>
        `;
        row.querySelector('.riff-cache-row-title').textContent = tr.title || 'Unknown Track';
        row.querySelector('.riff-cache-row-sub').textContent = `${tr.artist || 'Unknown'} · ${cacheApi.formatBytes(tr.size)}`;
        row.querySelector('.riff-cache-row-meta').addEventListener('click', () => {
          closeCacheDrawer();
          if (typeof window.playTrack === 'function') window.playTrack(tr, [tr], 0);
        });
        row.querySelector('.btn-dl').addEventListener('click', async () => {
          showToast(`Downloading ${tr.title}...`);
          await cacheApi.downloadTrack(tr);
        });
        row.querySelector('.btn-rm').addEventListener('click', async () => {
          await cacheApi.removeCachedTrack(tr.cacheKey);
          renderCacheDrawer();
          syncCacheButton();
        });
        listEl.appendChild(row);
      });
    }

    async function handleDownloadCurrent(triggerBtn) {
      if (!window.RiffAudioCache) return;
      const cur = window.RiffAudioCache.getCurrentTrackInfo();
      if (!cur) {
        showToast('Select a track first');
        return;
      }
      if (triggerBtn) triggerBtn.classList.add('is-busy');
      showToast(`Downloading ${cur.title}...`);
      const res = await window.RiffAudioCache.downloadTrack(cur);
      if (triggerBtn) triggerBtn.classList.remove('is-busy');
      if (res && res.success) {
        showToast(res.fromCache ? `Downloaded from cache: ${cur.title}` : `Downloaded & cached: ${cur.title}`);
        syncCacheButton();
      } else {
        showToast((res && res.error) || 'Download failed');
      }
    }

    function syncCacheButton() {
      if (!window.RiffAudioCache) return;
      const cur = window.RiffAudioCache.getCurrentTrackInfo();
      const cached = !!(cur && window.RiffAudioCache.isCached(cur));
      const dCacheBtn = document.getElementById('btn-web-cache');
      if (dCacheBtn) dCacheBtn.classList.toggle('is-cached', cached);
    }

    if (window.RiffAudioCache) window.RiffAudioCache.onChange(syncCacheButton);
    setInterval(syncCacheButton, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWebDesktopTools);
  } else {
    initWebDesktopTools();
  }
})();
