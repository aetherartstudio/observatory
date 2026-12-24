// ============================================================
// KANAPUTZ OBSERVATORY — Wave System Controller (v12)
// ============================================================
// TIME-ONLY release across 5 waves (design brief v12).
// Waves unlock purely on elapsed time since LAUNCH_DATE; inside
// each wave, individual items drip in on per-item `releaseDay`
// offsets. No engagement thresholds, no accounts.
// localStorage keeps only cosmetic, loss-tolerant flags
// (UV lamp found/used, safe opened, first-visit markers).
//
// Wave map (offsets from LAUNCH_DATE = Week 6 Day 1 of the
// social calendar):
//   W1  +0d   "They are everywhere — and they have names"
//   W2  +14d  "Something is wrong"           (with the Fading)
//   W3  +22d  "Converging on Taipei"         (Phase 4 opens)
//   W4  +29d  "The Source is in Shilin"      (safe puzzle live)
//   W5  +34d  "The full picture"             (gallery bridge)

const WaveSystem = (function() {
  'use strict';

  const STORAGE_KEY = 'kanaputz_observatory_state';
  const SCHEMA_VERSION = 3; // bumped for v12 restructure (5 waves, time-only)
  const MAX_WAVE = 5;

  // ===== LAUNCH CONFIGURATION =====
  // SET TO THE REAL LAUNCH DATE (Week 6 Day 1 of the social calendar)
  // BEFORE GO-LIVE. While this date is in the future, organic visitors
  // see Wave 1 launch-day content only — use the debug panel (D key)
  // to preview any wave.
  const LAUNCH_DATE = new Date('2026-12-31T00:00:00Z');

  // Gallery opening day (Week 12). Flips the Source Monitor from
  // installation footage to the live crystal feed. Adjust to the real
  // date once the Gallery team fixes it.
  const GALLERY_DATE = new Date(LAUNCH_DATE.getTime() + 36 * 86400000);

  // Time gates: days since LAUNCH_DATE for each wave (v12 offsets)
  const TIME_GATES = { 1: 0, 2: 14, 3: 22, 4: 29, 5: 34 };

  // ===== STATE (cosmetic flags only — safe to lose) =====
  let state = {
    uvLampFound: false,   // discovered the hidden clickable
    uvLampUsed: false,    // actually toggled UV on pinboard
    safeOpened: false,    // entered the right combination
    safeKey: null,        // key derived from that combination — decrypts the dossier
    liveEntryShown: false, // the one-time "live typing" terminal moment
    debugOverride: null,
    debugDay: null        // debug only: day inside the previewed wave (null = whole wave)
  };

  // Feature availability per wave (v12)
  const featureWaves = {
    terminal:      1,
    map:           1,
    mapFootage:    2,
    journal:       1,
    pinboard:      1,
    cassette:      1,
    uvLampObject:  3, // the hidden lamp appears in the clutter from W3, with the first UV writing
    uv:            1, // UV toggle appears after uvLampFound, not wave-gated
    safe:          1, // safe is in the desk art from launch
    safeDial:      1, // dial turns from launch; code hints arrive W3 (hard) → W5 (easy)
    safeDossier:   3, // opened earlier, the safe holds only a teaser
    sourceMonitor: 5
  };

  // ===== TIME =====
  function daysSinceLaunch() {
    const diff = Date.now() - LAUNCH_DATE.getTime();
    return Math.max(0, Math.floor(diff / 86400000));
  }

  function timeGateMet(wave) {
    return daysSinceLaunch() >= (TIME_GATES[wave] || 0);
  }

  // Highest wave whose time gate has passed — the only wave authority
  function computeWaveFromClock() {
    let w = 1;
    for (let i = 2; i <= MAX_WAVE; i++) {
      if (timeGateMet(i)) w = i; else break;
    }
    return w;
  }

  function isGalleryLive() {
    // Debug: live from the opening day of the last wave (ALL = whole wave)
    if (state.debugOverride !== null) {
      const openDay = Math.round((GALLERY_DATE - LAUNCH_DATE) / 86400000) - TIME_GATES[MAX_WAVE];
      return state.debugOverride >= MAX_WAVE && (state.debugDay === null || state.debugDay >= openDay);
    }
    return Date.now() >= GALLERY_DATE.getTime();
  }

  // ===== LOCALSTORAGE (wrapped — in-app browsers may wipe or block) =====
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || saved.version !== SCHEMA_VERSION) {
        localStorage.removeItem(STORAGE_KEY);
        return;
      }
      state.uvLampFound = !!saved.uvLampFound;
      state.uvLampUsed = !!saved.uvLampUsed;
      state.safeKey = (typeof saved.safeKey === 'string') ? saved.safeKey : null;
      state.safeOpened = !!saved.safeOpened && !!state.safeKey;
      state.liveEntryShown = !!saved.liveEntryShown;
      state.debugOverride = (typeof saved.debugOverride === 'number') ? saved.debugOverride : null;
      state.debugDay = (state.debugOverride !== null && typeof saved.debugDay === 'number') ? saved.debugDay : null;
    } catch (err) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: SCHEMA_VERSION,
        uvLampFound: state.uvLampFound,
        uvLampUsed: state.uvLampUsed,
        safeOpened: state.safeOpened,
        safeKey: state.safeKey,
        liveEntryShown: state.liveEntryShown,
        debugOverride: state.debugOverride,
        debugDay: state.debugDay
      }));
    } catch (err) { /* storage unavailable — degrade gracefully */ }
  }

  function resetState() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    state.uvLampFound = false;
    state.uvLampUsed = false;
    state.safeOpened = false;
    state.safeKey = null;
    state.liveEntryShown = false;
    state.debugOverride = null;
    state.debugDay = null;
    document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave(), debug: true } }));
    updateDebugPanel();
  }

  // ===== WAVE CONTROL =====
  function getWave() {
    return (state.debugOverride !== null) ? state.debugOverride : computeWaveFromClock();
  }

  // Debug override — preview any wave. The safe keeps its state (use the
  // panel's SAFE button).
  function setWaveDebug(n) {
    state.debugOverride = Math.max(1, Math.min(MAX_WAVE, n));
    state.debugDay = null;
    // Back before the lamp is on the desk: it cannot have been found yet
    if (state.debugOverride < featureWaves.uvLampObject) {
      state.uvLampFound = false;
      state.uvLampUsed = false;
    }
    saveState();
    document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave(), debug: true } }));
    updateDebugPanel();
  }

  // Debug day stepping — preview one day of the selected wave at a time.
  // null = the whole wave (every drip shown).
  function waveLength(w) {
    if (w < MAX_WAVE) return TIME_GATES[w + 1] - TIME_GATES[w];
    // the last wave ends on the day the Source room opens (its last content drop)
    return Math.max(1, Math.round((GALLERY_DATE - LAUNCH_DATE) / 86400000) - TIME_GATES[MAX_WAVE] + 1);
  }

  function setDayDebug(day) {
    if (state.debugOverride === null) state.debugOverride = getWave();
    state.debugDay = (day === null) ? null
      : Math.max(0, Math.min(waveLength(state.debugOverride) - 1, day));
    saveState();
    document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave(), debug: true } }));
    updateDebugPanel();
  }

  function stepDayDebug(delta) {
    const last = waveLength(getWave()) - 1;
    if (state.debugOverride === null || state.debugDay === null) {
      setDayDebug(delta > 0 ? 0 : last);
    } else {
      setDayDebug(state.debugDay + delta);
    }
  }

  // Days since launch as the content gates should see them: the simulated
  // day while stepping in debug, the real clock otherwise.
  function contentDays() {
    if (state.debugOverride !== null && state.debugDay !== null) {
      return TIME_GATES[state.debugOverride] + state.debugDay;
    }
    return daysSinceLaunch();
  }

  // How many days an item has been on the desk (0 = arrived today)
  function getItemAgeDays(item) {
    const today = debugShowsWholeWave()
      ? TIME_GATES[state.debugOverride] + waveLength(state.debugOverride) - 1
      : contentDays();
    return Math.max(0, today - ((TIME_GATES[item.wave] || 0) + (item.releaseDay || 0)));
  }

  function debugShowsWholeWave() {
    return state.debugOverride !== null && state.debugDay === null;
  }

  // Debug safe toggle. Opening needs the real combination (the dossier is
  // encrypted with it): app.js asks for it once, then the key is remembered.
  function toggleSafeDebug() {
    if (!state.safeOpened && !state.safeKey) {
      document.dispatchEvent(new CustomEvent('debugsafeunlock'));
      return;
    }
    state.safeOpened = !state.safeOpened;
    saveState();
    document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave(), debug: true } }));
    updateDebugPanel();
  }

  function clearDebugOverride() {
    state.debugOverride = null;
    state.debugDay = null;
    saveState();
    document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave(), debug: true } }));
    updateDebugPanel();
  }

  function setWave(n) { setWaveDebug(n); }

  // Days elapsed inside a given wave's window (for drip gating)
  function daysIntoWave(wave) {
    return daysSinceLaunch() - (TIME_GATES[wave] || 0);
  }

  // Item visibility: wave gate + per-item drip offset.
  // In debug override the whole selected wave (all drips) is shown, unless a
  // day has been picked — then the gates run on that simulated day.
  function itemVisible(item, wave) {
    if (item.wave > wave) return false;
    if (item.replacedByWave && wave >= item.replacedByWave) return false;
    // replacedByDay: swapped for a newer version N days into its own wave
    if (item.replacedByDay != null) {
      if (wave > item.wave || debugShowsWholeWave()) return false;
      if (contentDays() - (TIME_GATES[item.wave] || 0) >= item.replacedByDay) return false;
    }
    if (debugShowsWholeWave()) return true;
    const rd = item.releaseDay || 0;
    return contentDays() - (TIME_GATES[item.wave] || 0) >= rd;
  }

  function getVisibleContent(array) {
    const wave = getWave();
    return array.filter(item => itemVisible(item, wave));
  }

  // An item counts as "newly pinned" for ~3 days after its release —
  // returning visitors spot what changed (the pin sits askew).
  function isNewlyReleased(item) {
    if (debugShowsWholeWave()) return false;
    const releaseDays = (TIME_GATES[item.wave] || 0) + (item.releaseDay || 0);
    const age = contentDays() - releaseDays;
    return age >= 0 && age < 3;
  }

  // Next scheduled content drop (for the terminal footer).
  // Scans an array of items for the soonest future release.
  function getNextDropInfo(arrays) {
    let bestDays = null;
    (arrays || []).forEach(arr => {
      arr.forEach(item => {
        const rel = (TIME_GATES[item.wave] || 0) + (item.releaseDay || 0);
        if (rel > contentDays() && (bestDays === null || rel < bestDays)) bestDays = rel;
      });
    });
    if (bestDays === null) return null;
    const when = new Date(LAUNCH_DATE.getTime() + bestDays * 86400000);
    // Shown as a countdown: a calendar date would be the real one, which does
    // not match the dates in the story, and the station has no home time zone
    const inDays = Math.max(1, Math.ceil(bestDays - contentDays()));
    const y = when.getUTCFullYear();
    const m = String(when.getUTCMonth() + 1).padStart(2, '0');
    const d = String(when.getUTCDate()).padStart(2, '0');
    return { date: `${y}-${m}-${d}`, label: inDays === 1 ? 'IN 1 DAY' : `IN ${inDays} DAYS` };
  }

  // ===== ENGAGEMENT API (v12: cosmetic flags only) =====
  // Wave progression no longer consumes engagement. The tracked flags
  // that remain are the two skill gates + the one-time live entry.
  function trackEngagement(type, id) {
    switch (type) {
      case 'uvLampFind': state.uvLampFound = true; break;
      case 'uvLamp':     state.uvLampUsed = true; break;
      case 'safe':       if (!id) return; state.safeOpened = true; state.safeKey = id; break;
      case 'liveEntry':  state.liveEntryShown = true; break;
      default: return; // journal/tape/mapDot/… — accepted, no longer stored
    }
    saveState();
    updateDebugPanel();
  }

  // ===== GATE QUERIES =====
  function isSafeDialAvailable() { return getWave() >= featureWaves.safeDial; }
  function isSafeOpened() { return state.safeOpened; }
  function getSafeKey() { return state.safeKey; }
  // The lamp only exists from its wave on — an old "found" flag means nothing before it
  function isUVLampFound() { return state.uvLampFound && getWave() >= featureWaves.uvLampObject; }
  function isLiveEntryShown() { return state.liveEntryShown; }
  function hasTapePlayed() { return true; } // no per-tape history in v12

  function isFeatureAvailable(featureId) {
    if (featureId === 'safeDial') return isSafeDialAvailable();
    if (featureId === 'uv') return isUVLampFound();
    return getWave() >= (featureWaves[featureId] || 999);
  }

  // ===== DEBUG PANEL =====
  function createDebugPanel() {
    const panel = document.createElement('div');
    panel.id = 'wave-debug-panel';
    panel.className = 'wave-debug-panel';
    panel.innerHTML = `
      <div class="debug-title">WAVE CONTROL (v12 — time-only)</div>
      <div class="debug-waves">
        ${[1,2,3,4,5].map(w => `<button class="debug-wave-btn" data-wave="${w}">${w}</button>`).join('')}
      </div>
      <div class="debug-days">
        <button class="debug-action-btn" id="debug-day-prev" title="Previous day ( [ )">◀</button>
        <span id="debug-day-label"></span>
        <button class="debug-action-btn" id="debug-day-next" title="Next day ( ] )">▶</button>
        <button class="debug-action-btn" id="debug-day-all">ALL</button>
      </div>
      <div class="debug-day-info" id="debug-day-info"></div>
      <div class="debug-actions">
        <button class="debug-action-btn" id="debug-safe-toggle"></button>
        <button class="debug-action-btn" id="debug-organic">⟳ CLOCK</button>
        <button class="debug-action-btn debug-reset" id="debug-reset">✕ RESET</button>
      </div>
      <div class="debug-source">
        <span>SOURCE</span>
        <input type="range" id="debug-source-range" min="0" max="100" value="60">
        <span id="debug-source-val">auto</span>
        <button class="debug-action-btn" id="debug-source-auto">AUTO</button>
      </div>
      <div class="debug-info">
        <div>Clock wave: <span id="debug-wave-earned"></span> | Showing: <span id="debug-wave-num"></span></div>
        <div>Days since launch: <span id="debug-days"></span> | Next gate: <span id="debug-time-gate"></span></div>
        <div>Gallery live: <span id="debug-gallery"></span></div>
        <div>UV found: <span id="debug-uv-found">✗</span> | UV used: <span id="debug-uv">✗</span> | Safe dial: <span id="debug-safe-dial">NO</span> | Safe: <span id="debug-safe-open">NO</span></div>
      </div>
      <div class="debug-features" id="debug-features"></div>
    `;
    document.body.appendChild(panel);

    panel.querySelectorAll('.debug-wave-btn').forEach(btn => {
      btn.addEventListener('click', () => setWaveDebug(parseInt(btn.dataset.wave)));
    });
    document.getElementById('debug-safe-toggle').addEventListener('click', toggleSafeDebug);
    document.getElementById('debug-day-prev').addEventListener('click', () => stepDayDebug(-1));
    document.getElementById('debug-day-next').addEventListener('click', () => stepDayDebug(1));
    document.getElementById('debug-day-all').addEventListener('click', () => setDayDebug(null));
    // [ and ] step a day while the panel is open (works inside a detail view too)
    document.addEventListener('keydown', (e) => {
      if (!panel.classList.contains('visible')) return;
      if (e.key === '[') stepDayDebug(-1);
      if (e.key === ']') stepDayDebug(1);
    });
    // Source intensity by hand (Monitor C): drag to force the reading, AUTO to release it
    const srcRange = document.getElementById('debug-source-range');
    const srcVal = document.getElementById('debug-source-val');
    const setSource = (v) => {
      srcVal.textContent = v === null ? 'auto' : v + '%';
      document.dispatchEvent(new CustomEvent('source-debug', { detail: v }));
    };
    srcRange.addEventListener('input', () => setSource(parseInt(srcRange.value, 10)));
    document.getElementById('debug-source-auto').addEventListener('click', () => setSource(null));
    document.getElementById('debug-organic').addEventListener('click', clearDebugOverride);
    document.getElementById('debug-reset').addEventListener('click', resetState);

    updateDebugPanel();
  }

  function updateDebugPanel() {
    const panel = document.getElementById('wave-debug-panel');
    if (!panel) return;

    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set('debug-wave-earned', computeWaveFromClock());
    set('debug-wave-num', getWave() + (state.debugOverride !== null ? ' (override)' : ''));
    set('debug-days', daysSinceLaunch());
    const clockWave = computeWaveFromClock();
    if (clockWave >= MAX_WAVE) {
      set('debug-time-gate', 'ALL OPEN');
    } else {
      const nextW = clockWave + 1;
      set('debug-time-gate', `W${nextW} in ${TIME_GATES[nextW] - daysSinceLaunch()}d`);
    }
    set('debug-gallery', isGalleryLive() ? 'YES' : 'NO');

    // Day stepper: which day is shown, what lands on it, when the next change is
    const w = getWave();
    const last = waveLength(w) - 1;
    const sources = {
      terminal: typeof SIGHTINGS !== 'undefined' ? SIGHTINGS : [],
      map: [].concat(typeof MAP_SIGHTINGS !== 'undefined' ? MAP_SIGHTINGS : [], typeof SHILIN_DOTS !== 'undefined' ? SHILIN_DOTS : []),
      journal: typeof JOURNAL_PAGES !== 'undefined' ? JOURNAL_PAGES : [],
      pinboard: typeof PINBOARD_ITEMS !== 'undefined' ? PINBOARD_ITEMS : [],
      tapes: typeof CASSETTE_TAPES !== 'undefined' ? CASSETTE_TAPES : []
    };
    const dropDays = [];
    Object.values(sources).forEach(arr => arr.forEach(it => {
      if (it.wave === w && dropDays.indexOf(it.releaseDay || 0) < 0) dropDays.push(it.releaseDay || 0);
    }));
    dropDays.sort((a, b) => a - b);
    if (state.debugOverride === null || state.debugDay === null) {
      set('debug-day-label', state.debugOverride === null ? 'DAY: clock' : 'DAY: all');
      set('debug-day-info', 'Content arrives on days ' + dropDays.join(', '));
    } else {
      const d = state.debugDay;
      set('debug-day-label', 'DAY ' + d + ' / ' + last);
      const today = Object.keys(sources)
        .map(k => [k, sources[k].filter(it => it.wave === w && (it.releaseDay || 0) === d).length])
        .filter(p => p[1] > 0).map(p => p[0] + ' +' + p[1]);
      const next = dropDays.filter(x => x > d)[0];
      set('debug-day-info', (today.length ? 'New today: ' + today.join(' · ') : 'Nothing new today')
        + (next !== undefined ? ' — next: day ' + next : ' — last drop of this wave'));
    }
    set('debug-uv-found', state.uvLampFound ? '✓' : '✗');
    set('debug-uv', state.uvLampUsed ? '✓' : '✗');
    set('debug-safe-dial', isSafeDialAvailable() ? 'YES' : 'NO');
    set('debug-safe-open', state.safeOpened ? 'YES' : 'NO');
    const safeBtn = document.getElementById('debug-safe-toggle');
    if (safeBtn) {
      safeBtn.textContent = state.safeOpened ? 'CLOSE SAFE' : 'OPEN SAFE';
    }

    panel.querySelectorAll('.debug-wave-btn').forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.wave) === getWave());
    });

    const featEl = document.getElementById('debug-features');
    if (featEl) {
      featEl.innerHTML = Object.keys(featureWaves).map(f => {
        const available = isFeatureAvailable(f);
        return `<span class="${available ? 'feat-on' : 'feat-off'}">${f}</span>`;
      }).join('');
    }
  }

  function toggleDebugPanel() {
    const panel = document.getElementById('wave-debug-panel');
    if (panel) panel.classList.toggle('visible');
  }

  // ===== INITIALIZATION =====
  document.addEventListener('DOMContentLoaded', () => {
    loadState();
    createDebugPanel();
    document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave() } }));

    // Re-check the clock every minute — a wave or drip that unlocks
    // mid-session appears without a reload (subtle notification via app.js).
    let lastWave = getWave();
    setInterval(() => {
      if (state.debugOverride !== null) return;
      const w = computeWaveFromClock();
      if (w !== lastWave) {
        const prev = lastWave;
        lastWave = w;
        document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: w } }));
        document.dispatchEvent(new CustomEvent('waveunlock', { detail: { wave: w, previousWave: prev } }));
      }
      updateDebugPanel();
    }, 60000);
  });

  // Public API (superset of v10 so existing callers keep working)
  return {
    setWave,
    getWave,
    getVisibleContent,
    trackEngagement,
    isFeatureAvailable,
    isSafeDialAvailable,
    isSafeOpened,
    getSafeKey,
    isUVLampFound,
    isLiveEntryShown,
    isGalleryLive,
    isNewlyReleased,
    getNextDropInfo,
    hasTapePlayed,
    toggleDebugPanel,
    resetState,
    clearDebugOverride,
    daysSinceLaunch,
    daysIntoWave,
    timeGateMet,
    getItemAgeDays,
    setDay: setDayDebug,
    stepDay: stepDayDebug
  };
})();
