// ============================================================
// KANAPUTZ OBSERVATORY v2 — Main Application (Wave-Aware)
// ============================================================

(function() {
  'use strict';

  let terminal = null;
  let isDetailOpen = false;
  let currentDetailId = null;   // the detail view that is open
  let journalSpreadIndex = 0;
  let pagesPerSpread = 2;
  let currentCassetteId = null;
  let pendingRepopulate = false;

  // ===== INIT =====
  document.addEventListener('DOMContentLoaded', () => {
    setupHotspots();
    setupCloseButton();
    setupKeyboard();
    setupDossier();
    populateAll();
    updateZoneVisibility();
    setupUVLamp();
    setupStagedLoading();

    // Something was opened: the desk objects' glow follows
    document.addEventListener('kanaputz:opened', updateGlow);

    // Re-render everything when wave changes
    document.addEventListener('wavechange', (e) => {
      // Debug-panel changes repaint straight away, even inside a detail view,
      // so content can be stepped through day by day with the board open.
      if (isDetailOpen && !(e.detail && e.detail.debug)) {
        // Don't repopulate mid-interaction — queue it for when detail closes
        pendingRepopulate = true;
      } else {
        populateAll();
      }
      updateZoneVisibility();
      updateUVToggleVisibility();
      // Stepping through waves in the debug panel: fetch the other desk
      // pictures once, so the desk changes at once instead of after a download
      if (e.detail && e.detail.debug && !window._deskArtPreloaded) {
        window._deskArtPreloaded = true;
        ['room-bg_no-lamp', 'room-bg-lamp', 'room-bg_safe-closed_monitor', 'room-bg_safe-opened_no-monitor', 'room-bg_safe-opened_monitor']
          .forEach(n => { const im = new Image(); im.sizes = ROOM_SIZES; im.srcset = roomSrcset(n); });
      }
    });

    // Subtle notification when a new wave is earned
    document.addEventListener('waveunlock', (e) => {
      subtleWaveNotification(e.detail.wave);
    });
  });

  // ===== LOADING ORDER =====
  // 1. The desk picture comes first and alone: nothing else is requested
  //    until it has arrived (or 8 s have passed).
  // 2. Then the rest is fetched quietly, one view at a time, in the order a
  //    visitor is likely to open them: each view's background, then the
  //    pictures that sit on it.
  // 3. A view the visitor opens before its turn jumps the queue.
  // Each view's content stays hidden (CSS: opacity 0 until .bg-ready) until its
  // background is loaded AND decoded, so nothing ever floats over a missing
  // backdrop.
  // The pinboard goes further, because a browser may draw text before it has
  // finished decoding a big picture that is already downloaded: its background
  // is a real <img decoding="sync"> ({ file, into }), and every item on it waits
  // for its own picture (holdUntilPictured). Order on screen: board, paper, text.
  const DETAIL_BGS = {
    'pinboard-detail': [{ file: 'pinboard-bg.webp', into: '.pinboard-bg-img' }],
    'terminal-detail': ['Mid_Monitor_v01.webp'],
    'profiles-detail': () => taipeiViewOpen()
      ? ['left monitor levelled_noMap.webp', 'Left Monitor_screenMapwithButton.webp', 'Mid_Monitor_TaipeiMap_withButton.webp']
      : ['left monitor levelled_noMap.webp', 'Left Monitor_screenMap.webp'],
    'notepad-detail': ['notebook-new.webp'],
    'cassette-detail': ['cassette player-bg.webp'],
    'safe-detail': ['safe-bg.webp', 'rotary dial-bg.webp', 'safe-opened-bg.webp'],
    'dossier-detail': ['dossier-desk.webp', 'dossier-desk-blur.webp'],
    'source-detail': ['3rdMonitor.webp?v=2'],
  };
  const VIEW_ORDER = ['pinboard-detail', 'terminal-detail', 'profiles-detail', 'notepad-detail', 'cassette-detail', 'safe-detail', 'dossier-detail', 'source-detail'];

  const bgPreloadPromises = {};

  // Load AND decode a view's background images, then mark the view ready.
  // decode() matters: onload alone leaves the pixels undecoded, so the big
  // background can paint several frames after the small, already-decoded
  // content. Returns a promise that settles when the view can be shown.
  function ensureViewBackgrounds(id, quiet) {
    let files = DETAIL_BGS[id];
    const el = document.getElementById(id);
    if (!files || !el) return Promise.resolve();
    if (typeof files === 'function') files = files();
    if (!bgPreloadPromises[id]) {
      const all = Promise.all(files.map(entry => new Promise(resolve => {
        const file = entry.file || entry;
        // { file, into }: load the picture into the <img> already in the page
        const img = (entry.into && el.querySelector(entry.into)) || new Image();
        if (quiet) img.fetchPriority = 'low';
        const settle = () => {
          img.onload = null;
          // decode() so the pixels are ready and the background paints in
          // the same frame the content fades in — but capped at 300ms,
          // because decode() may never settle in a hidden tab
          Promise.race([
            img.decode().catch(() => {}),
            new Promise(r => setTimeout(r, 300)),
          ]).then(resolve);
        };
        img.onload = settle;
        img.onerror = () => resolve(); // never block a view on a failed file
        img.src = 'assets/' + file;
        if (img.complete && img.naturalWidth) settle();
      })));
      // A stalled connection must not keep a view blank for ever
      bgPreloadPromises[id] = Promise.race([all, new Promise(r => setTimeout(r, 15000))]);
    }
    return bgPreloadPromises[id].then(() => el.classList.add('bg-ready'));
  }

  // Pictures that sit on a view (post-its, photos, tapes) are created with
  // their address parked in data-src while the desk picture is still loading,
  // so they do not compete with it. releaseImages() starts them.
  let holdImages = true;
  function heldSrc(url) {
    return (holdImages ? 'data-src' : 'src') + '="' + url + '"';
  }
  function setHeldSrc(img, url) {
    if (holdImages) img.dataset.src = url; else img.src = url;
  }
  function releaseImages(root) {
    const imgs = Array.from((root || document).querySelectorAll('img[data-src]'));
    return Promise.all(imgs.map(img => new Promise(resolve => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    })));
  }

  // A pinboard item (post-it, sketch, photo) stays hidden until its picture
  // has arrived, so the pin and the handwriting never show before the paper.
  // decoding="sync" makes the browser draw the picture in the same frame as
  // what is written on it. Call it before or right after the address is set.
  function holdUntilPictured(item, img) {
    if (!img) return;
    img.decoding = 'sync';
    if (img.getAttribute('src') && img.complete) return; // already here (redraw)
    item.classList.add('paper-wait');
    const show = () => item.classList.remove('paper-wait');
    img.addEventListener('load', show);
    img.addEventListener('error', show); // a missing picture must not hide the text for ever
  }

  function setupStagedLoading() {
    const bg = document.querySelector('.room-bg');
    const deskReady = new Promise(resolve => {
      if (!bg || (bg.complete && bg.naturalWidth)) return resolve();
      bg.addEventListener('load', resolve, { once: true });
      bg.addEventListener('error', resolve, { once: true });
      setTimeout(resolve, 8000);
    });
    deskReady.then(async () => {
      // The handwriting fonts, so the post-its are written once, in the right hand
      if (document.fonts && document.fonts.load) {
        document.fonts.load("16px 'Festigan'"); document.fonts.load("16px 'Catlove'");
        const zh = { 'zh-TW': ['KanaputzHandTC', 'KanaputzMTC', 'KanaputzScreenTC'], 'zh-CN': ['KanaputzHandSC', 'KanaputzMSC', 'KanaputzScreenSC'] }[document.documentElement.getAttribute('data-lang')];
        if (zh) zh.forEach(f => document.fonts.load(`16px '${f}'`, '\u4ed6\u4e00'));
      }
      for (const id of VIEW_ORDER) {
        await ensureViewBackgrounds(id, true);
        await Promise.race([releaseImages(document.getElementById(id)), new Promise(r => setTimeout(r, 15000))]);
      }
      // From here on new pictures (wave change, redraws) load straight away
      holdImages = false;
      releaseImages();
    });
  }

  // ===== THE DESK PICTURE =====
  // Two sizes of each render: 1920 px and 3840 px. The browser chooses (srcset + sizes)
  // from the width of the picture on screen times the screen's density: an ordinary
  // 1x screen takes the 1920 file. Touch screens are told twice the width, because
  // the desk is small there and people pinch it larger: they take the 3840 file.
  const ROOM_V = '?v=6';
  const ROOM_SIZES = '(pointer: coarse) 200vw, min(100vw, 177.78vh)';
  function roomSrcset(name) {
    return 'assets/' + name + '-1920.webp' + ROOM_V + ' 1920w, assets/' + name + '.webp' + ROOM_V + ' 3840w';
  }

  // ===== WAVE UNLOCK NOTIFICATION =====
  function subtleWaveNotification(wave) {
    // Room light flicker
    const roomLight = document.querySelector('.room-light');
    if (roomLight) {
      roomLight.classList.add('wave-shift');
      setTimeout(() => roomLight.classList.remove('wave-shift'), 1800);
    }

    // Pulsing LED on terminal hotspot — "new data available"
    const terminalZone = document.getElementById('zone-terminal');
    if (terminalZone) {
      const led = document.createElement('div');
      led.className = 'new-data-led';
      terminalZone.appendChild(led);
      setTimeout(() => led.remove(), 6000);
    }
  }

  function updateRoomBackground() {
    const bg = document.querySelector('.room-bg');
    if (!bg) return;
    // Four renders with the torch (wave 3+): safe closed/open x Source monitor
    // absent/present. Before the lamp's wave the room keeps the no-lamp picture
    // even if the safe has been opened (there is no opened-safe render without it).
    let name = 'room-bg_no-lamp';
    if (WaveSystem.isFeatureAvailable('uvLampObject')) {
      const monitor = WaveSystem.isFeatureAvailable('sourceMonitor');
      if (WaveSystem.isSafeOpened()) {
        name = monitor ? 'room-bg_safe-opened_monitor' : 'room-bg_safe-opened_no-monitor';
      } else {
        name = monitor ? 'room-bg_safe-closed_monitor' : 'room-bg-lamp';
      }
    }
    const srcset = roomSrcset(name);
    if (bg.getAttribute('srcset') !== srcset) {
      bg.sizes = ROOM_SIZES;
      bg.srcset = srcset;
      bg.src = 'assets/' + name + '.webp' + ROOM_V;
    }
  }

  function populateAll() {
    populateMap();
    populatePinboard();
    populateNotepad();
    populateCassette();
    populateSafe();
    populateSource();
    updateRoomBackground();
    updateGlow();
    // Redrawn while a view is open: its new pictures must not wait for the queue
    if (isDetailOpen) releaseImages(document.getElementById('detail-overlay'));
  }

  // ===== THE GLOW: everything this visitor has not opened =====
  // On the desk an object sparkles while it holds anything unopened; inside the pinboard,
  // the map and the tape stack each unopened item glows (class `unopened`), until it is
  // opened. Never the closed safe, the hidden UV lamp or what only the lamp shows.
  const unopenedIn = (arr) => WaveSystem.getVisibleContent(arr).some(it => it.uid && !WaveSystem.isOpened(it.uid));
  // What the opened safe holds now: the holding page, then the dossier
  const safeContentKey = () => WaveSystem.isFeatureAvailable('safeDossier') ? 'safe-dossier' : 'safe-teaser';

  function updateGlow() {
    const set = (id, on) => { const el = document.getElementById(id); if (el) el.classList.toggle('has-unopened', !!on); };
    const taipei = unopenedIn(SHILIN_DOTS);
    set('zone-terminal', unopenedIn(MAP_SIGHTINGS) || taipei);          // left monitor: the map
    set('zone-profiles', unopenedIn(SIGHTINGS));                         // centre monitor: the terminal
    set('zone-pinboard', unopenedIn(PINBOARD_ITEMS));
    set('zone-notepad', unopenedIn(JOURNAL_PAGES));
    set('zone-cassette', unopenedIn(CASSETTE_TAPES));
    set('zone-source', !WaveSystem.isOpened('source'));
    set('zone-safe', WaveSystem.isSafeOpened() && !WaveSystem.isOpened(safeContentKey()));
    set('map-zoom-btn', taipei);                                         // the Taipei button on the map
    updateJournalNext();
  }

  // ===== ZONE VISIBILITY =====
  // Show/hide hotspot zones based on current wave
  function updateZoneVisibility() {
    const wave = WaveSystem.getWave();

    // Safe: part of the desk from launch, dial usable from the start.
    const safezone = document.getElementById('zone-safe');
    if (safezone) safezone.style.display = '';

    // Source monitor: appears at Wave 5 (gallery bridge)
    const srcZone = document.getElementById('zone-source');
    if (srcZone) srcZone.style.display = wave >= 5 ? '' : 'none';

    // UV lamp hidden clickable: always present but only visible as subtle cursor hint
    updateUVLampClickable();
  }

  // ===== HOTSPOT CLICK HANDLING =====
  function setupHotspots() {
    document.querySelectorAll('.hotspot[data-target]').forEach(hotspot => {
      hotspot.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetId = hotspot.getAttribute('data-target');
        openDetail(targetId);
      });
    });
  }

  // ===== OPEN/CLOSE DETAIL VIEW =====
  function openDetail(targetId) {
    const overlay = document.getElementById('detail-overlay');
    const allContents = overlay.querySelectorAll('.detail-content');

    allContents.forEach(c => c.classList.remove('active'));

    const target = document.getElementById(targetId);
    if (!target) return;

    // This view now goes first: its background (content stays hidden until
    // it is loaded and decoded) and the pictures that sit on it
    ensureViewBackgrounds(targetId);
    releaseImages(target);
    if (targetId === 'source-detail') {
      askHub(true);   // fresh figures each time the monitor is opened
      WaveSystem.markOpened('source');
    }
    // The notebook opens at the first page not read yet
    if (targetId === 'notepad-detail') {
      const pages = WaveSystem.getVisibleContent(JOURNAL_PAGES);
      const firstUnread = pages.findIndex(p => !WaveSystem.isOpened(p.uid));
      if (firstUnread >= 0) journalSpreadIndex = Math.floor(firstUnread / pagesPerSpread);
    }
    // In front of the safe: have the dossier's picture ready before the door is clicked
    if (targetId === 'safe-detail') ensureViewBackgrounds('dossier-detail', true);

    target.classList.add('active');
    overlay.classList.remove('hidden');
    isDetailOpen = true;
    currentDetailId = targetId;
    if (targetId === 'notepad-detail') renderSpread();   // shows the page and counts it as read

    // Start terminal if opening terminal view
    if (targetId === 'terminal-detail') {
      const feedEl = document.getElementById('terminal-feed');
      if (terminal) terminal.stop();
      // Filter sightings by wave
      const visibleSightings = WaveSystem.getVisibleContent(SIGHTINGS);
      WaveSystem.markOpened(visibleSightings.map(s => s.uid));   // the terminal counts as read once opened
      terminal = new SightingTerminal(feedEl, visibleSightings);
      terminal.start();
    }
  }

  function closeDetail() {
    const overlay = document.getElementById('detail-overlay');
    overlay.classList.add('hidden');
    isDetailOpen = false;
    // tells the sign-in card which desk object was just closed (js/signin.js)
    document.dispatchEvent(new CustomEvent('kanaputz:closed', { detail: { view: currentDetailId } }));
    currentDetailId = null;

    if (terminal) {
      terminal.stop();
      terminal = null;
    }

    setTimeout(() => {
      overlay.querySelectorAll('.detail-content').forEach(c => c.classList.remove('active'));
    }, 400);

    updateRoomBackground();
    updateGlow();   // the safe may just have been opened

    // Flush any wave-triggered repopulate that was deferred
    if (pendingRepopulate) {
      pendingRepopulate = false;
      populateAll();
    }
  }

  function setupCloseButton() {
    document.getElementById('detail-close').addEventListener('click', closeDetail);
    document.getElementById('detail-overlay').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeDetail();
    });
  }

  function setupKeyboard() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isDetailOpen) closeDetail();
      if (e.key === 'ArrowLeft' && isDetailOpen) {
        const prevBtn = document.getElementById('journal-prev');
        if (prevBtn && prevBtn.offsetParent !== null) prevBtn.click();
        const dzPrev = document.getElementById('dossier-prev');
        if (dzPrev && dzPrev.offsetParent !== null) dzPrev.click();
      }
      if (e.key === 'ArrowRight' && isDetailOpen) {
        const nextBtn = document.getElementById('journal-next');
        if (nextBtn && nextBtn.offsetParent !== null) nextBtn.click();
        const dzNext = document.getElementById('dossier-next');
        if (dzNext && dzNext.offsetParent !== null) dzNext.click();
      }
      // Press D to toggle debug panel + hotspot borders
      if ((e.key === 'd' || e.key === 'D') && !isDetailOpen) {
        document.getElementById('room').classList.toggle('debug');
        document.getElementById('detail-overlay').classList.toggle('debug');
        WaveSystem.toggleDebugPanel();
      }
      // Hold Spacebar to reveal all hotspots
      if (e.key === ' ' && !isDetailOpen) {
        e.preventDefault();
        document.getElementById('room').classList.add('reveal');
      }
    });
    document.addEventListener('keyup', (e) => {
      if (e.key === ' ') {
        document.getElementById('room').classList.remove('reveal');
      }
    });

    // Mobile: tap on empty room area to briefly reveal sparkles
    document.getElementById('room').addEventListener('click', (e) => {
      if (!e.target.closest('.zone') && !isDetailOpen) {
        const room = document.getElementById('room');
        room.classList.add('reveal');
        setTimeout(() => room.classList.remove('reveal'), 1500);
      }
    });

    // Touch devices: triple-tap on room to toggle debug mode
    let debugTapCount = 0;
    let debugTapTimer = null;
    document.getElementById('room').addEventListener('touchend', (e) => {
      if (isDetailOpen || e.target.closest('.zone') || e.target.closest('.desk-strip')) return;
      debugTapCount++;
      clearTimeout(debugTapTimer);
      debugTapTimer = setTimeout(() => { debugTapCount = 0; }, 500);
      if (debugTapCount >= 3) {
        debugTapCount = 0;
        clearTimeout(debugTapTimer);
        document.getElementById('room').classList.toggle('debug');
        document.getElementById('detail-overlay').classList.toggle('debug');
        WaveSystem.toggleDebugPanel();
      }
    });

    // Debug cursor position indicator — shows % coordinates relative to
    // the hovered element's offset parent (the nearest positioned ancestor).
    const cursorInfo = document.createElement('div');
    cursorInfo.id = 'debug-cursor-info';
    cursorInfo.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.85);color:#0f0;font:bold 13px monospace;padding:4px 12px;border-radius:4px;z-index:99999;pointer-events:none;display:none;white-space:nowrap;';
    document.body.appendChild(cursorInfo);

    document.addEventListener('mousemove', (e) => {
      const isDebug = document.getElementById('room')?.classList.contains('debug');
      if (!isDebug) { cursorInfo.style.display = 'none'; return; }
      cursorInfo.style.display = 'block';

      // Find the nearest positioned container for % calculation
      let container = e.target;
      while (container && container !== document.body) {
        const pos = getComputedStyle(container).position;
        if (pos === 'relative' || pos === 'absolute' || pos === 'fixed') break;
        container = container.parentElement;
      }
      if (!container || container === document.body) container = document.documentElement;

      const rect = container.getBoundingClientRect();
      const xPct = ((e.clientX - rect.left) / rect.width * 100).toFixed(1);
      const yPct = ((e.clientY - rect.top) / rect.height * 100).toFixed(1);

      // Also show which element/class we're over
      const tag = e.target.tagName.toLowerCase();
      const cls = e.target.className && typeof e.target.className === 'string'
        ? '.' + e.target.className.split(' ').filter(Boolean).slice(0, 2).join('.')
        : '';
      const containerId = container.id ? '#' + container.id : container.className?.split(' ')[0] || tag;

      cursorInfo.textContent = `${xPct}% / ${yPct}%  in ${containerId}  [${tag}${cls}]`;
    });
  }

  // ===== SIGHTINGS MAP (dynamic dots from MAP_SIGHTINGS) =====
  function populateMap() {
    const mapScreen = document.getElementById('map-screen');
    const mapInfo = document.getElementById('map-info');
    if (!mapScreen || !mapInfo) return;

    // Reset zoom state on repopulate (e.g. wave change while the Taipei
    // view was open last) — otherwise its screen/buttons leak into the
    // rebuilt global view
    if (mapZoomActive) zoomToGlobal();

    // Map overlay on the empty monitor screen — W3+ shows the Taipei button variant
    updateMapOverlay();

    // Clear existing dots
    mapScreen.querySelectorAll('.map-dot').forEach(d => d.remove());

    const visibleDots = WaveSystem.getVisibleContent(MAP_SIGHTINGS);

    visibleDots.forEach(dot => {
      const el = document.createElement('div');
      el.className = 'map-dot' + mapDotAgeClass(dot);
      el.style.left = dot.left;
      el.style.top = dot.top;
      el.setAttribute('data-id', dot.id);
      el.setAttribute('data-city', dot.city);
      if (!WaveSystem.isOpened(dot.uid)) el.classList.add('unopened');

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        el.classList.remove('unopened');
        WaveSystem.markOpened(dot.uid);

        // Build info panel
        let html = `
          <div class="map-info-date">[${dot.date} ${dot.time} UTC]</div>
          <div class="map-info-location">${dot.city} — ${dot.location}</div>
          <div class="map-info-desc">${dot.description}</div>
        `;
        mapInfo.innerHTML = html;
        mapInfo.classList.add('active');
      });

      mapScreen.appendChild(el);
    });

    // Click on monitor (not a dot) closes the info panel
    const monitor = document.querySelector('.map-monitor');
    if (monitor && !monitor._mapClickBound) {
      monitor.addEventListener('click', () => {
        mapInfo.classList.remove('active');
      });
      monitor._mapClickBound = true;
    }

    // Shilin zoom controls
    setupMapZoom();
  }

  let mapZoomActive = false;

  // Dots from earlier waves fade, so the brightest dots are always the most recent sightings
  function mapDotAgeClass(dot) {
    // ...and inside a wave they fade day by day
    const waves = WaveSystem.getWave() - dot.wave;
    const days = WaveSystem.getItemAgeDays(dot);
    if (waves >= 2 || days >= 7) return ' map-dot-older';
    if (waves === 1 || days >= 4) return ' map-dot-old';
    if (days >= 2) return ' map-dot-fading';
    return '';
  }

  // The Taipei view (button + detail map) opens with its first visible dot:
  // Wave 3, day 4 — until then nothing on the map names the destination.
  function taipeiViewOpen() {
    return WaveSystem.getVisibleContent(SHILIN_DOTS).length > 0;
  }

  // Global map overlay (Taipei-button variant once the Taipei view is open)
  function updateMapOverlay() {
    const mapOverlay = document.getElementById('map-overlay');
    if (!mapOverlay) return;
    const mapFile = taipeiViewOpen()
      ? 'Left Monitor_screenMapwithButton.webp'
      : 'Left Monitor_screenMap.webp';
    mapOverlay.style.backgroundImage = `url('assets/${mapFile}')`;
  }

  function setupMapZoom() {
    const zoomBtn = document.getElementById('map-zoom-btn');
    const zoomOutBtn = document.getElementById('map-zoom-out');
    if (!zoomBtn || !zoomOutBtn) return;

    // Show zoom button from Wave 3+ (Shilin zoom introduced in W3, v12)
    if (taipeiViewOpen()) {
      if (!mapZoomActive) zoomBtn.classList.add('visible');
    } else {
      zoomBtn.classList.remove('visible');
      zoomOutBtn.classList.remove('visible');
      if (mapZoomActive) zoomToGlobal();
    }

    if (!zoomBtn._bound) {
      zoomBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        zoomToShilin();
      });
      zoomBtn._bound = true;
    }
    if (!zoomOutBtn._bound) {
      zoomOutBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        zoomToGlobal();
      });
      zoomOutBtn._bound = true;
    }
  }

  function zoomToShilin() {
    mapZoomActive = true;
    const mapScreen = document.getElementById('map-screen');
    const shilinScreen = document.getElementById('map-shilin');
    const mapInfo = document.getElementById('map-info');
    const zoomBtn = document.getElementById('map-zoom-btn');
    const zoomOutBtn = document.getElementById('map-zoom-out');

    mapScreen.style.display = 'none';
    mapInfo.classList.remove('active');
    zoomBtn.classList.remove('visible');
    zoomOutBtn.classList.add('visible');

    // Swap the overlay to the Taipei detail map (has baked-in Global Map button)
    const mapOverlay = document.getElementById('map-overlay');
    if (mapOverlay) mapOverlay.style.backgroundImage = "url('assets/Mid_Monitor_TaipeiMap_withButton.webp')";

    // Populate Shilin dots
    shilinScreen.innerHTML = '';

    // Add Shilin dots
    const visibleDots = WaveSystem.getVisibleContent(SHILIN_DOTS);
    visibleDots.forEach(dot => {
      const el = document.createElement('div');
      el.className = 'map-dot' + (dot.isSource ? ' source-dot' + (dot.id === 'source-revealed' ? ' source-dot-resolved' : '') : mapDotAgeClass(dot));
      el.style.left = dot.left;
      el.style.top = dot.top;
      if (!WaveSystem.isOpened(dot.uid)) el.classList.add('unopened');

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        el.classList.remove('unopened');
        WaveSystem.markOpened(dot.uid);
        let html = `
          <div class="map-info-date">[${dot.date} ${dot.time} UTC]</div>
          <div class="map-info-location">${dot.location}</div>
          <div class="map-info-desc">${dot.description}</div>
        `;
        mapInfo.innerHTML = html;
        mapInfo.classList.add('active');
      });

      shilinScreen.appendChild(el);
    });

    shilinScreen.classList.add('active');
  }

  function zoomToGlobal() {
    mapZoomActive = false;
    const mapScreen = document.getElementById('map-screen');
    const shilinScreen = document.getElementById('map-shilin');
    const mapInfo = document.getElementById('map-info');
    const zoomBtn = document.getElementById('map-zoom-btn');
    const zoomOutBtn = document.getElementById('map-zoom-out');

    shilinScreen.classList.remove('active');
    mapScreen.style.display = '';
    mapInfo.classList.remove('active');
    zoomOutBtn.classList.remove('visible');
    if (taipeiViewOpen()) zoomBtn.classList.add('visible');

    updateMapOverlay();
  }

  // ===== PINBOARD ZOOM HELPER =====
  function zoomPinboardItem(el, zoomClass) {
    const overlay = document.querySelector('.postit-overlay');
    if (el.classList.contains(zoomClass)) {
      // Restore original inline styles
      el.style.transform = el.dataset.originalTransform || '';
      el.style.top = el.dataset.originalTop || '';
      el.style.left = el.dataset.originalLeft || '';
      el.classList.remove(zoomClass);
      if (overlay) overlay.classList.remove('active');
      document.querySelector('.pinboard-full')?.classList.remove('uv-has-zoom');
    } else {
      // Unzoom any other zoomed items
      document.querySelectorAll('.full-postit.zoomed, .sketch-zoomed-active').forEach(p => {
        if (p.dataset.originalTransform !== undefined) {
          p.style.transform = p.dataset.originalTransform;
          p.style.top = p.dataset.originalTop || '';
          p.style.left = p.dataset.originalLeft || '';
        }
        p.classList.remove('zoomed', 'sketch-zoomed-active');
        p.querySelectorAll('.postit-uv-content').forEach(uv => uv.classList.remove('uv-revealed'));
      });
      // Save and clear inline styles so CSS class takes effect
      el.dataset.originalTransform = el.style.transform;
      el.dataset.originalTop = el.style.top;
      el.dataset.originalLeft = el.style.left;
      el.style.transform = '';
      el.style.top = '';
      el.style.left = '';
      el.classList.add(zoomClass);
      // enlarged = opened: the glow stops for good
      el.classList.remove('unopened');
      if (el.dataset.uid) WaveSystem.markOpened(el.dataset.uid);
      if (overlay) overlay.classList.add('active');
      if (uvActive) {
        const board = document.querySelector('.pinboard-full');
        board?.classList.add('uv-has-zoom');
        // Under a finger the light goes onto the opened item (the middle of the screen): left where
        // the finger tapped, the item opened in the dark and was not seen (1 Jan 2027). Touch only
        if (board && uvTouch) updateUVRadius({ clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 }, board, true);
      }
    }
  }


  // ===== PINBOARD (merged: post-its + sketches + photos) =====
  function populatePinboard() {
    const surface = document.getElementById('pinboard-surface');
    if (!surface) return;

    // Clear existing
    surface.innerHTML = '';

    const visibleItems = WaveSystem.getVisibleContent(PINBOARD_ITEMS);

    visibleItems.forEach((item, i) => {
      if (item.type === 'postit') {
        const imgFile = item.asset;
        const div = document.createElement('div');
        div.className = 'full-postit';
        if (item.author === 'm') div.classList.add('postit-m');
        div.style.transform = `rotate(${item.rotation}deg)`;
        div.style.top = item.position.top;
        div.style.left = item.position.left;

        // Post-it background as <img> to preserve aspect ratio
        const bgImg = document.createElement('img');
        bgImg.className = 'postit-bg';
        setHeldSrc(bgImg, `assets/${imgFile}`);
        holdUntilPictured(div, bgImg);
        bgImg.alt = '';
        bgImg.draggable = false;
        // Scale up square/wide images so they match the visual width of portrait ones
        bgImg.onload = function() {
          const ratio = this.naturalWidth / this.naturalHeight;
          if (ratio > 0.9) {
            // Square or wide image — scale up width to match visual mass of portrait post-its
            div.style.setProperty('--pw', (ratio > 0.95) ? '11cqw' : '10.5cqw');
          }
        };
        div.appendChild(bgImg);

        // Inner content wrapper
        const inner = document.createElement('div');
        inner.className = 'postit-inner';

        // Push-pin
        const pin = document.createElement('div');
        pin.className = 'pin-thumb';
        inner.appendChild(pin);

        const textSpan = document.createElement('span');
        textSpan.textContent = item.text;
        inner.appendChild(textSpan);

        if (item.author === 'm') {
          const sig = document.createElement('div');
          sig.className = 'postit-sig';
          sig.textContent = '— M.';
          inner.appendChild(sig);
        }

        // Embed UV content inside the inner content (inline with text)
        if (item.id) {
          const uvItems = WaveSystem.getVisibleContent(PINBOARD_UV).filter(uv => uv.postitId === item.id);
          if (uvItems.length > 0) {
            div.dataset.hasUv = 'true';
            uvItems.forEach(uv => {
              const uvEl = document.createElement('div');
              uvEl.className = 'postit-uv-content';
              uvEl.textContent = uv.text;
              inner.appendChild(uvEl);
            });
          }
        }

        div.appendChild(inner);

        div.addEventListener('click', (e) => {
          e.stopPropagation();
          zoomPinboardItem(div, 'zoomed');
        });
        div.dataset.uid = item.uid;
        if (!WaveSystem.isOpened(item.uid)) div.classList.add('unopened');
        surface.appendChild(div);

      } else if (item.type === 'sketch') {
        const div = document.createElement('div');
        div.className = 'pinboard-sketch pinboard-sketch-half';
        div.style.top = item.position.top;
        div.style.left = item.position.left;
        div.style.transform = `rotate(${item.rotation}deg)`;
        div.innerHTML = `
          <div class="pin-thumb"></div>
          <img ${heldSrc(`assets/${item.image}`)} alt="${item.label}" class="pinboard-sketch-img"/>
          <div class="pinboard-sketch-label">${item.label}</div>
        `;
        holdUntilPictured(div, div.querySelector('img'));
        div.addEventListener('click', (e) => {
          e.stopPropagation();
          zoomPinboardItem(div, 'sketch-zoomed-active');
        });
        div.dataset.uid = item.uid;
        if (!WaveSystem.isOpened(item.uid)) div.classList.add('unopened');
        surface.appendChild(div);

      } else if (item.type === 'photo') {
        const div = document.createElement('div');
        div.style.top = item.position.top;
        div.style.left = item.position.left;
        div.style.transform = `rotate(${item.rotation}deg)`;
        // A photo is just its image — any writing is in the picture
        div.className = 'pinboard-sketch';
        div.innerHTML = `
          <div class="pin-thumb"></div>
          <img ${heldSrc(`assets/${item.image}`)} alt="${item.label || ''}" class="pinboard-sketch-img"/>
        `;
        holdUntilPictured(div, div.querySelector('img'));
        if (item.size === 'small') div.classList.add('pinboard-print-small');
        if (item.size === 'medium') div.classList.add('pinboard-print-medium');
        div.addEventListener('click', (e) => {
          e.stopPropagation();
          zoomPinboardItem(div, 'sketch-zoomed-active');
        });
        div.dataset.uid = item.uid;
        if (!WaveSystem.isOpened(item.uid)) div.classList.add('unopened');
        surface.appendChild(div);

      }
    });

    // Overlay to close zoomed items
    let overlay = surface.parentElement.querySelector('.postit-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'postit-overlay';
      document.getElementById('pinboard-detail').appendChild(overlay);
    }
    overlay.addEventListener('click', () => {
      document.querySelectorAll('.full-postit.zoomed, .sketch-zoomed-active').forEach(p => {
        // Restore saved inline styles before removing zoom class
        if (p.dataset.originalTransform !== undefined) {
          p.style.transform = p.dataset.originalTransform;
          p.style.top = p.dataset.originalTop || '';
          p.style.left = p.dataset.originalLeft || '';
        }
        p.style.webkitMaskImage = '';
        p.style.maskImage = '';
        p.classList.remove('zoomed', 'sketch-zoomed-active');
        p.querySelectorAll('.postit-uv-content').forEach(uv => uv.classList.remove('uv-revealed'));
      });
      overlay.classList.remove('active');
      document.querySelector('.pinboard-full')?.classList.remove('uv-has-zoom');
    });

  }

  // ===== JOURNAL (page-flip notebook, wave-filtered) =====
  function populateNotepad() {
    const book = document.getElementById('journal-book');
    if (!book) return;

    const hasHoverDevice = window.matchMedia('(any-hover: hover)').matches;
    const isMobileTouch = !hasHoverDevice;
    const isNarrow = window.matchMedia('(max-width: 768px)');
    const notebookOuter = document.querySelector('.notebook-outer');

    function updatePageMode() {
      const singlePage = isMobileTouch || isNarrow.matches;
      pagesPerSpread = singlePage ? 1 : 2;
      if (notebookOuter) notebookOuter.classList.toggle('single-page', singlePage);
      document.getElementById('notepad-detail').classList.toggle('one-page', singlePage);
    }
    updatePageMode();

    if (!isNarrow._boundChange) {
      isNarrow.addEventListener('change', () => {
        updatePageMode();
        journalSpreadIndex = 0;
        renderSpread();
      });
      isNarrow._boundChange = true;
    }

    journalSpreadIndex = 0;
    renderSpread();

    // Only bind nav buttons once
    const prevBtn = document.getElementById('journal-prev');
    const nextBtn = document.getElementById('journal-next');
    if (!prevBtn._bound) {
      prevBtn.addEventListener('click', () => {
        if (journalSpreadIndex > 0) {
          flipPage('right', () => { journalSpreadIndex--; renderSpread(); });
        }
      });
      prevBtn._bound = true;
    }
    if (!nextBtn._bound) {
      nextBtn.addEventListener('click', () => {
        const pages = WaveSystem.getVisibleContent(JOURNAL_PAGES);
        const totalSpreads = Math.ceil(pages.length / pagesPerSpread);
        if (journalSpreadIndex < totalSpreads - 1) {
          flipPage('left', () => { journalSpreadIndex++; renderSpread(); });
        }
      });
      nextBtn._bound = true;
    }

    // Swipe support for mobile
    if (!book._swipeBound) {
      let startX = 0, startY = 0;
      book.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      }, { passive: true });
      book.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) document.getElementById('journal-next').click();
          else document.getElementById('journal-prev').click();
        }
      }, { passive: true });
      book._swipeBound = true;
    }
  }

  // Journal ink markers from notepad-content-map.docx: [black] [later] [u] [x]
  function inkMarkup(text) {
    return text.replace(/\[(black|later|u|x)\]([\s\S]*?)\[\/\1\]/g, '<span class="ink-$1">$2</span>');
  }

  function renderSpread() {
    const book = document.getElementById('journal-book');
    if (!book) return;

    const pages = WaveSystem.getVisibleContent(JOURNAL_PAGES);
    const totalSpreads = Math.ceil(pages.length / pagesPerSpread);
    // Never past the last written page (quick clicks during a page turn each
    // ask for one more page) nor before the first
    journalSpreadIndex = Math.max(0, Math.min(journalSpreadIndex, totalSpreads - 1));
    const startIndex = journalSpreadIndex * pagesPerSpread;

    let html = '<div class="journal-spread">';
    for (let i = 0; i < pagesPerSpread; i++) {
      const entryIndex = startIndex + i;
      const side = (pagesPerSpread === 2) ? (i === 0 ? 'left' : 'right') : '';

      if (entryIndex < pages.length) {
        const entry = pages[entryIndex];

        let contentHtml = `<div class="notebook-date">${entry.date}</div>`;
        contentHtml += `<div class="notebook-text">${inkMarkup(entry.text)}</div>`;
        if (entry.marginNote) {
          contentHtml += `<div class="notebook-margin-note">${inkMarkup(entry.marginNote)}</div>`;
        }

        html += `
          <div class="journal-page ${side} journal-font-researcher">
            <div class="journal-page-content">
              ${contentHtml}
            </div>
            <div class="journal-page-number">${entry.page}</div>
          </div>`;
      } else {
        html += `<div class="journal-page ${side}"><div class="journal-page-content"></div></div>`;
      }
    }
    html += '</div>';
    book.innerHTML = html;

    // Update counter
    const countEl = document.getElementById('journal-count');
    if (pagesPerSpread === 2) {
      const left = startIndex + 1;
      const right = Math.min(startIndex + 2, pages.length);
      countEl.textContent = left === right ? `${left} / ${pages.length}` : `${left}–${right} / ${pages.length}`;
    } else {
      countEl.textContent = `${startIndex + 1} / ${pages.length}`;
    }

    document.getElementById('journal-prev').disabled = (journalSpreadIndex === 0);
    document.getElementById('journal-next').disabled = (journalSpreadIndex >= totalSpreads - 1);

    // A page counts as read once it has been shown (only while the notebook is open)
    if (document.getElementById('notepad-detail').classList.contains('active') && isDetailOpen) {
      WaveSystem.markOpened(pages.slice(startIndex, startIndex + pagesPerSpread).map(p => p.uid));
    }
    updateJournalNext();

    // One-page mode scrolls: a new page starts at its top
    const outer = document.querySelector('.notebook-outer');
    if (outer) outer.scrollTop = 0;
  }

  // The "next" arrow glows while unread pages lie further on
  function updateJournalNext() {
    const next = document.getElementById('journal-next');
    if (!next) return;
    const pages = WaveSystem.getVisibleContent(JOURNAL_PAGES);
    const after = (journalSpreadIndex + 1) * pagesPerSpread;
    next.classList.toggle('has-unopened', pages.slice(after).some(p => !WaveSystem.isOpened(p.uid)));
  }

  function flipPage(direction, onMidpoint) {
    const spread = document.querySelector('.journal-spread');
    if (!spread) return;
    const animClass = direction === 'left' ? 'flip-left' : 'flip-right';
    spread.classList.add(animClass);
    setTimeout(() => { if (onMidpoint) onMidpoint(); }, 300);
    setTimeout(() => {
      const s = document.querySelector('.journal-spread');
      if (s) s.classList.remove(animClass);
    }, 620);
  }

  // ===== CASSETTE PLAYER =====
  // Map tape IDs to image assets
  const TAPE_IMAGES = { 'T-01': 'tape1.webp', 'T-02': 'tape2.webp', 'T-03': 'tape3.webp', 'T-04': 'tape4.webp', 'T-05': 'tape5.webp' };
  const TAPE_LABELS = { 'T-01': 'tape1 label.png', 'T-02': 'tape2 label.png', 'T-03': 'tape3 label.png', 'T-04': 'tape4 label.png', 'T-05': 'tape5 label.png' };

  function populateCassette() {
    const stack = document.getElementById('cassette-tape-stack');
    if (!stack) return;

    stack.innerHTML = '';

    const visibleTapes = WaveSystem.getVisibleContent(CASSETTE_TAPES);

    visibleTapes.forEach(tape => {
      const img = document.createElement('img');
      img.className = 'cassette-tape-thumb';
      setHeldSrc(img, `assets/${TAPE_IMAGES[tape.id]}`);
      img.alt = tape.label;
      img.title = tape.label;
      if (tape.id === currentCassetteId) img.classList.add('active');
      img.dataset.uid = tape.uid;
      if (!WaveSystem.isOpened(tape.uid)) img.classList.add('unopened');
      img.addEventListener('click', () => loadTape(tape));
      stack.appendChild(img);
    });

    // Setup controls (once)
    const playBtn = document.getElementById('cassette-play');
    const stopBtn = document.getElementById('cassette-stop');
    const rewindBtn = document.getElementById('cassette-rewind');
    if (playBtn && !playBtn._bound) {
      playBtn.addEventListener('click', () => {
        if (!currentCassetteId) return;
        playBtn.classList.add('active');
        // a tape counts as opened once it has been started
        const tape = CASSETTE_TAPES.find(t => t.id === currentCassetteId);
        if (tape) {
          WaveSystem.markOpened(tape.uid);
          document.querySelectorAll('.cassette-tape-thumb').forEach(img => {
            if (img.dataset.uid === tape.uid) img.classList.remove('unopened');
          });
        }
      });
      stopBtn.addEventListener('click', () => {
        playBtn.classList.remove('active');
      });
      rewindBtn.addEventListener('click', () => {
        playBtn.classList.remove('active');
      });
      playBtn._bound = true;
    }
    if (isDetailOpen) releaseImages(stack);
  }

  function loadTape(tape) {
    currentCassetteId = tape.id;
    const loadedTape = document.getElementById('cassette-loaded-tape');

    // Show tape label on top of player
    if (loadedTape) {
      loadedTape.innerHTML = `<img src="assets/${TAPE_LABELS[tape.id]}" alt="${tape.label}">`;
    }

    // Highlight active tape in stack
    document.querySelectorAll('.cassette-tape-thumb').forEach(img => {
      img.classList.toggle('active', img.alt === tape.label);
    });

    // Stop any playback
    document.getElementById('cassette-play')?.classList.remove('active');
  }

  // ===== SAFE + DOSSIER =====
  // The combination is not stored anywhere in the site. The dossier is
  // encrypted with a key derived from it (slow PBKDF2, so trying all 10^6
  // combinations offline is expensive); a successful decrypt IS the check.
  let safeDossierData = null;  // decrypted dossier, memory only
  const b64ToBytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const bytesToB64 = u8 => btoa(String.fromCharCode(...u8));

  async function decryptDossierWith(rawKey) {
    const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt']);
    const read = async (enc) => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(enc.iv) }, key, b64ToBytes(enc.data))));
    // The English dossier is the check of the combination; the Chinese one (same key) is shown
    // in its place when the site is in Chinese and that version exists
    const english = await read(SAFE_DOSSIER_ENC);
    const zh = (typeof SAFE_DOSSIER_ZH !== 'undefined') && SAFE_DOSSIER_ZH[document.documentElement.getAttribute('data-lang')];
    if (zh) { try { return await read(zh); } catch (e) { /* falls back to English */ } }
    return english;
  }

  // Resolves to the derived key (base64) if the numbers open the safe, else null.
  async function tryUnlockSafe(numbers) {
    try {
      const base = await crypto.subtle.importKey(
        'raw', new TextEncoder().encode(numbers.join('-')), 'PBKDF2', false, ['deriveBits']);
      const rawKey = new Uint8Array(await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: b64ToBytes(SAFE_DOSSIER_ENC.salt), iterations: SAFE_DOSSIER_ENC.iterations, hash: 'SHA-256' },
        base, 256));
      safeDossierData = await decryptDossierWith(rawKey);
      return bytesToB64(rawKey);
    } catch (e) {
      return null;
    }
  }

  async function loadDossier() {
    if (safeDossierData) return safeDossierData;
    const stored = WaveSystem.getSafeKey();
    if (!stored) return null;
    try {
      safeDossierData = await decryptDossierWith(b64ToBytes(stored));
    } catch (e) {
      return null;
    }
    return safeDossierData;
  }

  // Debug panel "OPEN SAFE": there is no bypass — it needs the combination too.
  document.addEventListener('debugsafeunlock', async () => {
    const input = window.prompt('Safe combination (three numbers):');
    if (!input) return;
    const nums = input.split(/[^0-9]+/).filter(Boolean).map(Number);
    const key = nums.length === 3 ? await tryUnlockSafe(nums) : null;
    if (!key) { window.alert('Wrong combination.'); return; }
    WaveSystem.trackEngagement('safe', key);
    const safeView = document.getElementById('safe-detail');
    if (isDetailOpen && safeView && safeView.classList.contains('active')) {
      // Standing in front of the safe: it opens the way it does with the dial
      const display = document.getElementById('safe-display');
      if (display) { display.textContent = tr('ui.safe.granted', 'ACCESS GRANTED'); display.classList.add('granted'); }
      setTimeout(playSafeOpening, 600);
    } else if (isDetailOpen) pendingRepopulate = true; else populateAll();
  });

  let safeDialValue = 0;      // current number the dial points to (0-99)
  let safeCodeEntries = [];    // numbers confirmed so far
  let safeDialRotation = 0;    // visual rotation in degrees
  let safeDoorClickable = false; // flag: door click opens dossier
  // The opening film is downloaded whole before it is played, and played from
  // memory: played straight from the server it stalls whenever the connection
  // is slower than the film (5 Mbit/s) and the door opens in jerks.
  let safeFilm = null;           // promise of a blob: address, or null if it could not be fetched
  function fetchSafeFilm() {
    if (!safeFilm) {
      const get = () => fetch('assets/safe-opening.mp4')
        .then(r => r.ok ? r.blob() : Promise.reject(new Error('film ' + r.status)));
      safeFilm = get().catch(get)             // a dropped connection: one more try
        .then(blob => URL.createObjectURL(blob))
        .catch(() => { safeFilm = null; return null; });
    }
    return safeFilm;
  }
  let safeDragging = false;
  let safeDragStart = 0;
  let safeRotationStart = 0;

  function populateSafe() {
    const container = document.getElementById('safe-container');
    if (!container) return;

    const display = document.getElementById('safe-display');
    if (!display) return;

    // Reset state from any previous session
    const door = document.getElementById('safe-door');
    container.classList.remove('safe-dial-active');
    safeDoorClickable = false;
    if (door) {
      door.classList.remove('safe-door-opened', 'safe-door-animating');
      // Remove any lingering video
      const oldVideo = door.querySelector('.safe-opening-video');
      if (oldVideo) oldVideo.remove();
      // Attach persistent click listener once (uses flag to decide action)
      if (!door._safeDoorListener) {
        door.addEventListener('click', () => {
          if (!safeDoorClickable) return;
          renderDossier();   // the dossier opens as its own view, on the desk
        });
        door._safeDoorListener = true;
      }
    }
    const handle = document.getElementById('safe-handle');
    if (handle) handle.classList.remove('turned');
    safeCodeEntries = [];
    safeDialValue = 0;
    safeDialRotation = 0;
    // Reset dial rotation visually
    const dial = document.getElementById('safe-dial');
    if (dial) {
      dial.style.transform = 'rotate(0deg)';
    }

    // Already opened — show opened safe background, click to view dossier
    if (WaveSystem.isSafeOpened()) {
      display.textContent = tr('ui.safe.open', 'OPEN');
      const door = document.getElementById('safe-door');
      door.classList.add('safe-door-opened');
      safeDoorClickable = true;
      return;
    }

    display.textContent = tr('ui.safe.pull', 'PULL HANDLE\nTO CONFIRM');
    container.classList.add('safe-dial-active');
    setupSafeDial();
  }

  function setupSafeDial() {
    const dial = document.getElementById('safe-dial');
    if (!dial || dial._bound) return;

    // Render tick numbers around dial (every 5: 0, 5, 10, ... 55)
    const numbersEl = document.getElementById('safe-dial-numbers');
    if (numbersEl) {
      numbersEl.innerHTML = '';
      for (let i = 0; i < 100; i += 10) {
        const span = document.createElement('span');
        span.className = 'safe-dial-num';
        span.textContent = i;
        const angle = (i / 100) * 360;
        span.style.transform = `rotate(${angle}deg) translateY(-42px) rotate(-${angle}deg)`;
        numbersEl.appendChild(span);
      }
    }

    updateSafeDigitDisplay();

    // Scroll to rotate dial
    dial.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 1 : -1;
      safeDialRotation += delta * (360 / 100); // ~3.27 degrees per tick = 110 ticks per full rotation
      safeDialValue = ((Math.round(-safeDialRotation / (360 / 100)) % 100) + 100) % 100;
      dial.style.transform = `rotate(${safeDialRotation}deg)`;
      updateSafeCurrentNumber();
    }, { passive: false });

    // Drag to rotate (mouse)
    dial.addEventListener('mousedown', (e) => {
      safeDragging = true;
      safeDragStart = getAngleFromCenter(e, dial);
      safeRotationStart = safeDialRotation;
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!safeDragging) return;
      const angle = getAngleFromCenter(e, dial);
      const delta = angle - safeDragStart;
      safeDialRotation = safeRotationStart + delta;
      safeDialValue = ((Math.round(-safeDialRotation / (360 / 100)) % 100) + 100) % 100;
      dial.style.transform = `rotate(${safeDialRotation}deg)`;
      updateSafeCurrentNumber();
    });

    document.addEventListener('mouseup', () => { safeDragging = false; });

    // Drag to rotate (touch)
    dial.addEventListener('touchstart', (e) => {
      safeDragging = true;
      safeDragStart = getAngleFromCenter(e.touches[0], dial);
      safeRotationStart = safeDialRotation;
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!safeDragging) return;
      const angle = getAngleFromCenter(e.touches[0], dial);
      const delta = angle - safeDragStart;
      safeDialRotation = safeRotationStart + delta;
      safeDialValue = ((Math.round(-safeDialRotation / (360 / 100)) % 100) + 100) % 100;
      dial.style.transform = `rotate(${safeDialRotation}deg)`;
      updateSafeCurrentNumber();
    }, { passive: true });

    document.addEventListener('touchend', () => { safeDragging = false; });

    // Click the confirm area (handle) to lock in current number
    const handle = document.getElementById('safe-handle');
    if (handle) {
      handle.addEventListener('click', (e) => {
        e.stopPropagation(); // prevent bubbling to door
        if (safeCodeEntries.length >= 3) return;
        confirmSafeDigit();
      });
    }

    dial._bound = true;
  }

  function getAngleFromCenter(event, element) {
    const rect = element.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(event.clientY - cy, event.clientX - cx) * (180 / Math.PI);
  }

  function updateSafeCurrentNumber() {
    const hint = document.getElementById('safe-hint');
    if (hint) hint.textContent = String(safeDialValue).padStart(2, '0');
    updateSafeDigitDisplay();
  }

  function updateSafeDigitDisplay() {
    for (let i = 0; i < 3; i++) {
      const el = document.getElementById(`safe-digit-${i}`);
      if (el) {
        if (i < safeCodeEntries.length) {
          el.textContent = String(safeCodeEntries[i]).padStart(2, '0');
          el.classList.add('confirmed');
        } else if (i === safeCodeEntries.length) {
          el.textContent = String(safeDialValue).padStart(2, '0');
          el.classList.add('active');
          el.classList.remove('confirmed');
        } else {
          el.textContent = '??';
          el.classList.remove('confirmed', 'active');
        }
      }
    }
  }

  function confirmSafeDigit() {
    safeCodeEntries.push(safeDialValue);
    updateSafeDigitDisplay();
    fetchSafeFilm();   // from the first pull of the handle: ready by the time the door opens

    const display = document.getElementById('safe-display');

    if (safeCodeEntries.length < 3) {
      // Flash the handle to show number accepted
      const handle = document.getElementById('safe-handle');
      handle.classList.add('flash');
      setTimeout(() => handle.classList.remove('flash'), 300);
      display.textContent = tr('ui.safe.pull', 'PULL HANDLE\nTO CONFIRM');
      return;
    }

    // All 3 entered — check code (takes a moment: the key derivation is slow on purpose)
    display.textContent = tr('ui.safe.checking', 'CHECKING…');
    // Start fetching the opening film now, so it is ready when the check ends
    fetchSafeFilm();
    tryUnlockSafe(safeCodeEntries.slice()).then(key => finishSafeAttempt(key, display));
  }

  function makeSafeVideo(src) {
    const video = document.createElement('video');
    video.className = 'safe-opening-video';
    // Muted + inline, as attributes too: phones and Safari only start a film
    // by themselves when both are set on the element
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.preload = 'auto';
    video.src = src;
    return video;
  }

  // The door swings open on film. If the film cannot play (the browser refuses
  // to start it, or it does not arrive) the safe simply shows open — nobody is
  // left in front of a door that accepted the code and then did nothing.
  function playSafeOpening() {
    const display = document.getElementById('safe-display');
    // Wait for the whole film (usually here already: it is fetched from the first
    // pull of the handle), but never more than 12 seconds
    Promise.race([fetchSafeFilm(), new Promise(r => setTimeout(() => r(null), 12000))]).then(src => {
      if (!src) { populateSafe(); populateCassette(); return; }   // no film: the safe just shows open
      if (display) display.textContent = tr('ui.safe.granted', 'ACCESS GRANTED');
      startSafeFilm(src);
    });
  }

  function startSafeFilm(src) {
    const door = document.getElementById('safe-door');
    if (!door) return;
    const video = makeSafeVideo(src);
    let settled = false;
    let watchdog = null;
    const finish = (played) => {
      if (settled) return;
      settled = true;
      clearTimeout(watchdog);
      if (played) {
        // Stay on the last frame; a click on it shows the dossier
        video.pause();
        video.style.cursor = 'pointer';
        safeDoorClickable = true;
      } else {
        populateSafe();   // the safe is open now: draws it open and clickable
      }
    };
    door.appendChild(video);
    // Hide dial/handle/displays behind the video
    door.classList.add('safe-door-animating');
    video.addEventListener('ended', () => finish(true));
    video.addEventListener('error', () => finish(false));
    const started = video.play();
    if (started && started.catch) started.catch(() => finish(false));
    // Not moving after 8 seconds: do not keep waiting for it
    watchdog = setTimeout(() => { if (video.currentTime === 0) finish(false); }, 8000);
    populateCassette();
  }

  function finishSafeAttempt(key, display) {
    if (key) {
      display.textContent = tr('ui.safe.granted', 'ACCESS GRANTED');
      display.classList.add('granted');
      WaveSystem.trackEngagement('safe', key);
      setTimeout(playSafeOpening, 1000);
    } else {
      display.textContent = tr('ui.safe.denied', 'ACCESS DENIED');
      display.classList.add('denied');
      // Flash door red
      document.getElementById('safe-door').classList.add('denied-flash');
      setTimeout(() => {
        document.getElementById('safe-door').classList.remove('denied-flash');
        display.classList.remove('denied');
        safeCodeEntries = [];
        updateSafeDigitDisplay();
        display.textContent = tr('ui.safe.pull', 'PULL HANDLE\nTO CONFIRM');
      }, 2000);
    }
  }

  // ===== DOSSIER: typed pages =====
  // The dossier is typed, so it is laid out the way a typewriter does it: a
  // fixed number of characters per line and of lines per sheet. Pages are cut
  // by counting characters, never by measuring pixels, so every screen of the
  // same shape gets the same pages and the contents list can give page numbers.
  // the Chinese font behind the typewriter face (declared in style.css), or '' in English
  const ZH_TYPED = { 'zh-TW': 'KanaputzTypedTC', 'zh-CN': 'KanaputzTypedSC' }[document.documentElement.getAttribute('data-lang')] || '';
  const DOSSIER_FORMATS = {
    wide:   { cols: 54, rows: 36 },   // desks, tablets, phones held sideways
    narrow: { cols: 40, rows: 36 },   // narrow upright windows: bigger type, more pages
  };
  let dossierDoc = null;      // { title, sections } or the teaser
  let dossierFormat = null;
  let dossierPages = [];
  let dossierToc = [];        // [{ title, page }] — page is an index into dossierPages
  let dossierIndex = 0;
  // A section's last few lines are not sent to a sheet of their own: the sheet
  // before takes up to this many extra lines, typed a little closer together
  const DOSSIER_STRETCH = 3;
  let dossierInk = 0.6;       // widest line, in em per sheet — sets the font size

  // What a typewriter has: straight quotes, two hyphens for a dash
  const typed = t => KanaputzText.chinese ? String(t) : String(t)
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
    .replace(/\s*\u2014\s*/g, ' -- ').replace(/\u2013/g, '-').replace(/\u2026/g, '...')
    .replace(/\u00a0/g, ' ');

  const CJK = '\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef';
  const CJK_CLOSE = '，。！？；：、」』）》〉…—”’·';
  const CJK_OPEN = '「『（《〈“‘';
  // a run of Latin letters, or one Chinese character with the marks that must stay with it
  const TYPED_PARTS = new RegExp('[' + CJK_OPEN + ']*(?:[' + CJK + '\u3000-\u303f]|[^' + CJK + '\u3000-\u303f' + CJK_OPEN + CJK_CLOSE + ']+)[' + CJK_CLOSE + ']*|[' + CJK_OPEN + CJK_CLOSE + ']+', 'g');
  const CJK_WIDE = new RegExp('[' + CJK + '\u3000-\u303f' + CJK_OPEN + CJK_CLOSE + ']', 'g');
  const typedCols = s => s.length + (s.match(CJK_WIDE) || []).length;

  function wrapTyped(text, cols, first, rest) {
    first = first || ''; rest = rest || '';
    const lines = [];
    let line = first, empty = true;
    // Chinese: a character takes two columns and a line may end after any of them, but
    // never starts with closing punctuation, nor ends with an opening mark
    const pieces = [];
    typed(text).split(/\s+/).filter(Boolean).forEach(word => {
      const parts = word.match(TYPED_PARTS) || [word];
      parts.forEach((t, i) => pieces.push({ t, gap: i === 0 }));
    });
    pieces.forEach(({ t, gap }) => {
      const sp = (gap && !empty) ? ' ' : '';
      if (!empty && typedCols(line) + sp.length + typedCols(t) > cols) {
        lines.push(line);
        line = rest; empty = true;
      }
      line += (empty ? '' : sp) + t;
      empty = false;
    });
    if (!empty) lines.push(line);
    return lines;
  }

  function dossierBlocks(section, cols) {
    const closing = section.style === 'closing';
    const blocks = [];
    const add = (lines, cls, opts) => blocks.push(Object.assign(
      { lines: lines.map(t => ({ t, cls: cls || '' })) }, opts));
    if (!closing && section.title) add(wrapTyped(section.title.toUpperCase(), cols), 'dz-h1', { keep: true, gapAfter: 2 });
    (section.blocks || []).forEach(b => {
      if (closing) add([].concat(...(b.lines || [b.text]).map(l => wrapTyped(l, cols))), 'dz-center', { split: true });
      else if (b.type === 'h2') add(wrapTyped(b.text, cols), 'dz-h2', { keep: true, gapBefore: 2 });
      else if (b.type === 'dialogue') add(wrapTyped(b.text, cols, b.who + '  ', '    '), '', { split: true });
      else if (b.type === 'center') add(wrapTyped(b.text, cols), 'dz-center', { keep: true });
      else if (b.type === 'sig') add([typed(b.text).trim()], 'dz-right');
      else if (b.type === 'verse') add([].concat(...b.lines.map(l => wrapTyped(l, cols, '', '  '))), '', { split: true });
      else add(wrapTyped(b.text, cols), '', { split: true });
    });
    return blocks;
  }

  function paginateDossier(doc, fmt) {
    const pages = [];
    doc.sections.forEach(section => {
      const closing = section.style === 'closing';
      let page = { lines: [], closing };
      const turn = () => { pages.push(page); page = { lines: [], closing }; };
      const blocks = dossierBlocks(section, fmt.cols);
      let gapAfter = 1;
      blocks.forEach((block, i) => {
        let lines = block.lines;
        const gap = () => page.lines.length ? Math.max(gapAfter, block.gapBefore || 1) : 0;
        const room = () => fmt.rows - page.lines.length - gap();
        // A heading never sits alone at the foot of a page
        const next = blocks[i + 1];
        const wanted = lines.length + (block.keep && next ? (block.gapAfter || 1) + Math.min(3, next.lines.length) : 0);
        if (page.lines.length && wanted > room() && (!block.split || room() < 2)) turn();
        while (lines.length) {
          let take = Math.min(lines.length, room());
          // …and a paragraph never leaves one line behind or sends one line ahead
          if (take < lines.length && lines.length - take < 2) take = lines.length - 2;
          if (take < lines.length && take < 2 && page.lines.length) { turn(); continue; }
          if (take < 1) take = Math.min(lines.length, fmt.rows);
          for (let g = gap(); g > 0; g--) page.lines.push({ t: '', cls: '' });
          page.lines.push(...lines.slice(0, take));
          lines = lines.slice(take);
          if (lines.length) turn();
        }
        gapAfter = block.gapAfter || 1;
      });
      pages.push(page);
    });
    return { pages };
  }

  function buildDossier() {
    const fmt = DOSSIER_FORMATS[dossierFormat];
    dossierPages = []; dossierToc = [];
    if (!dossierDoc) return;
    // Cut each section on its own, so its first page is known
    const body = [];
    dossierDoc.sections.forEach(section => {
      let pages = paginateDossier({ sections: [section] }, fmt).pages;
      // A few lines left over: the sheet before them takes them in
      if (pages.length > 1 && pages[pages.length - 1].lines.length <= DOSSIER_STRETCH + 1) {
        for (let more = 1; more <= DOSSIER_STRETCH; more++) {
          const tried = paginateDossier({ sections: [section] }, Object.assign({}, fmt, { rows: fmt.rows + more })).pages;
          if (tried.length < pages.length) { pages = tried; break; }
        }
      }
      dossierToc.push({ title: section.title, offset: body.length });
      body.push(...pages);
    });
    if (dossierDoc.teaser) { dossierPages = body; dossierToc = []; }
    else {
      dossierPages = [{ front: true }].concat(body);
      dossierToc.forEach(e => { e.page = e.offset + 1; });
      dossierPages[0].lines = frontPageLines(fmt);
    }
    // Font size: the widest typed line must fit the text column
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = '100px ' + (ZH_TYPED ? '"' + ZH_TYPED.replace('Typed', 'TypedMarks') + '", ' : '') + '"Special Elite", ' + (ZH_TYPED ? '"' + ZH_TYPED + '", ' : '') + '"Courier New", monospace';
    let widest = fmt.cols * 0.5;
    dossierPages.forEach(pg => pg.lines.forEach(l => { widest = Math.max(widest, ctx.measureText(l.t).width / 100); }));
    dossierInk = widest;
  }

  // Front page: the title, then the contents with dot leaders and page numbers
  function frontPageLines(fmt) {
    const lines = [
      { t: '', cls: '' }, { t: '', cls: '' },
      { t: typed(dossierDoc.title || ''), cls: 'dz-title' },
      { t: '', cls: '' },
      { t: typed(dossierDoc.subtitle || ''), cls: 'dz-center' },
      { t: '', cls: '' }, { t: '', cls: '' }, { t: '', cls: '' },
      { t: tr('ui.dossier.contents', 'CONTENTS'), cls: 'dz-h2' }, { t: '', cls: '' },
    ];
    dossierToc.forEach(entry => {
      const num = String(entry.page + 1);
      const parts = wrapTyped(entry.title, fmt.cols - 8, '', '   ');
      parts.forEach((t, i) => {
        lines.push({ t, cls: 'dz-toc', go: entry.page, num: i === parts.length - 1 ? num : '' });
      });
      if (dossierToc.length * 2 + 8 <= fmt.rows) lines.push({ t: '', cls: '' });
    });
    return lines;
  }

  // Each line is struck a little differently: same every time for a given line
  function inkOf(pageIndex, lineIndex) {
    let h = (pageIndex + 1) * 73856093 ^ (lineIndex + 1) * 19349663;
    h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16;
    const r = ((h >>> 0) % 1000) / 1000;
    return { opacity: (0.8 + r * 0.2).toFixed(2), shift: ((r * 7 % 1) - 0.5) * 0.06 };
  }

  function drawDossierPage(animate) {
    const pageEl = document.getElementById('dossier-page');
    const nav = document.getElementById('dossier-nav');
    if (!pageEl || !dossierPages.length) return;
    dossierIndex = Math.max(0, Math.min(dossierIndex, dossierPages.length - 1));
    const fmt = DOSSIER_FORMATS[dossierFormat];
    const page = dossierPages[dossierIndex];
    pageEl.textContent = '';
    let lines = page.lines;
    // A sheet that took in a section's last lines is typed closer together
    pageEl.style.setProperty('--dz-squeeze', Math.min(1, fmt.rows / lines.length).toFixed(4));
    if (page.closing) {
      // The closing page sits in the middle of the sheet
      const pad = Math.max(0, Math.floor((fmt.rows - lines.length) / 2) - 2);
      lines = Array.from({ length: pad }, () => ({ t: '', cls: '' })).concat(lines);
    }
    lines.forEach((l, i) => {
      const el = document.createElement(l.go !== undefined ? 'button' : 'div');
      el.className = 'dz-line ' + l.cls;
      if (l.go !== undefined) { el.type = 'button'; el.dataset.go = l.go; }
      const span = document.createElement('span');
      span.textContent = l.t || '\u00a0';
      el.appendChild(span);
      if (l.num) {
        // Dot leaders out to the page number, at the right edge of the column
        const dots = document.createElement('span');
        dots.className = 'dz-dots';
        dots.textContent = '.'.repeat(150);
        const num = document.createElement('span');
        num.textContent = l.num;
        el.append(dots, num);
      }
      const ink = inkOf(dossierIndex, i);
      el.style.opacity = ink.opacity;
      span.style.position = 'relative';
      span.style.left = ink.shift + 'em';
      pageEl.appendChild(el);
    });
    if (!page.front && !dossierDoc.teaser) {
      const folio = document.createElement('div');
      folio.className = 'dz-folio';
      folio.textContent = '- ' + (dossierIndex + 1) + ' -';
      pageEl.appendChild(folio);
    }
    document.getElementById('dossier-prev').disabled = dossierIndex === 0;
    document.getElementById('dossier-next').disabled = dossierIndex === dossierPages.length - 1;
    document.getElementById('dossier-contents').disabled = dossierIndex === 0;
    document.getElementById('dossier-count').textContent = (dossierIndex + 1) + ' / ' + dossierPages.length;
    nav.classList.toggle('single', dossierPages.length < 2);
    if (animate) {
      pageEl.classList.remove('dz-turn');
      void pageEl.offsetWidth;
      pageEl.classList.add('dz-turn');
    }
  }

  // Sheet shape, font size and line height follow the window
  function fitDossier() {
    const desk = document.querySelector('.dossier-desk');
    const sheet = document.getElementById('dossier-sheet');
    if (!desk || !sheet || !dossierDoc) return;
    const want = window.innerWidth < 600 && window.innerHeight > window.innerWidth ? 'narrow' : 'wide';
    if (want !== dossierFormat) {
      // Another sheet shape: cut the pages again, stay in the same section
      const at = dossierToc.filter(e => e.page <= dossierIndex).length - 1;
      dossierFormat = want;
      buildDossier();
      dossierIndex = at >= 0 && dossierToc[at] ? dossierToc[at].page : 0;
      drawDossierPage(false);
    }
    const fmt = DOSSIER_FORMATS[dossierFormat];
    const w = sheet.clientWidth, h = sheet.clientHeight;
    if (!w || !h) return;
    desk.style.setProperty('--dz-fs', (w * 0.8 / dossierInk).toFixed(2) + 'px');
    desk.style.setProperty('--dz-lh', (h * 0.87 / fmt.rows).toFixed(2) + 'px');
  }

  function turnDossier(to) {
    if (to < 0 || to >= dossierPages.length || to === dossierIndex) return;
    dossierIndex = to;
    drawDossierPage(true);
    const desk = document.querySelector('.dossier-desk');
    if (desk) desk.scrollTop = 0;
  }

  function setupDossier() {
    const pageEl = document.getElementById('dossier-page');
    if (!pageEl) return;
    document.getElementById('dossier-prev').addEventListener('click', () => turnDossier(dossierIndex - 1));
    document.getElementById('dossier-next').addEventListener('click', () => turnDossier(dossierIndex + 1));
    document.getElementById('dossier-contents').addEventListener('click', () => turnDossier(0));
    // Contents list: a line takes the reader to its page
    pageEl.addEventListener('click', (e) => {
      const line = e.target.closest('[data-go]');
      if (line) turnDossier(Number(line.dataset.go));
    });
    // Swipe to turn the page
    let startX = null, startY = 0;
    pageEl.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, { passive: true });
    pageEl.addEventListener('touchend', (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) turnDossier(dossierIndex + (dx < 0 ? 1 : -1));
    }, { passive: true });
    window.addEventListener('resize', fitDossier);
    if (window.ResizeObserver) new ResizeObserver(fitDossier).observe(document.getElementById('dossier-sheet'));
  }

  // Opened from the open safe: the dossier lies on the desk, one typed page at a time
  async function renderDossier() {
    // Before the dossier's wave, an opened safe holds only the teaser
    const data = WaveSystem.isFeatureAvailable('safeDossier') ? await loadDossier() : null;
    if (!data && WaveSystem.isFeatureAvailable('safeDossier')) {
      // The remembered key does not fit: never the teaser here — the safe
      // shuts and the visitor dials the combination again
      WaveSystem.forgetSafe();
      populateSafe();
      updateRoomBackground();
      return;
    }
    const doc = data && Array.isArray(data.sections) ? data : {
      teaser: true,
      sections: [{ style: 'closing', blocks: [{ text: SAFE_TEASER.title }]
        .concat(SAFE_TEASER.text.split('\n\n').map(par => ({ lines: par.split('\n') }))) }],
    };
    if (doc !== dossierDoc) { dossierDoc = doc; dossierIndex = 0; }
    WaveSystem.markOpened(safeContentKey());
    openDetail('dossier-detail');
    dossierFormat = null;       // forces a fresh cut for this window
    fitDossier();
    // The typewriter face may still be on its way: measure and fit again once it is here
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('16px "Special Elite"'), ZH_TYPED ? document.fonts.load('16px "' + ZH_TYPED + '"', '\u4ed6\u4e00') : 0]).then(() => {
        if (dossierDoc !== doc) return;
        const at = dossierIndex;
        buildDossier(); dossierIndex = at;
        drawDossierPage(false); fitDossier();
      }).catch(() => {});
    }
  }

  // ===== SOURCE MONITOR =====
  let sourceDebugReading = null;   // debug panel slider: forces the reading (0-100)
  document.addEventListener('source-debug', (e) => { sourceDebugReading = e.detail; populateSource(); });
  document.addEventListener('source-spark', () => SourceCrystal.spark(1));   // debug panel: SPARK

  // How well the Source is, 0-100.
  // The world sets the level: 80 x P^0.7, P = the mood's place on the gauge (0 at -100, 1 at +100):
  // 0 at its worst, 10 at -90, 34 on an average day (-40), 49 when neutral, 80 at its best.
  // (Until 29 Dec 2026 it was 10 + 70 x P^0.7; the mood's scale now bends and no longer reaches -100,
  // so -100 is the dead Source, 0%.)
  // Shared calm adds points on top of that level: 4 x the cube root of the count. The first minutes
  // count most (10 minutes add 9 points, 100 add 19), and it keeps climbing: 600 add 34, 1,000 add 40,
  // 2,000 add 50, so a neutral mood reaches 100% at about 2,000 minutes and +30 at about 1,060.
  // Calm adds the same points whatever the mood, so a better mood always reads higher, and calm alone
  // cannot take a dark day to the top (-70 with 2,000 minutes reads 72%). The user's choice of
  // 29 Dec 2026; before, calm closed a share of the gap to 100% (CALM_HALF) and every mood ended
  // near the same top.
  // `calmMinutes` is the effective count: a minute loses half its weight every 24 hours, and a
  // minute given in the room weighs five given from afar — both are the feed's job.
  const CALM_POINTS = 4;
  // Every visitor sees the same reading: nothing is added for a visitor's own minutes.
  function sourceReading(world, calmMinutes) {
    const level = 80 * Math.pow((world + 100) / 200, 0.7);
    const lift = CALM_POINTS * Math.cbrt(Math.max(0, calmMinutes));
    return Math.min(100, Math.round(level + lift));
  }

  // ===== THE SOURCE HUB =====
  // One small service shared by every visitor (code kept outside this repository):
  //   GET /state -> { calm, world, worldDay, at }   POST /calm -> one finished minute
  // calm is the count that matters to sourceReading(): every minute given counts 1 (5 in the
  // room) and loses half its weight every 24 hours. world is the world's mood, recalculated
  // from the news every half hour by a job outside this repository (null if it never ran).
  // The world's mood is used as soon as the monitor is on the desk; the shared count only once
  // the room is open (before that the screen counts the minutes the journal speaks of). The
  // last answer is kept in this browser, so a hub that cannot be reached leaves the last known
  // figures on screen (the typed ones if there never was an answer).
  const SOURCE_HUB = 'https://source-hub.kanaputz.workers.dev';
  const HUB_KEY = 'kanaputz_source_hub';
  let hubState = null;
  let hubAskedAt = 0;
  try { hubState = JSON.parse(localStorage.getItem(HUB_KEY) || 'null'); } catch (e) { hubState = null; }
  if (!hubState || typeof hubState.calm !== 'number') hubState = null;

  // Minutes given by others: when the shared count is higher than the last one seen (less what
  // it lost by fading since), sparks climb the Source — one per minute, three at most. The first
  // answer of a visit only sets the mark. The mark never goes down with a stale answer.
  let sparkMark = null, sparkMarkAt = 0;
  function sparksFor(s) {
    const at = typeof s.at === 'number' ? s.at : Date.now() / 1000;
    if (sparkMark === null) { sparkMark = s.calm; sparkMarkAt = at; return; }
    const faded = sparkMark * Math.pow(0.5, Math.max(0, at - sparkMarkAt) / 86400);
    const more = s.calm - faded;
    sparkMark = Math.max(faded, s.calm); sparkMarkAt = Math.max(at, sparkMarkAt);
    if (more >= 0.8 && WaveSystem.isGalleryLive()) SourceCrystal.spark(Math.round(more));
  }

  function takeHubState(s) {
    if (!s || typeof s.calm !== 'number' || !isFinite(s.calm)) return false;
    sparksFor(s);
    hubState = { calm: Math.max(0, s.calm), world: typeof s.world === 'number' && isFinite(s.world) ? s.world : null, at: s.at };
    try { localStorage.setItem(HUB_KEY, JSON.stringify(hubState)); } catch (e) { /* storage blocked */ }
    return true;
  }

  // Ask the hub for the current figures (at most every 30 s unless forced) and redraw
  function askHub(force) {
    if (!WaveSystem.isFeatureAvailable('sourceMonitor')) return;
    if (!force && Date.now() - hubAskedAt < 30000) return;
    hubAskedAt = Date.now();
    fetch(SOURCE_HUB + '/state')
      .then(r => (r.ok ? r.json() : null))
      .then(s => { if (takeHubState(s) && !calmTimer) populateSource(); })
      .catch(() => { /* hub unreachable: keep what is on screen */ });
  }

  // A finished minute goes to the hub; its answer is the new shared count
  function sendCalmMinute() {
    if (!WaveSystem.isGalleryLive()) return;
    if (hubState) hubState.calm += 1;            // seen at once, confirmed by the answer
    if (sparkMark !== null) sparkMark += 1;      // the visitor's own minute has its spark already
    fetch(SOURCE_HUB + '/calm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .then(r => (r.ok ? r.json() : null))
      .then(s => { if (takeHubState(s) && !calmTimer) populateSource(); })
      .catch(() => { /* not counted this time */ });
  }

  // While the monitor is open, the figures follow the hub once a minute
  setInterval(() => {
    const view = document.getElementById('source-detail');
    if (view && view.classList.contains('active') && isDetailOpen && !document.hidden && !calmTimer) askHub(true);
  }, 60000);

  // Opening day: minutes added to the real shared count (SOURCE_MONITOR.live.opening). Full for
  // the first 24 hours after the room opens, then losing half their weight every 24 hours, as
  // the hub does with real minutes.
  function openingMinutes() {
    const hours = WaveSystem.hoursSinceOpening();
    const o = SOURCE_MONITOR.live.opening;
    if (hours < 0 || !o) return 0;
    return o.roomMinutes * o.roomWeight * Math.pow(0.5, Math.max(0, hours - 24) / 24);
  }

  function populateSource() {
    const screen = document.getElementById('source-screen');
    if (!screen) return;

    const coherenceEl = document.getElementById('source-coherence');
    const feedEl = document.getElementById('source-feed');
    const readingsEl = document.getElementById('source-readings');
    readingsEl.innerHTML = '';

    if (!WaveSystem.isFeatureAvailable('sourceMonitor')) {
      coherenceEl.innerHTML = '';
      feedEl.innerHTML = '';
      return;
    }

    // The relayed detector reading until the room opens, then the live view
    const pre = SOURCE_MONITOR.pre;
    const live = WaveSystem.isGalleryLive();
    const data = live ? SOURCE_MONITOR.live
      : Object.assign({}, pre, WaveSystem.getVisibleContent(pre.days).pop());
    // The world's mood comes from the hub from the first day of the monitor; the shared count
    // only once the room is open. Typed figures until the hub has answered once.
    const hub = hubState;
    askHub(false);
    // (hub never reached since the opening: the typed count, the same for everybody)
    const calm = live && hub ? Math.round(hub.calm + openingMinutes()) : data.calm;
    const world = Math.round(Math.max(-100, Math.min(100, hub && hub.world !== null ? hub.world : data.world)));
    const coherence = sourceDebugReading !== null ? sourceDebugReading
      : sourceReading(world, calm);
    const worldPct = Math.abs(world) / 2;                      // half the bar is 100
    const calmPct = Math.min(100, calm / data.calmMax * 100);

    coherenceEl.innerHTML = `
      <div class="source-reading-line">${tr('source.reading', 'SOURCE READING')}, <strong>${coherence}%</strong><span class="source-status">${data.status}</span></div>
      <div class="source-stage">
        <div class="source-gauge source-gauge-world ${world < 0 ? 'is-negative' : 'is-positive'}">
          <div class="source-gauge-label">${KanaputzText.chinese ? tr('source.mood', '') : 'THE WORLD’S<br>MOOD'}</div>
          <div class="source-gauge-track">
            <div class="source-gauge-fill" style="height:${worldPct}%"></div>
            <div class="source-gauge-zero"><span>0</span></div>
          </div>
          <div class="source-gauge-value">${world > 0 ? '+' : world < 0 ? '−' : ''}${Math.abs(world)}</div>
        </div>
        <div class="source-crystal" id="source-crystal" aria-hidden="true"></div>
        <div class="source-gauge source-gauge-calm">
          <div class="source-gauge-label">${KanaputzText.chinese ? tr('source.calm', '') : 'SHARED<br>CALM'}</div>
          <div class="source-gauge-track">
            <div class="source-gauge-fill" style="height:${calmPct}%"></div>
          </div>
          <div class="source-gauge-value">${calm.toLocaleString('en-US')}</div>
        </div>
      </div>
    `;

    SourceCrystal.setBreathing(false);
    SourceCrystal.mount(document.getElementById('source-crystal'), coherence / 100, sourceDebugReading !== null);

    // The bottom of the screen never changes height (so the Source keeps its size): the feed
    // line and the button on the left, and in the right corner a large breathing ring as tall
    // as both, the seconds left inside it and BREATHE IN / OUT beside it (then the
    // confirmation, which stays a few seconds, through the redraw that the hub's answer triggers).
    const done = Date.now() - calmDoneAt < 8000;
    feedEl.innerHTML = `<div class="source-feed-text">${data.feed}</div>` + (data.action
      ? `<div class="source-calm${calmTimer ? ' is-running' : ''}${done ? ' is-done' : ''}" id="source-calm">
          <button class="source-calm-btn" id="source-calm-btn">[ ${data.action} ]</button>
          <div class="calm-word" id="calm-word">${done ? tr('source.minute.added', 'ONE MINUTE ADDED') : ''}</div>
          <div class="calm-ring"><div class="calm-circle"></div><div class="calm-count" id="calm-count">${done ? '+1' : ''}</div></div>
        </div>` : '');
    feedEl.classList.toggle('has-calm', !!data.action);
    const calmBtn = document.getElementById('source-calm-btn');
    if (calmBtn) calmBtn.addEventListener('click', startCalmMinute);
    if (done) {
      clearTimeout(calmDoneTimer);
      calmDoneTimer = setTimeout(() => {
        const box = document.getElementById('source-calm');
        if (!box || calmTimer) return;
        box.classList.remove('is-done');
        document.getElementById('calm-word').textContent = '';
        document.getElementById('calm-count').textContent = '';
      }, 8000 - (Date.now() - calmDoneAt));
    }
  }

  // A visitor's own minutes are no longer kept in the browser: they count in the shared total only
  try { localStorage.removeItem('kanaputz_calm_minutes'); localStorage.removeItem('kanaputz_calm_bonus'); } catch (e) { /* storage blocked */ }
  let calmTimer = null;
  let calmDoneAt = 0;      // when the last guided minute ended
  let calmDoneTimer = null;



  // One guided minute: breathe in 4 s, out 6 s, six times
  function startCalmMinute() {
    const box = document.getElementById('source-calm');
    if (!box || calmTimer) return;
    // the row keeps its place and its height: the ring beside the button starts to breathe
    clearTimeout(calmDoneTimer);
    box.classList.remove('is-done');
    box.classList.add('is-running');
    const wordIn = tr('source.breathe.in', 'BREATHE IN');
    const wordOut = tr('source.breathe.out', 'BREATHE OUT');
    document.getElementById('calm-word').textContent = wordIn;
    document.getElementById('calm-count').textContent = '60';
    SourceCrystal.setBreathing(true);
    // The words, the seconds and the Source follow the sphere's own clock. Its animation starts a
    // moment after the tap (longer on a phone), so a clock counted from the tap changed the word
    // before the sphere had turned: `lag` is how far the sphere is behind the tap
    const t0 = performance.now();
    let lag = 0, crystalSet = false, shownWord = wordIn, shownLeft = 60;
    calmTimer = setInterval(() => {
      const circle = document.querySelector('#source-calm .calm-circle');
      const anim = circle && circle.getAnimations
        ? circle.getAnimations().find(a => a.animationName === 'calmBreath') : null;
      if (anim && anim.currentTime != null && !document.hidden) {
        lag = performance.now() - t0 - anim.currentTime;
        if (!crystalSet && anim.currentTime > 0) { crystalSet = true; SourceCrystal.setBreathing(true, anim.currentTime); }
      }
      const t = Math.max(0, performance.now() - t0 - lag);
      const left = Math.max(0, 60 - Math.floor(t / 1000));
      const now = (t % 10000) < 4000 ? wordIn : wordOut;      // in for 4 s, out for 6 s, as the sphere
      const word = document.getElementById('calm-word');
      const count = document.getElementById('calm-count');
      if (word && now !== shownWord && left > 0) { word.textContent = now; shownWord = now; }
      if (count && left !== shownLeft) { count.textContent = left; shownLeft = left; }
      if (left <= 0) {
        clearInterval(calmTimer);
        calmTimer = null;
        calmDoneAt = Date.now();
        sendCalmMinute();
        populateSource();
        SourceCrystal.spark(1);
      }
    }, 50);
  }

  // ===== UV LAMP =====
  let uvActive = false;
  let uvTouch = false;          // the light is moved by a finger
  let uvTouchAt = 0;            // when a finger last moved it: a tap also sends mouse events, which must not count as a mouse
  const UV_RADIUS = 0.18, UV_RADIUS_TOUCH = 0.33;   // of the board's smaller side
  // The lit circle. With a mouse: as it always was (the user wants it untouched). Under a finger
  // (class .uv-touch on the board): a thinner veil, because the papers themselves are darkened in style.css
  const UV_LIGHT = 'rgba(60,50,200,0.25) 0%, rgba(70,55,220,0.35) 70%, rgba(40,20,180,0.15) 95%, rgba(0,0,0,0.85) 100%';
  const UV_LIGHT_TOUCH = 'rgba(70,50,210,0.14) 0%, rgba(80,55,225,0.22) 70%, rgba(40,20,180,0.12) 95%, rgba(0,0,0,0.85) 100%';
  const setUVTouch = (on) => {
    uvTouch = on;
    const board = document.querySelector('.pinboard-full');
    if (board) board.classList.toggle('uv-touch', on);
  };
  let lastUVEvent = null; // track last mouse position for immediate mask on zoom

  // Hidden UV lamp clickable in the desk scene
  function updateUVLampClickable() {
    let lampEl = document.getElementById('uv-lamp-hidden');
    if (!lampEl) {
      // Create the hidden clickable in the room scene
      lampEl = document.createElement('div');
      lampEl.id = 'uv-lamp-hidden';
      lampEl.className = 'uv-lamp-hidden';
      lampEl.title = ''; // no tooltip — must discover by cursor change
      const scene = document.querySelector('.room-scene');
      if (scene) {
        scene.appendChild(lampEl);
        lampEl.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!WaveSystem.isUVLampFound()) {
            WaveSystem.trackEngagement('uvLampFind');
            // Brief visual feedback: lamp glows
            lampEl.classList.add('found');
            setTimeout(() => lampEl.classList.remove('found'), 2000);
            // Update UV toggle visibility on pinboard
            updateUVToggleVisibility();
          }
        });
      }
    }
    // The lamp object appears in the desk clutter from Wave 3
    lampEl.style.display = WaveSystem.isFeatureAvailable('uvLampObject') ? '' : 'none';
    // If already found, add a subtle indicator
    if (WaveSystem.isUVLampFound()) {
      lampEl.classList.add('discovered');
    }
  }

  function updateUVToggleVisibility() {
    const toggle = document.getElementById('uv-toggle');
    if (!toggle) return;
    // UV toggle only appears after the lamp has been found in the desk
    if (WaveSystem.isUVLampFound()) {
      toggle.classList.add('visible');
    } else {
      toggle.classList.remove('visible');
      if (uvActive) deactivateUV();
    }
  }

  function setupUVLamp() {
    const toggle = document.getElementById('uv-toggle');
    const pinboardFull = document.querySelector('.pinboard-full');
    const uvMask = document.getElementById('uv-mask');
    if (!toggle || !pinboardFull || !uvMask) return;

    updateUVToggleVisibility();

    // Toggle UV mode
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (uvActive) {
        deactivateUV();
      } else {
        activateUV();
      }
    });

    // Mouse/touch tracking for UV radius — listen on pinboard-detail
    // (parent of both pinboardFull and postit-overlay) so the torch
    // keeps working when the overlay captures events during zoom.
    // Throttled via rAF to prevent paint thrashing.
    const pinboardDetail = document.getElementById('pinboard-detail');
    const uvTarget = pinboardDetail || pinboardFull;
    let uvRafPending = false;

    function scheduleUVUpdate(event, touch) {
      if (!uvActive) return;
      // a tap is followed by mouse events of its own: they are not a mouse
      if (touch) uvTouchAt = Date.now();
      else if (Date.now() - uvTouchAt < 1500) return;
      if (uvTouch !== !!touch) setUVTouch(!!touch);
      lastUVEvent = event;
      if (uvRafPending) return;
      uvRafPending = true;
      requestAnimationFrame(() => {
        uvRafPending = false;
        updateUVRadius(lastUVEvent, pinboardFull);
      });
    }

    uvTarget.addEventListener('mousemove', (e) => scheduleUVUpdate(e));
    uvTarget.addEventListener('touchmove', (e) => scheduleUVUpdate(e.touches[0], true), { passive: true });
    uvTarget.addEventListener('touchstart', (e) => scheduleUVUpdate(e.touches[0], true), { passive: true });
  }

  function activateUV() {
    uvActive = true;
    WaveSystem.trackEngagement('uvLamp');
    const toggle = document.getElementById('uv-toggle');
    const pinboardFull = document.querySelector('.pinboard-full');
    const uvMask = document.getElementById('uv-mask');
    toggle.classList.add('active');
    pinboardFull.classList.add('uv-mode');
    uvMask.classList.add('active');
    // Set initial mask to center
    setUVTouch(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    uvMask.style.background = 'radial-gradient(circle 0px at 50% 50%, ' + (uvTouch ? UV_LIGHT_TOUCH : UV_LIGHT) + ')';
  }

  function deactivateUV() {
    uvActive = false;
    const toggle = document.getElementById('uv-toggle');
    const pinboardFull = document.querySelector('.pinboard-full');
    const uvMask = document.getElementById('uv-mask');
    toggle.classList.remove('active');
    pinboardFull.classList.remove('uv-mode');
    pinboardFull.classList.remove('uv-has-zoom');
    uvMask.classList.remove('active');
    // Hide all post-it UV content
    document.querySelectorAll('.postit-uv-content').forEach(el => el.classList.remove('uv-revealed'));
  }

  // exact: the light's centre is the given point itself, not raised above a finger
  function updateUVRadius(event, container, exact) {
    const rect = container.getBoundingClientRect();
    // Under a finger the light is much larger than under a mouse pointer and stands a little
    // above the finger, which would otherwise hide what it lights (asked for on 1 Jan 2027)
    const radiusPx = Math.min(rect.width, rect.height) * (uvTouch ? UV_RADIUS_TOUCH : UV_RADIUS);
    const x = event.clientX - rect.left;
    const y = Math.max(0, event.clientY - rect.top - (uvTouch && !exact ? radiusPx * 0.45 : 0));
    const xPct = (x / rect.width) * 100;
    const yPct = (y / rect.height) * 100;

    // Update pinboard-level mask — this single mask handles both normal and
    // zoomed states. When zoomed, CSS raises uv-mask above the zoomed element.
    const uvMask = document.getElementById('uv-mask');
    uvMask.style.background = `radial-gradient(circle ${radiusPx}px at ${xPct}% ${yPct}%, ${uvTouch ? UV_LIGHT_TOUCH : UV_LIGHT})`;

    // Show/hide UV content embedded in post-its
    document.querySelectorAll('.full-postit[data-has-uv]').forEach(postit => {
      const isZoomed = postit.classList.contains('zoomed');
      let reveal;
      if (isZoomed) {
        reveal = true;
      } else {
        const pRect = postit.getBoundingClientRect();
        const pCenterX = pRect.left + pRect.width / 2;
        const pCenterY = pRect.top + pRect.height / 2;
        const cursorScreenX = rect.left + x;
        const cursorScreenY = rect.top + y;
        const dist = Math.sqrt((cursorScreenX - pCenterX) ** 2 + (cursorScreenY - pCenterY) ** 2);
        reveal = dist < radiusPx * 1.3;
      }
      postit.querySelectorAll('.postit-uv-content').forEach(uv => {
        uv.classList.toggle('uv-revealed', reveal);
      });
    });
  }

})();
