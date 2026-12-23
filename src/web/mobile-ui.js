'use strict';

(() => {
  const MOBILE_BP = 900;

  const ICONS = {
    play: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>',
    pause: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>',
    playLg: '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>',
    pauseLg: '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.4"/><rect x="14" y="5" width="4" height="14" rx="1.4"/></svg>',
    prev: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M18 5.5v13L8.5 12z"/><rect x="5" y="5.5" width="2.2" height="13" rx="1"/></svg>',
    next: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5.5v13L15.5 12z"/><rect x="16.8" y="5.5" width="2.2" height="13" rx="1"/></svg>',
    nextSm: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5.5v13L15.5 12z"/><rect x="16.8" y="5.5" width="2.2" height="13" rx="1"/></svg>',
    heart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20.6C11.15 20.6 10.22 19.9 9.15 19.04C6.15 16.66 2.25 14.08 2.25 9.25C2.25 5.95 4.85 3.5 7.95 3.5C9.78 3.5 11.22 4.38 12 5.65C12.78 4.38 14.22 3.5 16.05 3.5C19.15 3.5 21.75 5.95 21.75 9.25C21.75 14.08 17.85 16.66 14.85 19.04C13.78 19.9 12.85 20.6 12 20.6Z"/></svg>',
    heartFilled: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.6C11.15 20.6 10.22 19.9 9.15 19.04C6.15 16.66 2.25 14.08 2.25 9.25C2.25 5.95 4.85 3.5 7.95 3.5C9.78 3.5 11.22 4.38 12 5.65C12.78 4.38 14.22 3.5 16.05 3.5C19.15 3.5 21.75 5.95 21.75 9.25C21.75 14.08 17.85 16.66 14.85 19.04C13.78 19.9 12.85 20.6 12 20.6Z"/></svg>',
    shuffle: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
    repeat: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
    chevronDown: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    arrowLeft: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    eq: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    lyrics: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    queue: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="11" y2="18"/><polygon points="16 12 21 15 16 18 16 12" fill="currentColor" stroke="none"/></svg>',
    share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
    download: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    cache: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    check: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
    spinner: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>',
    musicNote: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'
  };

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function clickEl(id) {
    const el = document.getElementById(id);
    if (el) el.click();
  }

  function initMobileUI() {
    if (document.getElementById('riff-mobile-nav')) return;

    // 1. Mobile Back Button + Platform Switcher Button in Top Nav
    const searchWrapper = document.querySelector('.search-box-wrapper');
    if (searchWrapper && !document.getElementById('riff-mobile-back-btn')) {
      const backBtn = document.createElement('button');
      backBtn.id = 'riff-mobile-back-btn';
      backBtn.type = 'button';
      backBtn.title = 'Back';
      backBtn.setAttribute('aria-label', 'Go back');
      backBtn.innerHTML = ICONS.arrowLeft;
      searchWrapper.insertBefore(backBtn, searchWrapper.firstChild);

      backBtn.addEventListener('click', () => handleMobileBackNavigation());
    }

    // Floating Back button when Riff's fullscreen TV Karaoke / Lyrics overlay is open
    const tvkBackBtn = document.createElement('button');
    tvkBackBtn.id = 'riff-mobile-tvk-back';
    tvkBackBtn.className = 'hidden';
    tvkBackBtn.type = 'button';
    tvkBackBtn.setAttribute('aria-label', 'Back');
    tvkBackBtn.innerHTML = `${ICONS.arrowLeft}<span>Назад</span>`;
    document.body.appendChild(tvkBackBtn);

    function closeTvKaraokeIfOpen() {
      const st = window.state;
      const tvkEl = document.getElementById('tv-karaoke') || document.querySelector('.tv-karaoke.open, .tv-karaoke.active');
      const isOpen = Boolean((st && st.isTvKaraokeOpen) || (tvkEl && !tvkEl.classList.contains('hidden') && getComputedStyle(tvkEl).display !== 'none'));
      if (!isOpen) return false;
      const closeBtn = document.getElementById('tv-karaoke-close') || document.getElementById('btn-tv-karaoke-close') || document.getElementById('btn-playbar-karaoke');
      if (closeBtn) closeBtn.click();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return true;
    }

    tvkBackBtn.addEventListener('click', () => {
      closeTvKaraokeIfOpen();
      syncMobileBackButtons();
    });

    function handleMobileBackNavigation() {
      // 1. Close Cache Drawer if open
      const cacheDrawer = document.getElementById('riff-cache-drawer-backdrop');
      if (cacheDrawer && cacheDrawer.classList.contains('open')) {
        cacheDrawer.classList.remove('open');
        return true;
      }
      // 2. Close TV Karaoke fullscreen if open
      if (closeTvKaraokeIfOpen()) return true;
      // 3. Close Mobile Now Playing if open
      const npEl = document.getElementById('riff-mobile-nowplaying');
      if (npEl && npEl.classList.contains('open')) {
        closeNowPlaying();
        return true;
      }
      // 4. Close any open modal backdrop
      const openModal = document.querySelector('.modal-backdrop:not(.hidden)');
      if (openModal) {
        const closeModalBtn = openModal.querySelector('[id*="close"], .modal-close, .close-btn');
        if (closeModalBtn) closeModalBtn.click();
        else openModal.classList.add('hidden');
        return true;
      }
      // 5. Clear active search results if showing
      const searchResults = document.getElementById('search-results-container');
      const searchClear = document.getElementById('search-clear-btn');
      if (searchResults && !searchResults.classList.contains('hidden') && !searchResults.classList.contains('view-hidden')) {
        if (searchClear && !searchClear.classList.contains('hidden')) {
          searchClear.click();
          return true;
        }
      }
      // 6. Trigger Riff's built-in back button if enabled
      const desktopBack = document.getElementById('btn-nav-back');
      if (desktopBack && !desktopBack.disabled) {
        desktopBack.click();
        return true;
      }
      // 7. Fallback to Home (discover) if on another view
      const mc = document.getElementById('main-content');
      if (mc && mc.getAttribute('data-active-view') !== 'discover') {
        clickEl('nav-discover');
        return true;
      }
      return false;
    }

    function syncMobileBackButtons() {
      const backBtn = document.getElementById('riff-mobile-back-btn');
      const desktopBack = document.getElementById('btn-nav-back');
      const mc = document.getElementById('main-content');
      const searchResults = document.getElementById('search-results-container');
      const searchOpen = Boolean(searchResults && !searchResults.classList.contains('hidden') && !searchResults.classList.contains('view-hidden'));
      const activeView = (mc && mc.getAttribute('data-active-view')) || 'discover';
      const canGoBack = Boolean((desktopBack && !desktopBack.disabled) || searchOpen || activeView !== 'discover');
      if (backBtn) backBtn.classList.toggle('visible', canGoBack);

      // Sync TV Karaoke floating Back button
      const st = window.state;
      const tvkEl = document.getElementById('tv-karaoke');
      const tvkOpen = Boolean(
        (st && st.isTvKaraokeOpen) ||
        (tvkEl && !tvkEl.classList.contains('hidden') && (tvkEl.classList.contains('open') || tvkEl.classList.contains('active') || tvkEl.style.display === 'flex'))
      );
      tvkBackBtn.classList.toggle('hidden', !tvkOpen);
    }

    // Intercept phone hardware / swipe Back gesture via History API
    function pushMobileHistoryTrap() {
      try {
        if (window.innerWidth <= MOBILE_BP) {
          window.history.pushState({ riffMobileOverlay: true }, '');
        }
      } catch (_) {}
    }

    window.addEventListener('popstate', () => {
      if (window.innerWidth > MOBILE_BP) return;
      const handled = handleMobileBackNavigation();
      if (handled) {
        setTimeout(syncMobileBackButtons, 60);
      }
    });

    if (searchWrapper && !document.getElementById('riff-mobile-platform-btn')) {
      const platBtn = document.createElement('button');
      platBtn.id = 'riff-mobile-platform-btn';
      platBtn.type = 'button';
      platBtn.title = 'Switch music source';
      platBtn.innerHTML = '<span class="plat-dot"></span><span class="plat-label">YTM</span>';
      searchWrapper.appendChild(platBtn);

      const platforms = [
        { id: 'platform-ytm', label: 'YTM' },
        { id: 'platform-yt', label: 'YT' },
        { id: 'platform-sc', label: 'SC' }
      ];

      const syncPlatLabel = () => {
        for (const p of platforms) {
          const btn = document.getElementById(p.id);
          if (btn && btn.classList.contains('active')) {
            const lbl = platBtn.querySelector('.plat-label');
            if (lbl) lbl.textContent = p.label;
            break;
          }
        }
      };

      platBtn.addEventListener('click', () => {
        let curIdx = platforms.findIndex((p) => {
          const el = document.getElementById(p.id);
          return el && el.classList.contains('active');
        });
        if (curIdx < 0) curIdx = 0;
        const next = platforms[(curIdx + 1) % platforms.length];
        clickEl(next.id);
        setTimeout(syncPlatLabel, 40);
      });

      syncPlatLabel();
    }

    // Ensure mobile search input unlocks cleanly on tap
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      const unlockSearch = () => {
        if (searchInput.hasAttribute('readonly')) {
          searchInput.removeAttribute('readonly');
        }
      };
      searchInput.addEventListener('touchstart', unlockSearch, { passive: true });
      searchInput.addEventListener('focus', unlockSearch);
    }

    // 2. Floating Mini-Player
    const mini = document.createElement('div');
    mini.id = 'riff-mobile-miniplayer';
    mini.innerHTML = `
      <div class="mob-mini-progress"><div class="mob-mini-progress-fill" id="mob-mini-progress-fill"></div></div>
      <div class="mob-mini-cover-wrap">
        <img class="mob-mini-cover" id="mob-mini-cover" alt="" />
        <span class="mob-mini-fallback" id="mob-mini-fallback">${ICONS.musicNote}</span>
      </div>
      <div class="mob-mini-meta">
        <div class="mob-mini-title" id="mob-mini-title">No track playing</div>
        <div class="mob-mini-artist" id="mob-mini-artist">Select a track to listen</div>
      </div>
      <div class="mob-mini-actions">
        <button type="button" class="mob-mini-btn" id="mob-mini-fav" aria-label="Favorite">${ICONS.heart}</button>
        <button type="button" class="mob-mini-btn play-btn" id="mob-mini-play" aria-label="Play or pause">${ICONS.play}</button>
        <button type="button" class="mob-mini-btn" id="mob-mini-next" aria-label="Next">${ICONS.nextSm}</button>
      </div>
    `;
    document.body.appendChild(mini);

    // 3. Bottom Navigation Bar
    const nav = document.createElement('nav');
    nav.id = 'riff-mobile-nav';
    nav.setAttribute('aria-label', 'Mobile navigation');
    nav.innerHTML = `
      <button type="button" class="mob-nav-item active" data-mob-nav="discover">
        <span class="mob-nav-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z"/></svg>
        </span>
        <span>Home</span>
      </button>
      <button type="button" class="mob-nav-item" data-mob-nav="search">
        <span class="mob-nav-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.5" y2="16.5"/></svg>
        </span>
        <span>Search</span>
      </button>
      <button type="button" class="mob-nav-item" data-mob-nav="library">
        <span class="mob-nav-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
        </span>
        <span>Library</span>
      </button>
      <button type="button" class="mob-nav-item" data-mob-nav="favorites">
        <span class="mob-nav-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </span>
        <span>Liked</span>
      </button>
      <button type="button" class="mob-nav-item" data-mob-nav="settings">
        <span class="mob-nav-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </span>
        <span>Settings</span>
      </button>
    `;
    document.body.appendChild(nav);

    // 4. Full-Screen Now Playing Sheet
    const np = document.createElement('section');
    np.id = 'riff-mobile-nowplaying';
    np.setAttribute('aria-label', 'Now Playing');
    np.innerHTML = `
      <div class="mob-np-backdrop" id="mob-np-backdrop"></div>
      <div class="mob-np-scrim"></div>
      <div class="mob-np-inner">
        <div class="mob-np-handle-wrap" id="mob-np-drag-zone">
          <div class="mob-np-handle"></div>
        </div>
        <div class="mob-np-topbar">
          <button type="button" class="mob-np-icon-btn" id="mob-np-close" aria-label="Close">${ICONS.chevronDown}</button>
          <div class="mob-np-tabs" role="tablist">
            <button type="button" class="mob-np-tab active" data-np-tab="player">Player</button>
            <button type="button" class="mob-np-tab" data-np-tab="lyrics">Lyrics</button>
            <button type="button" class="mob-np-tab" data-np-tab="queue">Queue</button>
          </div>
          <button type="button" class="mob-np-icon-btn" id="mob-np-eq" aria-label="Audio Editor / EQ" title="Audio Editor">${ICONS.eq}</button>
        </div>

        <div class="mob-np-pane active" id="mob-np-pane-player">
          <div class="mob-np-artwork-stage">
            <div class="mob-np-artwork-card">
              <img id="mob-np-cover" alt="" />
              <span id="mob-np-cover-fallback" style="opacity:0.45">${ICONS.musicNote}</span>
            </div>
          </div>

          <div class="mob-np-track-row">
            <div class="mob-np-track-text">
              <div class="mob-np-title" id="mob-np-title">No track playing</div>
              <div class="mob-np-artist" id="mob-np-artist">Select a track to listen</div>
            </div>
            <button type="button" class="mob-np-icon-btn" id="mob-np-fav" aria-label="Favorite">${ICONS.heart}</button>
          </div>

          <div class="mob-np-seek">
            <input type="range" class="mob-np-range" id="mob-np-seek-range" min="0" max="1000" value="0" step="1" aria-label="Seek">
            <div class="mob-np-times">
              <span id="mob-np-cur">0:00</span>
              <span id="mob-np-dur">0:00</span>
            </div>
          </div>

          <div class="mob-np-controls">
            <button type="button" class="mob-np-ctrl" id="mob-np-shuffle" aria-label="Shuffle">${ICONS.shuffle}</button>
            <button type="button" class="mob-np-ctrl" id="mob-np-prev" aria-label="Previous">${ICONS.prev}</button>
            <button type="button" class="mob-np-ctrl play-main" id="mob-np-play" aria-label="Play or pause">${ICONS.playLg}</button>
            <button type="button" class="mob-np-ctrl" id="mob-np-next" aria-label="Next">${ICONS.next}</button>
            <button type="button" class="mob-np-ctrl" id="mob-np-repeat" aria-label="Repeat">${ICONS.repeat}</button>
          </div>

          <div class="mob-np-footer">
            <button type="button" class="mob-np-util-btn" id="mob-np-btn-lyrics">${ICONS.lyrics}<span>Lyrics</span></button>
            <button type="button" class="mob-np-util-btn" id="mob-np-btn-eq">${ICONS.eq}<span>FX</span></button>
            <button type="button" class="mob-np-util-btn" id="mob-np-btn-cache">${ICONS.cache}<span id="mob-np-cache-lbl">Cache</span></button>
            <button type="button" class="mob-np-util-btn" id="mob-np-btn-download">${ICONS.download}<span>Save</span></button>
          </div>
        </div>

        <div class="mob-np-pane" id="mob-np-pane-lyrics">
          <div class="mob-np-lyrics-host" id="mob-np-lyrics-host"></div>
          <div class="mob-lyrics-mini-ctrl">
            <div class="mob-lyrics-mini-info">
              <div class="mob-lyrics-mini-title" id="mob-lyrics-mini-title">No track playing</div>
              <div class="mob-lyrics-mini-artist" id="mob-lyrics-mini-artist">Select a track to listen</div>
            </div>
            <div class="mob-lyrics-mini-btns">
              <button type="button" class="mob-np-icon-btn" id="mob-lyrics-prev" aria-label="Previous">${ICONS.prev}</button>
              <button type="button" class="mob-np-icon-btn active" id="mob-lyrics-play" aria-label="Play or pause">${ICONS.play}</button>
              <button type="button" class="mob-np-icon-btn" id="mob-lyrics-next" aria-label="Next">${ICONS.nextSm}</button>
            </div>
          </div>
        </div>

        <div class="mob-np-pane" id="mob-np-pane-queue">
          <div class="mob-np-queue-list" id="mob-np-queue-list"></div>
        </div>
      </div>
    `;
    document.body.appendChild(np);

    // Native Mobile Synced Lyrics renderer (reads window.state.syncedLyrics directly — zero clipping!)
    const lyricsHost = document.getElementById('mob-np-lyrics-host');
    let mobLyricsSig = '';
    let mobLyricsLines = [];
    let mobActiveLyricIdx = -1;
    let mobLyricsUserScrollUntil = 0;

    if (lyricsHost) {
      const pauseAutoScroll = () => { mobLyricsUserScrollUntil = Date.now() + 4500; };
      lyricsHost.addEventListener('touchstart', pauseAutoScroll, { passive: true });
      lyricsHost.addEventListener('wheel', pauseAutoScroll, { passive: true });
    }

    function renderMobileLyrics(force = false) {
      if (!lyricsHost) return;
      const st = window.state;
      const raw = (st && Array.isArray(st.syncedLyrics)) ? st.syncedLyrics : [];
      const trackKey = (st && st.currentTrack) ? `${st.currentTrack.id || ''}|${st.currentTrack.title || ''}` : '';
      const valid = raw.filter((l) => l && !l.isGap && String(l.text || '').trim().length > 0);
      const sig = `${trackKey}|${valid.length}|${valid[0] ? valid[0].text : ''}`;

      if (!force && sig === mobLyricsSig) return;
      mobLyricsSig = sig;
      mobActiveLyricIdx = -1;
      mobLyricsLines = [];
      lyricsHost.innerHTML = '';

      if (!valid.length) {
        lyricsHost.innerHTML = '<div class="mob-lyric-empty">Текст песни загружается или недоступен для этого трека</div>';
        return;
      }

      const frag = document.createDocumentFragment();
      valid.forEach((line, idx) => {
        const div = document.createElement('div');
        div.className = 'mob-lyric-line';
        const lineTime = Number(line.time !== undefined ? line.time : (line.start || 0));
        const words = Array.isArray(line.words) && line.words.length > 0 ? line.words : null;
        const wordSpans = [];

        if (words) {
          words.forEach((w, wIdx) => {
            const span = document.createElement('span');
            span.className = 'mob-lyric-word';
            const txt = String(w.text !== undefined ? w.text : (w.word || ''));
            span.textContent = txt + (wIdx < words.length - 1 && !txt.endsWith(' ') ? ' ' : '');
            div.appendChild(span);
            wordSpans.push({
              el: span,
              start: Number(w.start !== undefined ? w.start : (w.time !== undefined ? w.time : lineTime))
            });
          });
        } else {
          div.textContent = String(line.text || '').trim();
        }

        div.addEventListener('click', () => {
          const a = document.getElementById('native-audio');
          if (a && Number.isFinite(lineTime) && lineTime >= 0) {
            a.currentTime = lineTime;
            if (a.paused) a.play().catch(() => {});
            mobLyricsUserScrollUntil = 0;
            updateMobileLyricsHighlight();
          }
        });

        frag.appendChild(div);
        mobLyricsLines.push({ el: div, time: lineTime, wordSpans });
      });
      lyricsHost.appendChild(frag);
      updateMobileLyricsHighlight(true);
    }

    function updateMobileLyricsHighlight(snap = false) {
      if (!lyricsHost || !np.classList.contains('open')) return;
      const lyricsPane = document.getElementById('mob-np-pane-lyrics');
      if (!lyricsPane || !lyricsPane.classList.contains('active')) return;

      renderMobileLyrics(false);
      if (!mobLyricsLines.length) return;

      const a = document.getElementById('native-audio');
      const curTime = a && Number.isFinite(a.currentTime) ? a.currentTime : 0;

      let activeIdx = -1;
      for (let i = 0; i < mobLyricsLines.length; i++) {
        if (curTime + 0.15 >= mobLyricsLines[i].time) activeIdx = i;
        else break;
      }

      if (activeIdx !== mobActiveLyricIdx) {
        mobActiveLyricIdx = activeIdx;
        for (let i = 0; i < mobLyricsLines.length; i++) {
          const item = mobLyricsLines[i];
          item.el.classList.toggle('is-active', i === activeIdx);
          item.el.classList.toggle('is-past', activeIdx >= 0 && i < activeIdx);
        }
        if (activeIdx >= 0 && Date.now() > mobLyricsUserScrollUntil) {
          try {
            mobLyricsLines[activeIdx].el.scrollIntoView({
              behavior: snap ? 'auto' : 'smooth',
              block: 'center'
            });
          } catch (_) {}
        }
      }

      if (activeIdx >= 0) {
        const activeItem = mobLyricsLines[activeIdx];
        if (activeItem.wordSpans && activeItem.wordSpans.length) {
          for (let w = 0; w < activeItem.wordSpans.length; w++) {
            const ws = activeItem.wordSpans[w];
            ws.el.classList.toggle('is-sung', curTime + 0.08 >= ws.start);
          }
        }
      }
    }

    function openNowPlaying(initialTab = 'player') {
      if (!np.classList.contains('open')) pushMobileHistoryTrap();
      np.classList.add('open');
      setNpTab(initialTab);
      renderMobileQueue();
    }

    function closeNowPlaying() {
      np.classList.remove('open');
    }

    function setNpTab(tabName) {
      np.querySelectorAll('.mob-np-tab').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.npTab === tabName);
      });
      np.querySelectorAll('.mob-np-pane').forEach((pane) => {
        pane.classList.toggle('active', pane.id === `mob-np-pane-${tabName}`);
      });
      if (tabName === 'lyrics') {
        mobLyricsUserScrollUntil = 0;
        renderMobileLyrics(true);
      }
      if (tabName === 'queue') {
        renderMobileQueue();
      }
    }

    window.addEventListener('resize', () => {
      if (window.innerWidth > MOBILE_BP) {
        closeNowPlaying();
      }
    });

    // Bottom Navigation click handlers
    nav.querySelectorAll('.mob-nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.mobNav;
        closeNowPlaying();
        if (target === 'search') {
          clickEl('nav-discover');
          const inp = document.getElementById('search-input');
          if (inp) {
            inp.removeAttribute('readonly');
            inp.focus();
            inp.click();
          }
          setActiveMobNav('search');
          return;
        }
        const navMap = {
          discover: 'nav-discover',
          library: 'nav-library',
          favorites: 'nav-favorites',
          settings: 'nav-settings'
        };
        if (navMap[target]) {
          clickEl(navMap[target]);
          setActiveMobNav(target);
        }
      });
    });

    function setActiveMobNav(activeKey) {
      nav.querySelectorAll('.mob-nav-item').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mobNav === activeKey);
      });
    }

    // Observe main-content[data-active-view] to keep bottom nav synced
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
      const syncNavFromView = () => {
        const view = mainContent.getAttribute('data-active-view') || 'discover';
        if (['discover', 'library', 'favorites', 'settings'].includes(view)) {
          setActiveMobNav(view);
        } else if (view === 'albums' || view === 'local' || view === 'playlist') {
          setActiveMobNav('library');
        }
      };
      new MutationObserver(syncNavFromView).observe(mainContent, {
        attributes: true,
        attributeFilter: ['data-active-view']
      });
      syncNavFromView();
    }

    // Mini-player interactions
    mini.addEventListener('click', (e) => {
      if (e.target.closest('.mob-mini-btn')) return;
      openNowPlaying('player');
    });
    document.getElementById('mob-mini-play').addEventListener('click', () => clickEl('btn-play-pause'));
    document.getElementById('mob-mini-next').addEventListener('click', () => clickEl('btn-next'));
    document.getElementById('mob-mini-fav').addEventListener('click', () => clickEl('btn-toggle-fav'));

    // Now Playing interactions
    document.getElementById('mob-np-close').addEventListener('click', closeNowPlaying);
    document.getElementById('mob-np-play').addEventListener('click', () => clickEl('btn-play-pause'));
    document.getElementById('mob-np-prev').addEventListener('click', () => clickEl('btn-prev'));
    document.getElementById('mob-np-next').addEventListener('click', () => clickEl('btn-next'));
    document.getElementById('mob-lyrics-play').addEventListener('click', () => clickEl('btn-play-pause'));
    document.getElementById('mob-lyrics-prev').addEventListener('click', () => clickEl('btn-prev'));
    document.getElementById('mob-lyrics-next').addEventListener('click', () => clickEl('btn-next'));
    document.getElementById('mob-np-shuffle').addEventListener('click', () => clickEl('btn-shuffle'));
    document.getElementById('mob-np-repeat').addEventListener('click', () => clickEl('btn-repeat'));
    document.getElementById('mob-np-fav').addEventListener('click', () => clickEl('btn-toggle-fav'));
    document.getElementById('mob-np-eq').addEventListener('click', () => clickEl('btn-open-settings'));
    document.getElementById('mob-np-btn-eq').addEventListener('click', () => clickEl('btn-open-settings'));
    document.getElementById('mob-np-btn-lyrics').addEventListener('click', () => setNpTab('lyrics'));

    // =========================================================================
    // DOWNLOAD + OFFLINE AUDIO CACHE UI (Desktop Playbar + Mobile + Drawer)
    // =========================================================================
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

    // Inject Desktop Playbar buttons (Download + Offline Cache Manager)
    const playbarLeft = document.querySelector('.playbar-left');
    if (playbarLeft && !document.getElementById('btn-web-download')) {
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

    // Build Offline Cache Drawer (works as modal on desktop & bottom sheet on mobile)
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
      if (!drawerBackdrop.classList.contains('open')) pushMobileHistoryTrap();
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
        syncCacheButtons();
      } else {
        showToast((res && res.error) || 'No track playing');
      }
    });

    document.getElementById('riff-cache-clear-all').addEventListener('click', async () => {
      if (!window.RiffAudioCache) return;
      await window.RiffAudioCache.clearAllCachedTracks();
      renderCacheDrawer();
      syncCacheButtons();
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
        listEl.innerHTML = '<div class="riff-cache-empty">No cached tracks yet.<br>Play any track with Auto-cache on, or tap "Cache current" so it plays instantly without reloading.</div>';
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
          if (typeof window.playTrack === 'function') {
            window.playTrack(tr, [tr], 0);
          }
        });
        row.querySelector('.btn-dl').addEventListener('click', async () => {
          showToast(`Downloading ${tr.title}...`);
          await cacheApi.downloadTrack(tr);
        });
        row.querySelector('.btn-rm').addEventListener('click', async () => {
          await cacheApi.removeCachedTrack(tr.cacheKey);
          renderCacheDrawer();
          syncCacheButtons();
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
        syncCacheButtons();
      } else {
        showToast((res && res.error) || 'Download failed');
      }
    }

    const mobDlBtn = document.getElementById('mob-np-btn-download');
    if (mobDlBtn) {
      mobDlBtn.addEventListener('click', () => handleDownloadCurrent(mobDlBtn));
    }

    const mobCacheBtn = document.getElementById('mob-np-btn-cache');
    if (mobCacheBtn) {
      mobCacheBtn.addEventListener('click', async () => {
        if (!window.RiffAudioCache) return;
        const cur = window.RiffAudioCache.getCurrentTrackInfo();
        if (!cur || window.RiffAudioCache.isCached(cur)) {
          openCacheDrawer();
          return;
        }
        mobCacheBtn.classList.add('is-busy');
        const res = await window.RiffAudioCache.cacheTrackNow(cur);
        mobCacheBtn.classList.remove('is-busy');
        if (res && res.success) {
          showToast('Saved to offline cache');
          syncCacheButtons();
        } else {
          openCacheDrawer();
        }
      });
    }

    function syncCacheButtons() {
      if (!window.RiffAudioCache) return;
      const cur = window.RiffAudioCache.getCurrentTrackInfo();
      const cached = !!(cur && window.RiffAudioCache.isCached(cur));
      const dCacheBtn = document.getElementById('btn-web-cache');
      if (dCacheBtn) dCacheBtn.classList.toggle('is-cached', cached);
      const mCacheBtn = document.getElementById('mob-np-btn-cache');
      const mCacheLbl = document.getElementById('mob-np-cache-lbl');
      if (mCacheBtn) mCacheBtn.classList.toggle('is-cached', cached);
      if (mCacheLbl) mCacheLbl.textContent = cached ? 'Cached' : 'Cache';
    }

    if (window.RiffAudioCache) {
      window.RiffAudioCache.onChange(syncCacheButtons);
    }
    setInterval(syncCacheButtons, 1000);

    np.querySelectorAll('.mob-np-tab').forEach((btn) => {
      btn.addEventListener('click', () => setNpTab(btn.dataset.npTab));
    });

    // Swipe down on Now Playing header to dismiss
    let dragStartY = 0;
    let dragDeltaY = 0;
    let isDragging = false;
    const dragZone = document.getElementById('mob-np-drag-zone');
    const npTopbar = np.querySelector('.mob-np-topbar');
    const onTouchStart = (e) => {
      if (!e.touches || !e.touches.length) return;
      isDragging = true;
      dragStartY = e.touches[0].clientY;
      dragDeltaY = 0;
      np.classList.add('dragging');
    };
    const onTouchMove = (e) => {
      if (!isDragging || !e.touches || !e.touches.length) return;
      dragDeltaY = Math.max(0, e.touches[0].clientY - dragStartY);
      np.style.transform = `translateY(${dragDeltaY}px)`;
    };
    const onTouchEnd = () => {
      if (!isDragging) return;
      isDragging = false;
      np.classList.remove('dragging');
      np.style.transform = '';
      if (dragDeltaY > 110) {
        closeNowPlaying();
      }
    };
    [dragZone, npTopbar].forEach((el) => {
      if (!el) return;
      el.addEventListener('touchstart', onTouchStart, { passive: true });
      el.addEventListener('touchmove', onTouchMove, { passive: true });
      el.addEventListener('touchend', onTouchEnd, { passive: true });
    });

    // Touch seekbar synced directly with #native-audio
    const audioEl = document.getElementById('native-audio');
    const seekRange = document.getElementById('mob-np-seek-range');
    let isSeeking = false;
    seekRange.addEventListener('pointerdown', () => { isSeeking = true; });
    seekRange.addEventListener('touchstart', () => { isSeeking = true; }, { passive: true });
    seekRange.addEventListener('input', () => {
      const valPct = (Number(seekRange.value) / 1000) * 100;
      seekRange.style.setProperty('--seek-pct', `${valPct.toFixed(1)}%`);
      if (!audioEl || !Number.isFinite(audioEl.duration) || audioEl.duration <= 0) return;
      const targetTime = (Number(seekRange.value) / 1000) * audioEl.duration;
      const curEl = document.getElementById('mob-np-cur');
      if (curEl) curEl.textContent = formatTime(targetTime);
    });
    const commitSeek = () => {
      if (audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        audioEl.currentTime = (Number(seekRange.value) / 1000) * audioEl.duration;
      }
      isSeeking = false;
    };
    seekRange.addEventListener('change', commitSeek);
    seekRange.addEventListener('pointerup', commitSeek);
    seekRange.addEventListener('touchend', commitSeek);

    // Render live queue inside Now Playing
    function renderMobileQueue() {
      const listEl = document.getElementById('mob-np-queue-list');
      if (!listEl) return;
      const st = window.state;
      const queue = (st && Array.isArray(st.queue)) ? st.queue : [];
      const curIdx = (st && typeof st.currentIndex === 'number') ? st.currentIndex : -1;
      if (!queue.length) {
        listEl.innerHTML = '<div class="mob-queue-empty">Queue is empty. Play a track to build your queue.</div>';
        return;
      }
      listEl.innerHTML = '';
      queue.slice(0, 80).forEach((track, idx) => {
        if (!track) return;
        const row = document.createElement('div');
        row.className = 'mob-queue-row' + (idx === curIdx ? ' is-current' : '');
        const thumb = track.thumbnail || track.localThumbnail || track.cover || '';
        const imgHtml = thumb ? `<img src="${thumb.replace(/"/g, '&quot;')}" alt="" loading="lazy">` : '<img src="/assets/icon-512x512.png" alt="">';
        row.innerHTML = `
          ${imgHtml}
          <div class="mob-queue-meta">
            <div class="mob-queue-title"></div>
            <div class="mob-queue-artist"></div>
          </div>
        `;
        row.querySelector('.mob-queue-title').textContent = track.title || 'Unknown Track';
        row.querySelector('.mob-queue-artist').textContent = track.artist || 'Unknown Artist';
        row.addEventListener('click', () => {
          if (typeof window.playTrack === 'function') {
            window.playTrack(track, queue, idx);
          } else if (window.state) {
            window.state.currentIndex = idx;
            clickEl('btn-play-pause');
          }
          setTimeout(renderMobileQueue, 150);
        });
        listEl.appendChild(row);
      });
    }

    function getCleanArtistText(artistEl) {
      const st = window.state;
      if (st && st.currentTrack && st.currentTrack.artist) {
        return String(st.currentTrack.artist).trim();
      }
      if (!artistEl) return 'Select a track to listen';
      const clone = artistEl.cloneNode(true);
      clone.querySelectorAll('.explicit-badge, .explicit-tag, [class*="explicit"]').forEach((n) => n.remove());
      return (clone.textContent || '').trim() || 'Select a track to listen';
    }

    function parseTimeLabel(str) {
      const m = String(str || '').trim().match(/^(\d+):(\d{2})$/);
      if (!m) return 0;
      return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    }

    // Continuous state mirror (playbar DOM + audio element -> Mobile Mini-Player, Now Playing, & Media Session API)
    let lastMediaMetaKey = '';
    function syncPlaybackUI() {
      syncMobileBackButtons();
      updateMobileLyricsHighlight(false);
      const titleEl = document.getElementById('playbar-title');
      const artistEl = document.getElementById('playbar-artist');
      const artEl = document.getElementById('playbar-artwork');
      const favBtn = document.getElementById('btn-toggle-fav');
      const shufBtn = document.getElementById('btn-shuffle');
      const repBtn = document.getElementById('btn-repeat');

      const st = window.state;
      const title = (st && st.currentTrack && st.currentTrack.title) || (titleEl && titleEl.textContent.trim()) || 'No track playing';
      const artist = getCleanArtistText(artistEl);
      const artSrc = (artEl && artEl.getAttribute('src') && artEl.style.display !== 'none')
        ? artEl.src
        : ((st && st.currentTrack && (st.currentTrack.thumbnail || st.currentTrack.localThumbnail)) || '');
      const isPlaying = !!(audioEl && !audioEl.paused && !audioEl.ended && audioEl.readyState > 1);
      const desktopPlayBtn = document.getElementById('btn-play-pause');
      const isLoading = Boolean(
        (desktopPlayBtn && desktopPlayBtn.classList.contains('loading')) ||
        (st && st.isLoadingTrack) ||
        (audioEl && !audioEl.paused && audioEl.readyState < 3 && audioEl.networkState === 2)
      );
      const isFav = !!(favBtn && (favBtn.classList.contains('active') || favBtn.classList.contains('favorited') || favBtn.classList.contains('is-favorite')));

      // Update Mini-Player
      const mTitle = document.getElementById('mob-mini-title');
      const mArtist = document.getElementById('mob-mini-artist');
      const mCover = document.getElementById('mob-mini-cover');
      const mFallback = document.getElementById('mob-mini-fallback');
      const mPlay = document.getElementById('mob-mini-play');
      const mFav = document.getElementById('mob-mini-fav');

      if (mTitle && mTitle.textContent !== title) mTitle.textContent = title;
      if (mArtist && mArtist.textContent !== artist) mArtist.textContent = artist;
      if (mCover && mFallback) {
        if (artSrc) {
          if (mCover.src !== artSrc) mCover.src = artSrc;
          mCover.style.display = 'block';
          mFallback.style.display = 'none';
        } else {
          mCover.style.display = 'none';
          mFallback.style.display = 'inline-flex';
        }
      }
      if (mPlay) {
        mPlay.classList.toggle('is-loading', isLoading);
        mPlay.innerHTML = isLoading ? ICONS.spinner : (isPlaying ? ICONS.pause : ICONS.play);
      }
      if (mFav) {
        mFav.classList.toggle('is-fav', isFav);
        mFav.innerHTML = isFav ? ICONS.heartFilled : ICONS.heart;
      }

      // Update Full-Screen Now Playing
      np.classList.toggle('is-playing', isPlaying);
      const nTitle = document.getElementById('mob-np-title');
      const nArtist = document.getElementById('mob-np-artist');
      const nCover = document.getElementById('mob-np-cover');
      const nFallback = document.getElementById('mob-np-cover-fallback');
      const nBackdrop = document.getElementById('mob-np-backdrop');
      const nPlay = document.getElementById('mob-np-play');
      const nFav = document.getElementById('mob-np-fav');
      const nShuf = document.getElementById('mob-np-shuffle');
      const nRep = document.getElementById('mob-np-repeat');

      if (nTitle && nTitle.textContent !== title) nTitle.textContent = title;
      if (nArtist && nArtist.textContent !== artist) nArtist.textContent = artist;
      if (nCover && nFallback) {
        if (artSrc) {
          if (nCover.src !== artSrc) nCover.src = artSrc;
          nCover.style.display = 'block';
          nFallback.style.display = 'none';
          if (nBackdrop) nBackdrop.style.backgroundImage = `url("${nCover.src}")`;
        } else {
          nCover.style.display = 'none';
          nFallback.style.display = 'inline-flex';
          if (nBackdrop) nBackdrop.style.backgroundImage = 'none';
        }
      }
      if (nPlay) {
        nPlay.classList.toggle('is-loading', isLoading);
        nPlay.innerHTML = isLoading ? ICONS.spinner : (isPlaying ? ICONS.pauseLg : ICONS.playLg);
      }
      const lTitle = document.getElementById('mob-lyrics-mini-title');
      const lArtist = document.getElementById('mob-lyrics-mini-artist');
      const lPlay = document.getElementById('mob-lyrics-play');
      if (lTitle && lTitle.textContent !== title) lTitle.textContent = title;
      if (lArtist && lArtist.textContent !== artist) lArtist.textContent = artist;
      if (lPlay) {
        lPlay.classList.toggle('is-loading', isLoading);
        lPlay.innerHTML = isLoading ? ICONS.spinner : (isPlaying ? ICONS.pause : ICONS.play);
      }
      if (nFav) {
        nFav.classList.toggle('active', isFav);
        nFav.innerHTML = isFav ? ICONS.heartFilled : ICONS.heart;
      }
      if (nShuf && shufBtn) nShuf.classList.toggle('active', shufBtn.classList.contains('active'));
      if (nRep && repBtn) nRep.classList.toggle('active', repBtn.classList.contains('active') || repBtn.classList.contains('repeat-one'));

      // Update Progress & Times (with fallback to Riff's #time-current / #time-duration)
      const domCurText = (document.getElementById('time-current') || {}).textContent || '';
      const domDurText = (document.getElementById('time-duration') || {}).textContent || '';
      const trackDur = (st && st.currentTrack && Number(st.currentTrack.duration)) || 0;
      const rawDur = (audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0)
        ? audioEl.duration
        : (parseTimeLabel(domDurText) || trackDur);
      const rawCur = (audioEl && Number.isFinite(audioEl.currentTime) && (audioEl.currentTime > 0 || !domCurText))
        ? audioEl.currentTime
        : parseTimeLabel(domCurText);
      const pct = rawDur > 0 ? Math.min(100, Math.max(0, (rawCur / rawDur) * 100)) : 0;
      const fill = document.getElementById('mob-mini-progress-fill');
      if (fill) fill.style.width = `${pct.toFixed(2)}%`;

      if (!isSeeking) {
        seekRange.value = rawDur > 0 ? Math.round((rawCur / rawDur) * 1000) : 0;
        seekRange.style.setProperty('--seek-pct', `${pct.toFixed(1)}%`);
        const curEl = document.getElementById('mob-np-cur');
        if (curEl) curEl.textContent = formatTime(rawCur);
      }
      const durEl = document.getElementById('mob-np-dur');
      if (durEl) durEl.textContent = formatTime(rawDur);

      // Sync Media Session API for Lock Screen / Bluetooth controls
      if ('mediaSession' in navigator) {
        const metaKey = `${title}|${artist}|${artSrc}`;
        if (metaKey !== lastMediaMetaKey && title !== 'No track playing') {
          lastMediaMetaKey = metaKey;
          try {
            navigator.mediaSession.metadata = new MediaMetadata({
              title,
              artist,
              album: 'Riff',
              artwork: artSrc ? [{ src: artSrc, sizes: '512x512', type: 'image/jpeg' }] : [{ src: '/assets/icon-512x512.png', sizes: '512x512', type: 'image/png' }]
            });
          } catch (_) {}
        }
        try {
          navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
        } catch (_) {}
      }
    }

    // Wire Media Session Action Handlers
    if ('mediaSession' in navigator) {
      const bindAction = (action, fn) => {
        try { navigator.mediaSession.setActionHandler(action, fn); } catch (_) {}
      };
      bindAction('play', () => { if (audioEl && audioEl.paused) clickEl('btn-play-pause'); });
      bindAction('pause', () => { if (audioEl && !audioEl.paused) clickEl('btn-play-pause'); });
      bindAction('previoustrack', () => clickEl('btn-prev'));
      bindAction('nexttrack', () => clickEl('btn-next'));
      bindAction('seekto', (details) => {
        if (audioEl && details && Number.isFinite(details.seekTime)) {
          audioEl.currentTime = details.seekTime;
        }
      });
    }

    if (audioEl) {
      ['play', 'pause', 'timeupdate', 'loadedmetadata', 'ended'].forEach((ev) => {
        audioEl.addEventListener(ev, syncPlaybackUI);
      });
    }
    setInterval(syncPlaybackUI, 350);
    syncPlaybackUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileUI);
  } else {
    initMobileUI();
  }
})();
