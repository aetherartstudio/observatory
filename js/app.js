// ============================================================
// KANAPUTZ OBSERVATORY v2 — Main Application (Wave-Aware)
// ============================================================

(function() {
  'use strict';

  let terminal = null;
  let isDetailOpen = false;
  let journalSpreadIndex = 0;
  let pagesPerSpread = 2;
  let currentCassetteId = null;
  let pendingRepopulate = false;

  // ===== INIT =====
  document.addEventListener('DOMContentLoaded', () => {
    setupHotspots();
    setupCloseButton();
    setupKeyboard();
    populateAll();
    updateZoneVisibility();
    setupUVLamp();
    setupDetailBgGating();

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
        ['room-bg_no-lamp.jpg', 'room-bg-lamp.jpg', 'room-bg_safe closed_monitor.jpg', 'Room-bg_opened safe_no-monitor.jpg', 'Room-bg_opened safe-monitor.jpg']
          .forEach(n => { new Image().src = 'assets/' + n + '?v=4'; });
      }
    });

    // Subtle notification when a new wave is earned
    document.addEventListener('waveunlock', (e) => {
      subtleWaveNotification(e.detail.wave);
    });
  });

  // ===== BACKGROUND-FIRST LOADING =====
  // Each detail view's content stays hidden (CSS: opacity 0 until .bg-ready)
  // until its background images are loaded, so overlays never appear
  // floating over a missing background on slow connections.
  const DETAIL_BGS = {
    'terminal-detail': ['Mid_Monitor_v01.jpg'],
    'profiles-detail': ['left monitor levelled_noMap.jpg', 'Left Monitor_screenMap.webp', 'Left Monitor_screenMapwithButton.webp', 'Mid_Monitor_TaipeiMap_withButton.webp'],
    'notepad-detail': ['notebook-new.jpg'],
    'cassette-detail': ['cassette player-bg.jpg'],
    'safe-detail': ['safe-bg.jpg', 'rotary dial-bg.webp', 'safe-opened-bg.jpg'],
  };

  const bgPreloadPromises = {};

  // Load AND decode a view's background images, then mark the view ready.
  // decode() matters: onload alone leaves the pixels undecoded, so the big
  // background can paint several frames after the small, already-decoded
  // content — tapes/text briefly visible before their backdrop.
  function ensureViewBackgrounds(id) {
    const files = DETAIL_BGS[id];
    const el = document.getElementById(id);
    if (!files || !el) return;
    if (!bgPreloadPromises[id]) {
      bgPreloadPromises[id] = Promise.all(files.map(file => new Promise(resolve => {
        const img = new Image();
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
    }
    bgPreloadPromises[id].then(() => el.classList.add('bg-ready'));
  }

  function setupDetailBgGating() {
    Object.keys(DETAIL_BGS).forEach(ensureViewBackgrounds);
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
    let src = 'assets/room-bg_no-lamp.jpg';
    if (WaveSystem.isFeatureAvailable('uvLampObject')) {
      const monitor = WaveSystem.isFeatureAvailable('sourceMonitor');
      if (WaveSystem.isSafeOpened()) {
        src = monitor ? 'assets/Room-bg_opened safe-monitor.jpg' : 'assets/Room-bg_opened safe_no-monitor.jpg';
      } else {
        src = monitor ? 'assets/room-bg_safe closed_monitor.jpg' : 'assets/room-bg-lamp.jpg';
      }
    }
    src += '?v=4';
    if (bg.getAttribute('src') !== src) bg.src = src;
  }

  function populateAll() {
    populateMap();
    populatePinboard();
    populateNotepad();
    populateCassette();
    populateSafe();
    populateSource();
    updateRoomBackground();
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

    // Re-check this view's backgrounds are loaded+decoded before its
    // content shows (no-op once bg-ready is set)
    ensureViewBackgrounds(targetId);

    target.classList.add('active');
    overlay.classList.remove('hidden');
    isDetailOpen = true;

    // Start terminal if opening terminal view
    if (targetId === 'terminal-detail') {
      const feedEl = document.getElementById('terminal-feed');
      if (terminal) terminal.stop();
      // Filter sightings by wave
      const visibleSightings = WaveSystem.getVisibleContent(SIGHTINGS);
      terminal = new SightingTerminal(feedEl, visibleSightings);
      terminal.start();
    }

    // Track journal pages when journal is opened
    if (targetId === 'notepad-detail') {
      trackCurrentSpread();
    }
  }

  function closeDetail() {
    const overlay = document.getElementById('detail-overlay');
    overlay.classList.add('hidden');
    isDetailOpen = false;

    if (terminal) {
      terminal.stop();
      terminal = null;
    }

    setTimeout(() => {
      overlay.querySelectorAll('.detail-content').forEach(c => c.classList.remove('active'));
    }, 400);

    updateRoomBackground();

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
      }
      if (e.key === 'ArrowRight' && isDetailOpen) {
        const nextBtn = document.getElementById('journal-next');
        if (nextBtn && nextBtn.offsetParent !== null) nextBtn.click();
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
      if (isDetailOpen || e.target.closest('.zone')) return;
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

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        WaveSystem.trackEngagement('mapDot', dot.id);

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

    // Show dots only after monitor image loads
    if (!mapScreen.classList.contains('bg-loaded')) {
      const bgImg = new Image();
      bgImg.onload = () => mapScreen.classList.add('bg-loaded');
      bgImg.src = 'assets/left monitor levelled_noMap.jpg';
      if (bgImg.complete) mapScreen.classList.add('bg-loaded');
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
    WaveSystem.trackEngagement('shilinZoom');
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
      el.className = 'map-dot' + (dot.isSource ? ' source-dot' : mapDotAgeClass(dot));
      el.style.left = dot.left;
      el.style.top = dot.top;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        WaveSystem.trackEngagement('shilinDot', dot.id);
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
      document.querySelectorAll('.full-postit.zoomed, .sketch-zoomed-active, .photo-zoomed-active, .receipt-zoomed-active, .diagram-zoomed-active').forEach(p => {
        if (p.dataset.originalTransform !== undefined) {
          p.style.transform = p.dataset.originalTransform;
          p.style.top = p.dataset.originalTop || '';
          p.style.left = p.dataset.originalLeft || '';
        }
        p.classList.remove('zoomed', 'sketch-zoomed-active', 'photo-zoomed-active', 'receipt-zoomed-active', 'diagram-zoomed-active');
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
      if (overlay) overlay.classList.add('active');
      if (uvActive) {
        document.querySelector('.pinboard-full')?.classList.add('uv-has-zoom');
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

    let postitIndex = 0;
    visibleItems.forEach((item, i) => {
      if (item.type === 'postit') {
        const imgFile = item.asset || POSTIT_IMAGES[postitIndex % POSTIT_IMAGES.length];
        postitIndex++;
        const div = document.createElement('div');
        div.className = 'full-postit';
        if (item.author === 'm') div.classList.add('postit-m');
        div.style.transform = `rotate(${item.rotation}deg)`;
        div.style.top = item.position.top;
        div.style.left = item.position.left;

        // Post-it background as <img> to preserve aspect ratio
        const bgImg = document.createElement('img');
        bgImg.className = 'postit-bg';
        bgImg.src = `assets/${imgFile}`;
        bgImg.alt = '';
        bgImg.draggable = false;
        // Scale up square/wide images so they match the visual width of portrait ones
        bgImg.onload = function() {
          const ratio = this.naturalWidth / this.naturalHeight;
          if (ratio > 0.9) {
            // Square or wide image — scale up width to match visual mass of portrait post-its
            div.style.width = (ratio > 0.95) ? '11cqw' : '10.5cqw';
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
          const currentWave = WaveSystem.getWave();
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
          // Track M.'s note interaction for wave progression
          if (item.author === 'm') {
            WaveSystem.trackEngagement('mNote');
          }
        });
        if (WaveSystem.isNewlyReleased(item)) div.classList.add('newly-pinned');
        surface.appendChild(div);

      } else if (item.type === 'sketch') {
        const div = document.createElement('div');
        div.className = 'pinboard-sketch pinboard-sketch-half';
        div.style.top = item.position.top;
        div.style.left = item.position.left;
        div.style.transform = `rotate(${item.rotation}deg)`;
        div.innerHTML = `
          <div class="pin-thumb"></div>
          <img src="assets/${item.image}" alt="${item.label}" class="pinboard-sketch-img"/>
          <div class="pinboard-sketch-label">${item.label}</div>
        `;
        div.addEventListener('click', (e) => {
          e.stopPropagation();
          zoomPinboardItem(div, 'sketch-zoomed-active');
        });
        if (WaveSystem.isNewlyReleased(item)) div.classList.add('newly-pinned');
        surface.appendChild(div);

      } else if (item.type === 'photo') {
        const div = document.createElement('div');
        div.style.top = item.position.top;
        div.style.left = item.position.left;
        div.style.transform = `rotate(${item.rotation}deg)`;
        if (item.image) {
          // Photo with asset: render like a sketch — just the image
          div.className = 'pinboard-sketch';
          div.innerHTML = `
            <div class="pin-thumb"></div>
            <img src="assets/${item.image}" alt="${item.label || ''}" class="pinboard-sketch-img"/>
          `;
          if (item.size === 'small') div.classList.add('pinboard-print-small');
          div.addEventListener('click', (e) => {
            e.stopPropagation();
            zoomPinboardItem(div, 'sketch-zoomed-active');
          });
        } else {
          // No asset: placeholder polaroid
          div.className = 'pinboard-photo';
          div.innerHTML = `
            <div class="pin-thumb"></div>
            <div class="pinboard-photo-frame">
              <div class="pinboard-photo-placeholder"><span class="photo-icon">📷</span><span class="photo-static"></span></div>
            </div>
            <div class="pinboard-photo-label">${item.label}</div>
            ${item.caption ? `<div class="pinboard-photo-caption">${item.caption}</div>` : ''}
          `;
          div.addEventListener('click', (e) => {
            e.stopPropagation();
            zoomPinboardItem(div, 'photo-zoomed-active');
          });
        }
        if (WaveSystem.isNewlyReleased(item)) div.classList.add('newly-pinned');
        surface.appendChild(div);

      } else if (item.type === 'receipt') {
        const div = document.createElement('div');
        div.className = 'pinboard-receipt';
        div.style.top = item.position.top;
        div.style.left = item.position.left;
        div.style.transform = `rotate(${item.rotation}deg)`;
        const itemsHtml = item.items.map(line =>
          line === '---' ? '<div class="receipt-divider"></div>' : `<div class="receipt-line">${line}</div>`
        ).join('');
        div.innerHTML = `
          <div class="pin-thumb"></div>
          <div class="receipt-header">${item.vendor}</div>
          <div class="receipt-date">${item.date}</div>
          ${itemsHtml}
          <div class="receipt-divider"></div>
          <div class="receipt-total">${item.total}</div>
          ${item.annotation ? `<div class="receipt-annotation">${item.annotation}</div>` : ''}
        `;
        div.addEventListener('click', (e) => {
          e.stopPropagation();
          zoomPinboardItem(div, 'receipt-zoomed-active');
        });
        if (WaveSystem.isNewlyReleased(item)) div.classList.add('newly-pinned');
        surface.appendChild(div);

      } else if (item.type === 'diagram') {
        const div = document.createElement('div');
        div.className = 'pinboard-diagram';
        div.style.top = item.position.top;
        div.style.left = item.position.left;
        div.style.transform = `rotate(${item.rotation}deg)`;
        div.innerHTML = `
          <div class="pin-thumb"></div>
          <div class="diagram-title">${item.title}</div>
          <div class="diagram-visual">
            <svg viewBox="0 0 100 100" class="diagram-svg">
              <circle cx="50" cy="50" r="3" fill="#cc3333" opacity="0.8"/>
              <line x1="15" y1="20" x2="50" y2="50" stroke="#cc3333" stroke-width="0.5" opacity="0.6"/>
              <line x1="85" y1="25" x2="50" y2="50" stroke="#cc3333" stroke-width="0.5" opacity="0.6"/>
              <line x1="20" y1="80" x2="50" y2="50" stroke="#cc3333" stroke-width="0.5" opacity="0.6"/>
              <line x1="80" y1="75" x2="50" y2="50" stroke="#cc3333" stroke-width="0.5" opacity="0.6"/>
              <line x1="50" y1="10" x2="50" y2="50" stroke="#cc3333" stroke-width="0.5" opacity="0.6"/>
              <line x1="10" y1="50" x2="50" y2="50" stroke="#cc3333" stroke-width="0.5" opacity="0.6"/>
              <circle cx="15" cy="20" r="2" fill="none" stroke="#666" stroke-width="0.5"/>
              <circle cx="85" cy="25" r="2" fill="none" stroke="#666" stroke-width="0.5"/>
              <circle cx="20" cy="80" r="2" fill="none" stroke="#666" stroke-width="0.5"/>
              <circle cx="80" cy="75" r="2" fill="none" stroke="#666" stroke-width="0.5"/>
              <circle cx="50" cy="10" r="2" fill="none" stroke="#666" stroke-width="0.5"/>
              <circle cx="10" cy="50" r="2" fill="none" stroke="#666" stroke-width="0.5"/>
            </svg>
          </div>
          <div class="diagram-desc">${item.description}</div>
        `;
        div.addEventListener('click', (e) => {
          e.stopPropagation();
          zoomPinboardItem(div, 'diagram-zoomed-active');
        });
        if (WaveSystem.isNewlyReleased(item)) div.classList.add('newly-pinned');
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
      document.querySelectorAll('.full-postit.zoomed, .sketch-zoomed-active, .photo-zoomed-active, .receipt-zoomed-active, .diagram-zoomed-active').forEach(p => {
        // Restore saved inline styles before removing zoom class
        if (p.dataset.originalTransform !== undefined) {
          p.style.transform = p.dataset.originalTransform;
          p.style.top = p.dataset.originalTop || '';
          p.style.left = p.dataset.originalLeft || '';
        }
        p.style.webkitMaskImage = '';
        p.style.maskImage = '';
        p.classList.remove('zoomed', 'sketch-zoomed-active', 'photo-zoomed-active', 'receipt-zoomed-active', 'diagram-zoomed-active');
        p.querySelectorAll('.postit-uv-content').forEach(uv => uv.classList.remove('uv-revealed'));
      });
      overlay.classList.remove('active');
      document.querySelector('.pinboard-full')?.classList.remove('uv-has-zoom');
    });

    // Reveal items only after background image is loaded
    if (!surface.classList.contains('bg-loaded')) {
      const bgImg = new Image();
      bgImg.onload = () => surface.classList.add('bg-loaded');
      bgImg.src = 'assets/pinboard-bg.jpg';
      if (bgImg.complete) surface.classList.add('bg-loaded');
    } else {
      // Already loaded from previous render — make sure items are visible
      surface.classList.add('bg-loaded');
    }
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
          flipPage('right', () => { journalSpreadIndex--; renderSpread(); trackCurrentSpread(); });
        }
      });
      prevBtn._bound = true;
    }
    if (!nextBtn._bound) {
      nextBtn.addEventListener('click', () => {
        const pages = WaveSystem.getVisibleContent(JOURNAL_PAGES);
        const totalSpreads = Math.ceil(pages.length / pagesPerSpread);
        if (journalSpreadIndex < totalSpreads - 1) {
          flipPage('left', () => { journalSpreadIndex++; renderSpread(); trackCurrentSpread(); });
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

  function trackCurrentSpread() {
    const pages = WaveSystem.getVisibleContent(JOURNAL_PAGES);
    const startIndex = journalSpreadIndex * pagesPerSpread;
    for (let i = 0; i < pagesPerSpread; i++) {
      const entryIndex = startIndex + i;
      if (entryIndex < pages.length) {
        WaveSystem.trackEngagement('journal', pages[entryIndex].page);
      }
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

    // Check overflow
    book.querySelectorAll('.journal-page-content').forEach(el => {
      if (el.scrollHeight > el.clientHeight) el.classList.add('overflows');
    });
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
  const TAPE_IMAGES = { 'T-01': 'tape1.png', 'T-02': 'tape2.png', 'T-03': 'tape3.png', 'T-04': 'tape4.png', 'T-05': 'tape5.png', 'T-06': 'tape6.png' };
  const TAPE_LABELS = { 'T-01': 'tape1 label.png', 'T-02': 'tape2 label.png', 'T-03': 'tape3 label.png', 'T-04': 'tape4 label.png', 'T-05': 'tape5 label.png', 'T-06': 'tape6 label.png' };

  function populateCassette() {
    const stack = document.getElementById('cassette-tape-stack');
    if (!stack) return;

    stack.innerHTML = '';

    // Filter tapes by wave, safe requirement, and tape prerequisite
    const visibleTapes = WaveSystem.getVisibleContent(CASSETTE_TAPES).filter(tape => {
      if (tape.requiresSafe && !WaveSystem.isSafeOpened()) return false;
      if (tape.requiresTape && !WaveSystem.hasTapePlayed(tape.requiresTape)) return false;
      return true;
    });

    visibleTapes.forEach(tape => {
      const img = document.createElement('img');
      img.className = 'cassette-tape-thumb';
      img.src = `assets/${TAPE_IMAGES[tape.id]}`;
      img.alt = tape.label;
      img.title = tape.label;
      if (tape.id === currentCassetteId) img.classList.add('active');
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
        WaveSystem.trackEngagement('tape', currentCassetteId);
      });
      stopBtn.addEventListener('click', () => {
        playBtn.classList.remove('active');
      });
      rewindBtn.addEventListener('click', () => {
        playBtn.classList.remove('active');
      });
      playBtn._bound = true;
    }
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
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(SAFE_DOSSIER_ENC.iv) }, key, b64ToBytes(SAFE_DOSSIER_ENC.data));
    return JSON.parse(new TextDecoder().decode(plain));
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
    if (isDetailOpen) pendingRepopulate = true; else populateAll();
  });

  let safeDialValue = 0;      // current number the dial points to (0-99)
  let safeCodeEntries = [];    // numbers confirmed so far
  let safeDialRotation = 0;    // visual rotation in degrees
  let safeDoorClickable = false; // flag: door click opens dossier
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
    container.classList.remove('safe-opened', 'safe-dial-active');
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
          safeDoorClickable = false;
          container.classList.add('safe-opened');
          renderDossier();
        });
        door._safeDoorListener = true;
      }
    }
    const handle = document.getElementById('safe-handle');
    if (handle) handle.classList.remove('turned');
    const dossier = document.getElementById('safe-dossier');
    if (dossier) { dossier.classList.add('hidden'); dossier.innerHTML = ''; }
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
      display.textContent = 'OPEN';
      const door = document.getElementById('safe-door');
      door.classList.add('safe-door-opened');
      safeDoorClickable = true;
      return;
    }

    display.textContent = 'PULL HANDLE TO CONFIRM';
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

    const display = document.getElementById('safe-display');

    if (safeCodeEntries.length < 3) {
      // Flash the handle to show number accepted
      const handle = document.getElementById('safe-handle');
      handle.classList.add('flash');
      setTimeout(() => handle.classList.remove('flash'), 300);
      display.textContent = 'PULL HANDLE TO CONFIRM';
      return;
    }

    // All 3 entered — check code (takes a moment: the key derivation is slow on purpose)
    display.textContent = 'CHECKING…';
    tryUnlockSafe(safeCodeEntries.slice()).then(key => finishSafeAttempt(key, display));
  }

  function finishSafeAttempt(key, display) {
    if (key) {
      display.textContent = 'ACCESS GRANTED';
      display.classList.add('granted');
      WaveSystem.trackEngagement('safe', key);

      setTimeout(() => {
        const door = document.getElementById('safe-door');
        // Play opening animation video
        const video = document.createElement('video');
        video.src = 'assets/safe-opening.mp4';
        video.className = 'safe-opening-video';
        video.muted = true;
        video.playsInline = true;
        video.autoplay = true;
        door.appendChild(video);
        // Hide dial/handle/displays behind the video
        door.classList.add('safe-door-animating');

        video.play().catch(() => {});
        video.addEventListener('ended', () => {
          // Pause on last frame — don't remove video, don't swap background
          video.pause();
          // Enable clicking the door/video to view dossier
          video.style.cursor = 'pointer';
          safeDoorClickable = true;
        }, { once: true });
        populateCassette();
      }, 1000);
    } else {
      display.textContent = 'ACCESS DENIED';
      display.classList.add('denied');
      // Flash door red
      document.getElementById('safe-door').classList.add('denied-flash');
      setTimeout(() => {
        document.getElementById('safe-door').classList.remove('denied-flash');
        display.classList.remove('denied');
        safeCodeEntries = [];
        updateSafeDigitDisplay();
        display.textContent = 'PULL HANDLE TO CONFIRM';
      }, 2000);
    }
  }

  async function renderDossier() {
    const dossier = document.getElementById('safe-dossier');
    if (!dossier) return;
    dossier.classList.remove('hidden');

    // Before the dossier's wave, an opened safe holds only the teaser
    const data = WaveSystem.isFeatureAvailable('safeDossier') ? await loadDossier() : null;
    if (!data) {
      dossier.innerHTML = `<div class="dossier-content"><div class="dossier-section">
        <div class="dossier-section-title">${SAFE_TEASER.title}</div>
        <div class="dossier-text">${SAFE_TEASER.text}</div></div></div>`;
      return;
    }

    let html = '<div class="dossier-content">';
    data.sections.forEach(section => {
      html += `<div class="dossier-section">`;
      html += `<div class="dossier-section-title">${section.title}</div>`;
      if (Array.isArray(section.content)) {
        section.content.forEach(item => {
          html += `<div class="dossier-entry ${section.isRedacted ? 'redacted' : ''}">`;
          html += `<div class="dossier-entry-type">${item.type}</div>`;
          html += `<div class="dossier-entry-class">${item.classification}</div>`;
          html += `<div class="dossier-entry-text">${item.text}</div>`;
          if (item.footnote) html += `<div class="dossier-entry-footnote">${item.footnote}</div>`;
          html += `</div>`;
        });
      } else {
        html += `<div class="dossier-text ${section.isRedacted ? 'redacted' : ''}">${section.content}</div>`;
      }
      html += `</div>`;
    });
    html += `<div class="dossier-final">${data.finalPage}</div>`;
    html += '</div>';
    dossier.innerHTML = html;
  }

  // ===== SOURCE MONITOR =====
  let sourceDebugReading = null;   // debug panel slider: forces the reading (0-100)
  document.addEventListener('source-debug', (e) => { sourceDebugReading = e.detail; populateSource(); });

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
    const data = WaveSystem.isGalleryLive() ? SOURCE_MONITOR.live : SOURCE_MONITOR.pre;
    // Symbolic for now: the visitor's own calm minutes nudge the reading (a shared count needs a server)
    const myMinutes = data.action ? getCalmMinutes() : 0;
    const coherence = sourceDebugReading !== null ? sourceDebugReading
      : Math.min(99, data.coherence + Math.min(myMinutes, 9));
    const calm = data.calm + myMinutes;
    const world = Math.max(-100, Math.min(100, data.world));
    const worldPct = Math.abs(world) / 2;                      // half the bar is 100
    const calmPct = Math.min(100, calm / data.calmMax * 100);

    coherenceEl.innerHTML = `
      <div class="source-stage">
        <div class="source-gauge source-gauge-world ${world < 0 ? 'is-negative' : 'is-positive'}">
          <div class="source-gauge-label">WORLD<br>TEMPERATURE</div>
          <div class="source-gauge-track">
            <div class="source-gauge-fill" style="height:${worldPct}%"></div>
            <div class="source-gauge-zero"><span>0</span></div>
          </div>
          <div class="source-gauge-value">${world > 0 ? '+' : world < 0 ? '−' : ''}${Math.abs(world)}</div>
        </div>
        <div class="source-crystal" id="source-crystal" aria-hidden="true"></div>
        <div class="source-gauge source-gauge-calm">
          <div class="source-gauge-label">SHARED<br>CALM</div>
          <div class="source-gauge-track">
            <div class="source-gauge-fill" style="height:${calmPct}%"></div>
          </div>
          <div class="source-gauge-value">${calm.toLocaleString('en-US')}<small>min today</small></div>
        </div>
      </div>
      <div class="source-reading-row">
        <span class="source-coherence-label">SOURCE READING</span>
        <div class="source-coherence-bar">
          <div class="source-coherence-fill" style="width: ${coherence}%"></div>
        </div>
        <span class="source-coherence-value">${coherence}%</span>
      </div>
      <div class="source-status">${data.status}</div>
    `;

    SourceCrystal.setBreathing(false);
    SourceCrystal.mount(document.getElementById('source-crystal'), coherence / 100, sourceDebugReading !== null);

    feedEl.innerHTML = `<div class="source-feed-text">${data.feed}</div>` + (data.action
      ? `<div class="source-calm" id="source-calm"><button class="source-calm-btn" id="source-calm-btn">[ ${data.action} ]</button></div>` : '');
    const calmBtn = document.getElementById('source-calm-btn');
    if (calmBtn) calmBtn.addEventListener('click', startCalmMinute);
  }

  const CALM_KEY = 'kanaputz_calm_minutes';
  let calmTimer = null;

  function getCalmMinutes() {
    try { return parseInt(localStorage.getItem(CALM_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  }

  // One guided minute: breathe in 4 s, out 6 s, six times
  function startCalmMinute() {
    const box = document.getElementById('source-calm');
    if (!box || calmTimer) return;
    box.innerHTML = `
      <div class="calm-guide">
        <div class="calm-circle"></div>
        <div class="calm-word" id="calm-word">BREATHE IN</div>
        <div class="calm-count" id="calm-count">60</div>
      </div>`;
    SourceCrystal.setBreathing(true);
    let left = 60;
    calmTimer = setInterval(() => {
      left--;
      const word = document.getElementById('calm-word');
      const count = document.getElementById('calm-count');
      if (word) word.textContent = ((60 - left) % 10) < 4 ? 'BREATHE IN' : 'BREATHE OUT';
      if (count) count.textContent = left;
      if (left <= 0) {
        clearInterval(calmTimer);
        calmTimer = null;
        try { localStorage.setItem(CALM_KEY, String(getCalmMinutes() + 1)); } catch (e) { /* storage blocked */ }
        populateSource();
        const done = document.getElementById('source-calm');
        if (done) done.insertAdjacentHTML('afterbegin', '<div class="calm-done">ONE MINUTE ADDED.</div>');
      }
    }, 1000);
  }

  // ===== UV LAMP =====
  let uvActive = false;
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
    const uvLayer = document.getElementById('uv-layer');
    const uvMask = document.getElementById('uv-mask');
    if (!toggle || !pinboardFull || !uvLayer || !uvMask) return;

    updateUVToggleVisibility();

    // Render UV items from data
    renderUVItems();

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

    function scheduleUVUpdate(event) {
      if (!uvActive) return;
      lastUVEvent = event;
      if (uvRafPending) return;
      uvRafPending = true;
      requestAnimationFrame(() => {
        uvRafPending = false;
        updateUVRadius(lastUVEvent, pinboardFull);
      });
    }

    uvTarget.addEventListener('mousemove', (e) => scheduleUVUpdate(e));
    uvTarget.addEventListener('touchmove', (e) => scheduleUVUpdate(e.touches[0]), { passive: true });
    uvTarget.addEventListener('touchstart', (e) => scheduleUVUpdate(e.touches[0]), { passive: true });
  }

  function activateUV() {
    uvActive = true;
    WaveSystem.trackEngagement('uvLamp');
    const toggle = document.getElementById('uv-toggle');
    const pinboardFull = document.querySelector('.pinboard-full');
    const uvLayer = document.getElementById('uv-layer');
    const uvMask = document.getElementById('uv-mask');
    toggle.classList.add('active');
    pinboardFull.classList.add('uv-mode');
    uvLayer.classList.add('active');
    uvMask.classList.add('active');
    // Set initial mask to center
    uvMask.style.background = 'radial-gradient(circle 0px at 50% 50%, rgba(60,50,200,0.25) 0%, rgba(70,55,220,0.35) 70%, rgba(40,20,180,0.15) 95%, rgba(0,0,0,0.85) 100%)';
  }

  function deactivateUV() {
    uvActive = false;
    const toggle = document.getElementById('uv-toggle');
    const pinboardFull = document.querySelector('.pinboard-full');
    const uvLayer = document.getElementById('uv-layer');
    const uvMask = document.getElementById('uv-mask');
    toggle.classList.remove('active');
    pinboardFull.classList.remove('uv-mode');
    pinboardFull.classList.remove('uv-has-zoom');
    uvLayer.classList.remove('active');
    uvMask.classList.remove('active');
    // Hide all UV items
    uvLayer.querySelectorAll('.uv-item').forEach(el => el.classList.remove('uv-visible'));
    // Hide all post-it UV content
    document.querySelectorAll('.postit-uv-content').forEach(el => el.classList.remove('uv-revealed'));
  }

  function updateUVRadius(event, container) {
    const rect = container.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const xPct = (x / rect.width) * 100;
    const yPct = (y / rect.height) * 100;
    const radiusPx = Math.min(rect.width, rect.height) * 0.18;

    // Update pinboard-level mask — this single mask handles both normal and
    // zoomed states. When zoomed, CSS raises uv-mask above the zoomed element.
    const uvMask = document.getElementById('uv-mask');
    uvMask.style.background = `radial-gradient(circle ${radiusPx}px at ${xPct}% ${yPct}%, rgba(60,50,200,0.25) 0%, rgba(70,55,220,0.35) 70%, rgba(40,20,180,0.15) 95%, rgba(0,0,0,0.85) 100%)`;

    // Show/hide UV items based on proximity to cursor
    const uvLayer = document.getElementById('uv-layer');
    uvLayer.querySelectorAll('.uv-item').forEach(el => {
      const itemRect = el.getBoundingClientRect();
      const itemCenterX = itemRect.left + itemRect.width / 2 - rect.left;
      const itemCenterY = itemRect.top + itemRect.height / 2 - rect.top;
      const dist = Math.sqrt((x - itemCenterX) ** 2 + (y - itemCenterY) ** 2);
      if (dist < radiusPx * 1.1) {
        el.classList.add('uv-visible');
      } else {
        el.classList.remove('uv-visible');
      }
    });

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

  function renderUVItems() {
    const uvLayer = document.getElementById('uv-layer');
    if (!uvLayer) return;

    const currentWave = WaveSystem.getWave();
    let html = '';
    WaveSystem.getVisibleContent(PINBOARD_UV).filter(item => !item.postitId).forEach((item, i) => {
      if (item.type === 'arrow') {
        html += `<div class="uv-item uv-arrow" style="top:${item.from.top};left:${item.from.left};transform:rotate(${item.rotation || 0}deg)">
          ← ${item.label} →
        </div>`;
      } else if (item.type === 'note') {
        html += `<div class="uv-item uv-note" style="top:${item.position.top};left:${item.position.left};transform:rotate(${item.rotation || 0}deg)">
          ${item.text}
        </div>`;
      } else if (item.type === 'circle') {
        html += `<div class="uv-item uv-circle" style="top:${item.position.top};left:${item.position.left};width:${item.radius};height:${item.radius}">
          <span class="uv-circle-label">${item.label}</span>
        </div>`;
      }
    });
    uvLayer.innerHTML = html;
  }

})();
