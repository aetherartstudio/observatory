// ============================================================
// KANAPUTZ OBSERVATORY — Wave System Controller (v12)
// ============================================================
// TIME-ONLY release across 5 waves (design brief v12).
// Waves unlock purely on elapsed time since LAUNCH_DATE; inside
// each wave, individual items drip in on per-item `releaseDay`
// offsets. No engagement thresholds, no accounts.
//
// THE PERSONAL CLOCK (Dec 2026): the story has fixed days (day 0 = launch) and every
// entry belongs to its story day for good. A visitor who follows from launch gets one
// story day per real day. A visitor whose first visit comes later starts on story day 0
// all the same and moves through the same days faster, until they reach the day the
// live story is on: see paceFor(). Nobody ever sees content before its real date.
// localStorage keeps only cosmetic, loss-tolerant flags
// (UV lamp found/used, safe opened, first-visit markers).
//
// Wave map (offsets from LAUNCH_DATE = Week 6 Day 1 of the
// social calendar):
//   W1  +0d   "They are everywhere — and they have names"
//   W2  +12d  "Something is wrong"           (with the Fading)
//   W3  +20d  "Converging on Taipei"         (Phase 4 opens)
//   W4  +27d  "The Source is in Shilin"      (safe puzzle live)
//   W5  +32d  "The full picture"             (gallery bridge)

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
  const REAL_LAUNCH = new Date('2027-12-31T00:00:00Z');

  // REHEARSAL (testing before launch): a browser can be given its own launch date in the
  // past, so that the story clock really runs on it — first visit, catch-up, countdown,
  // and the first-visit date travelling between signed-in devices. Set from the debug
  // panel (REHEARSE, which makes the JOIN DAY preview real) or by opening the site with
  // ?rehearse=<ms> (the link the panel gives for a second device); ?rehearse=off ends it.
  // Kept in localStorage `kanaputz_rehearsal`. Visitors never have it.
  const REHEARSAL_KEY = 'kanaputz_rehearsal';
  (function readRehearsalLink() {
    try {
      const url = new URL(location.href);
      const v = url.searchParams.get('rehearse');
      if (v === null) return;
      if (/^\d{12,14}$/.test(v)) localStorage.setItem(REHEARSAL_KEY, v);
      else localStorage.removeItem(REHEARSAL_KEY);
      url.searchParams.delete('rehearse');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) { /* ignore */ }
  })();
  const REHEARSAL = (function () {
    try {
      const v = Number(localStorage.getItem(REHEARSAL_KEY));
      return (v > 0 && v < Date.now()) ? v : null;
    } catch (e) { return null; }
  })();
  const LAUNCH_DATE = REHEARSAL ? new Date(REHEARSAL) : REAL_LAUNCH;

  // Gallery opening day (Week 12). Flips the Source Monitor from
  // installation footage to the live crystal feed. Adjust to the real
  // date once the Gallery team fixes it.
  const GALLERY_DATE = new Date(LAUNCH_DATE.getTime() + 34 * 86400000);

  // Time gates: days since LAUNCH_DATE for each wave. Wave 1 lasts 12 days (it was 14 until
  // Dec 2026: two empty days were removed, so every later wave starts two days earlier)
  const TIME_GATES = { 1: 0, 2: 12, 3: 20, 4: 27, 5: 32 };

  // ===== STATE (cosmetic flags only — safe to lose) =====
  let state = {
    uvLampFound: false,   // discovered the hidden clickable
    uvLampUsed: false,    // actually toggled UV on pinboard
    safeOpened: false,    // entered the right combination
    safeKey: null,        // key derived from that combination — decrypts the dossier
    liveEntryShown: false, // the one-time "live typing" terminal moment
    firstVisit: null,     // when this browser first opened the desk (ms) — sets the personal clock
    lastDay: null,        // the story day reached at the previous visit — "new since your last visit"
    debugOverride: null,
    debugDay: null,       // debug only: day inside the previewed wave (null = whole wave)
    debugJoin: null,      // debug only: pretend the first visit was on this story day…
    debugSince: 0,        // …and that this many real days have passed since
    debugPrevDay: null    // debug only: the story day at the step before (the "last visit")
  };

  // Feature availability per wave (v12)
  const featureWaves = {
    uvLampObject:  3, // the hidden lamp appears in the clutter from W3, with the first UV writing
    safeDossier:   3, // opened earlier, the safe holds only a teaser
    sourceMonitor: 5
  };

  // ===== TIME =====
  const DAY_MS = 86400000;
  const OPENING_DAY = Math.round((GALLERY_DATE - LAUNCH_DATE) / DAY_MS);  // story day the Source room opens
  const STORY_END = OPENING_DAY + 1;   // number of story days (35): the last content drop is on OPENING_DAY
  const MAX_SPEED = 3.5;               // story days per real day, at most
  const MAX_CATCHUP = 7;               // real days, unless MAX_SPEED makes it longer

  // The pace of a visitor whose first visit came `delay` story days after launch:
  // the catch-up takes half the delay, rounded up to a whole day, 7 days at most; it ends on
  // the day the live story will have reached by then (never past the end of the story).
  // Never faster than 3.5 story days per real day: from a delay of 18 days the speed stays
  // there and the catch-up takes longer — 8 days for a delay of 20, 10 days at most.
  function paceFor(delay) {
    if (!(delay > 0)) return { catchUp: 0, speed: 1 };
    let catchUp = Math.min(MAX_CATCHUP, Math.ceil(delay / 2));
    let speed = Math.min(delay + catchUp, STORY_END) / catchUp;
    if (speed > MAX_SPEED) {
      speed = MAX_SPEED;
      catchUp = Math.min(delay / (MAX_SPEED - 1), STORY_END / MAX_SPEED);
    }
    return { catchUp, speed };
  }

  // Where the live story and this visitor are, in story days (fractions included).
  //   live  — the story day reached by a visitor who follows from launch
  //   first — the live story day at this visitor's first visit (their delay)
  //   story — the story day this visitor has reached: never ahead of `live`
  function clock() {
    let live, first;
    if (state.debugJoin !== null) {
      first = state.debugJoin;
      live = first + state.debugSince;
    } else {
      const now = Date.now();
      live = Math.max(0, (now - LAUNCH_DATE.getTime()) / DAY_MS);
      first = Math.max(0, ((state.firstVisit || now) - LAUNCH_DATE.getTime()) / DAY_MS);
    }
    const pace = paceFor(first);
    const since = Math.max(0, live - first);
    const reached = pace.speed * since;
    return {
      live, first, since,
      story: Math.min(live, reached),
      caughtUp: reached >= live,
      catchUp: pace.catchUp, speed: pace.speed
    };
  }

  // Whole story days this visitor has reached — what every content gate runs on
  function daysSinceLaunch() {
    return Math.floor(clock().story + 1e-9);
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
    // by the visitor's own clock: the live view arrives when they reach the opening day
    return clock().story >= OPENING_DAY;
  }

  // Hours since the Source room opened (negative before). Debug: the previewed day at midnight.
  function hoursSinceOpening() {
    if (state.debugOverride !== null) {
      if (!isGalleryLive()) return -1;
      const openDay = Math.round((GALLERY_DATE - LAUNCH_DATE) / 86400000) - TIME_GATES[MAX_WAVE];
      return state.debugDay === null ? 0 : (state.debugDay - openDay) * 24;
    }
    // real time, the same for every visitor: the Source's figures are shared
    return (clock().live - OPENING_DAY) * 24;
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
      state.firstVisit = (typeof saved.firstVisit === 'number') ? saved.firstVisit : null;
      state.lastDay = (typeof saved.lastDay === 'number') ? saved.lastDay : null;
      state.debugJoin = (typeof saved.debugJoin === 'number') ? saved.debugJoin : null;
      state.debugSince = (state.debugJoin !== null && typeof saved.debugSince === 'number') ? saved.debugSince : 0;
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
        firstVisit: state.firstVisit,
        lastDay: state.lastDay,
        debugOverride: state.debugOverride,
        debugDay: state.debugDay,
        debugJoin: state.debugJoin,
        debugSince: state.debugSince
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
    state.firstVisit = Date.now();   // a browser that forgot everything: a first visit again
    state.lastDay = null;
    prevDay = null;
    opened = new Set();
    saveOpened();
    state.debugOverride = null;
    state.debugDay = null;
    state.debugJoin = null;
    state.debugSince = 0;
    saveState();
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
    state.debugJoin = null;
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
    state.debugJoin = null;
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

  // The remembered key no longer opens the dossier (it was re-encrypted with a
  // new salt): the safe is closed again, to be dialled once more.
  function forgetSafe() {
    state.safeOpened = false;
    state.safeKey = null;
    saveState();
    updateDebugPanel();
  }

  // ===== WHAT THIS VISITOR HAS OPENED =====
  // A list of permanent identifiers (the `uid` of an entry, plus 'source', 'safe-teaser'
  // and 'safe-dossier'), kept in the browser under its own key. It drives the glow on
  // everything unopened; later it travels with a signed-in visitor's progress.
  // Losing it is harmless: the whole desk glows again.
  const OPENED_KEY = 'kanaputz_opened';
  let opened = new Set();
  function loadOpened() {
    try {
      const raw = JSON.parse(localStorage.getItem(OPENED_KEY) || '[]');
      opened = new Set(Array.isArray(raw) ? raw.filter(x => typeof x === 'string') : []);
    } catch (e) { opened = new Set(); }
  }
  function saveOpened() {
    try { localStorage.setItem(OPENED_KEY, JSON.stringify([...opened])); } catch (e) { /* ignore */ }
  }
  const isOpened = (uid) => opened.has(uid);
  // One identifier or a list. Fires `kanaputz:opened` on document when something was added.
  function markOpened(uids) {
    let added = false;
    [].concat(uids).forEach(u => {
      if (typeof u === 'string' && u && !opened.has(u)) { opened.add(u); added = true; }
    });
    if (!added) return;
    saveOpened();
    document.dispatchEvent(new CustomEvent('kanaputz:opened'));
  }
  // A signed-in visitor's progress, as the account service holds it: the earliest first
  // visit wins and the two lists of opened entries are merged (js/signin.js)
  function adoptProgress(firstVisitMs, list) {
    let moved = false;
    if (typeof firstVisitMs === 'number' && firstVisitMs > 0 && (!state.firstVisit || firstVisitMs < state.firstVisit)) {
      state.firstVisit = firstVisitMs;
      saveState();
      moved = true;
    }
    markOpened(Array.isArray(list) ? list : []);
    if (moved) {
      state.lastDay = daysSinceLaunch();
      saveState();
      document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave() } }));
      updateDebugPanel();
    }
  }
  // A signed-in browser's account must forget too, or its list comes back at the next sync:
  // `kanaputz_forget` is the note js/signin.js reads (kept until the service has answered).
  function forgetOpened() {
    opened = new Set();
    saveOpened();
    try { localStorage.setItem('kanaputz_forget', '1'); } catch (e) { /* ignore */ }
    document.dispatchEvent(new CustomEvent('kanaputz:opened'));
    document.dispatchEvent(new CustomEvent('kanaputz:forgotten'));
  }

  // ===== THE STRIP: what is new, and when the next content comes =====
  // The objects whose new content the strip announces (the UV layer is meant to be found)
  function stripSources() {
    return {
      terminal: typeof SIGHTINGS !== 'undefined' ? SIGHTINGS : [],
      map: [].concat(typeof MAP_SIGHTINGS !== 'undefined' ? MAP_SIGHTINGS : [], typeof SHILIN_DOTS !== 'undefined' ? SHILIN_DOTS : []),
      journal: typeof JOURNAL_PAGES !== 'undefined' ? JOURNAL_PAGES : [],
      pinboard: typeof PINBOARD_ITEMS !== 'undefined' ? PINBOARD_ITEMS : [],
      tapes: typeof CASSETTE_TAPES !== 'undefined' ? CASSETTE_TAPES : []
    };
  }
  const storyDayOf = (item) => (TIME_GATES[item.wave] || 0) + (item.releaseDay || 0);

  // The story day this visitor had reached at their previous visit (null on a first visit).
  // Kept for the whole tab session, so a reload does not lose "new since your last visit".
  let prevDay = null;
  function notePreviousVisit() {
    let kept = null;
    try { kept = sessionStorage.getItem('kanaputz_prev_day'); } catch (e) { /* ignore */ }
    prevDay = (kept !== null && kept !== '') ? Number(kept) : state.lastDay;
    if (kept === null) {
      try { sessionStorage.setItem('kanaputz_prev_day', prevDay === null ? '' : String(prevDay)); } catch (e) { /* ignore */ }
    }
    state.lastDay = daysSinceLaunch();
    saveState();
  }

  // { fresh: { terminal, map, journal, pinboard, tapes }, nextInMs } — or null when the strip
  // has nothing to say: before launch, and in the wave/day preview of the debug panel.
  //   fresh    — entries released between the previous visit and now and not opened yet, per object
  //   nextInMs — real time until this visitor reaches the next story day with new content
  //              (null once everything has been released)
  function getStrip() {
    if (state.debugOverride !== null) return null;
    if (state.debugJoin === null && Date.now() < LAUNCH_DATE.getTime()) return null;
    const c = clock();
    const today = Math.floor(c.story + 1e-9);
    const src = stripSources();
    const since = (state.debugJoin !== null) ? state.debugPrevDay : prevDay;
    const fresh = {};
    let next = null;
    Object.keys(src).forEach(k => {
      fresh[k] = 0;
      src[k].forEach(it => {
        const d = storyDayOf(it);
        if (d > today) { if (next === null || d < next) next = d; }
        else if (since !== null && since !== undefined && d > since && !opened.has(it.uid)) fresh[k]++;
      });
    });
    let nextInMs = null;
    if (next !== null) {
      // the visitor reaches day `next` when both their own pace and the live story have
      const byPace = (next - c.speed * c.since) / c.speed;
      const byLive = next - c.live;
      nextInMs = Math.max(0, byPace, byLive) * DAY_MS;
    }
    return { fresh, nextInMs };
  }

  // Debug: preview a late joiner. `join` = the story day of the first visit (null = off),
  // `since` = real days gone by since then. Replaces the wave/day preview while it is on.
  // Debug: make the JOIN DAY preview real on this browser — the launch date moves into the
  // past and the first visit is set accordingly, so the real clock gives the same story day.
  // The page reloads. Pressed again (END REHEARSAL), the browser returns to the real launch date.
  function toggleRehearsal() {
    try {
      if (REHEARSAL) {
        localStorage.removeItem(REHEARSAL_KEY);
        state.firstVisit = Date.now();
      } else {
        if (state.debugJoin === null) return;
        const now = Date.now();
        localStorage.setItem(REHEARSAL_KEY, String(Math.round(now - (state.debugJoin + state.debugSince) * DAY_MS)));
        state.firstVisit = Math.round(now - state.debugSince * DAY_MS);
      }
      state.debugJoin = null; state.debugSince = 0; state.debugOverride = null; state.debugDay = null; state.debugPrevDay = null;
      state.lastDay = null;
      saveState();
      // a rehearsal is a fresh test: nothing opened, here and on the account
      opened = new Set();
      saveOpened();
      localStorage.setItem('kanaputz_forget', '1');
      location.reload();
    } catch (e) { /* ignore */ }
  }

  function setJoinDebug(join, since) {
    // stepping forward in time on the same joining day: the step before counts as the last visit
    const sameJoin = state.debugJoin !== null && join !== null && Math.round(join) === state.debugJoin;
    state.debugPrevDay = (sameJoin && since > state.debugSince) ? daysSinceLaunch() : null;
    state.debugOverride = null;
    state.debugDay = null;
    state.debugJoin = (join === null) ? null : Math.max(0, Math.min(99, Math.round(join)));
    state.debugSince = (join === null) ? 0 : Math.max(0, Math.min(60, Math.round(since * 4) / 4));
    saveState();
    document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave(), debug: true } }));
    updateDebugPanel();
  }

  function clearDebugOverride() {
    state.debugOverride = null;
    state.debugDay = null;
    state.debugJoin = null;
    state.debugSince = 0;
    saveState();
    document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave(), debug: true } }));
    updateDebugPanel();
  }

  function setWave(n) { setWaveDebug(n); }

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

  // ===== ENGAGEMENT API (v12: cosmetic flags only) =====
  // Wave progression no longer consumes engagement. The tracked flags
  // that remain are the two skill gates + the one-time live entry.
  function trackEngagement(type, id) {
    switch (type) {
      case 'uvLampFind': state.uvLampFound = true; break;
      case 'uvLamp':     state.uvLampUsed = true; break;
      case 'safe':       if (!id) return; state.safeOpened = true; state.safeKey = id; break;
      case 'liveEntry':  state.liveEntryShown = true; break;
      default: return;
    }
    saveState();
    updateDebugPanel();
  }

  // ===== GATE QUERIES =====
  function isSafeOpened() { return state.safeOpened; }
  function getSafeKey() { return state.safeKey; }
  // The lamp only exists from its wave on — an old "found" flag means nothing before it
  function isUVLampFound() { return state.uvLampFound && getWave() >= featureWaves.uvLampObject; }
  function isLiveEntryShown() { return state.liveEntryShown; }

  function isFeatureAvailable(featureId) {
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
      <div class="debug-days debug-join">
        <span>JOIN DAY</span>
        <button class="debug-action-btn" id="debug-join-prev" title="First visit one story day earlier (Shift: 5)">◀</button>
        <span id="debug-join-label"></span>
        <button class="debug-action-btn" id="debug-join-next" title="First visit one story day later (Shift: 5)">▶</button>
        <span>+</span>
        <button class="debug-action-btn" id="debug-since-prev" title="6 hours earlier (Shift: 1 day)">◀</button>
        <span id="debug-since-label"></span>
        <button class="debug-action-btn" id="debug-since-next" title="6 hours later (Shift: 1 day)">▶</button>
        <button class="debug-action-btn" id="debug-join-off">OFF</button>
      </div>
      <div class="debug-day-info" id="debug-join-info"></div>
      <div class="debug-days">
        <button class="debug-action-btn" id="debug-rehearse" title="Make the JOIN DAY above real on this browser: the story clock runs from a launch date in the past"></button>
      </div>
      <div class="debug-day-info debug-rehearse-info" id="debug-rehearse-info"></div>
      <div class="debug-actions">
        <button class="debug-action-btn" id="debug-safe-toggle"></button>
        <button class="debug-action-btn" id="debug-signin" title="Open the sign-in card (Shift: as in the TikTok browser)">SIGN-IN CARD</button>
        <button class="debug-action-btn" id="debug-unopen" title="Forget what was opened: everything glows again">UNOPEN</button>
        <button class="debug-action-btn" id="debug-organic">⟳ CLOCK</button>
        <button class="debug-action-btn debug-reset" id="debug-reset">✕ RESET</button>
      </div>
      <div class="debug-source">
        <span>SOURCE</span>
        <input type="range" id="debug-source-range" min="0" max="100" value="60">
        <span id="debug-source-val">auto</span>
        <button class="debug-action-btn" id="debug-source-auto">AUTO</button>
        <button class="debug-action-btn" id="debug-source-spark">SPARK</button>
      </div>
      <div class="debug-info">
        <div>Clock wave: <span id="debug-wave-earned"></span> | Showing: <span id="debug-wave-num"></span></div>
        <div>Story day: <span id="debug-days"></span> | Next gate: <span id="debug-time-gate"></span></div>
        <div>Gallery live: <span id="debug-gallery"></span></div>
        <div>UV found: <span id="debug-uv-found">✗</span> | UV used: <span id="debug-uv">✗</span> | Safe: <span id="debug-safe-open">NO</span></div>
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
    // Late joiner preview: the story day of the first visit, and the real days gone by since
    const join = (dJoin, dSince) => (e) => {
      const on = state.debugJoin !== null;
      const big = e.shiftKey;
      setJoinDebug((on ? state.debugJoin : 0) + dJoin * (big ? 5 : 1),
                   (on ? state.debugSince : 0) + dSince * (big ? 1 : 0.25));
    };
    document.getElementById('debug-join-prev').addEventListener('click', join(-1, 0));
    document.getElementById('debug-join-next').addEventListener('click', join(1, 0));
    document.getElementById('debug-since-prev').addEventListener('click', join(0, -1));
    document.getElementById('debug-since-next').addEventListener('click', join(0, 1));
    document.getElementById('debug-join-off').addEventListener('click', () => setJoinDebug(null, 0));
    document.getElementById('debug-rehearse').addEventListener('click', toggleRehearsal);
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
    document.getElementById('debug-source-spark').addEventListener('click', () => document.dispatchEvent(new CustomEvent('source-spark')));
    document.getElementById('debug-unopen').addEventListener('click', forgetOpened);
    document.getElementById('debug-signin').addEventListener('click', (e) => {
      if (typeof Signin !== 'undefined') Signin.open(e.shiftKey ? 'TikTok' : null);
    });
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
    const c = clock();
    const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
    set('debug-days', daysSinceLaunch() + ' (live story: day ' + Math.floor(c.live + 1e-9) + ')');
    set('debug-join-label', state.debugJoin === null ? 'off' : String(state.debugJoin));
    set('debug-since-label', state.debugJoin === null ? '—' : state.debugSince + ' d');
    // which wave and day of that wave a story day falls in
    const where = (day) => {
      let w = 1;
      for (let i = 2; i <= MAX_WAVE; i++) if (day >= TIME_GATES[i]) w = i;
      return 'W' + w + ' day ' + (day - TIME_GATES[w]);
    };
    set('debug-join-info',
      (c.first > 0
        ? 'Catch-up ' + f1(c.catchUp) + ' d at ' + (Math.round(c.speed * 100) / 100) + ' story days/day'
        : 'No delay: one story day per day')
      + ' — visitor on story day ' + f1(c.story) + ' (' + where(Math.floor(c.story + 1e-9)) + ')'
      + (c.caughtUp ? ', live' : ', live story on day ' + f1(c.live)));
    const day = (ms) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
    set('debug-rehearse', REHEARSAL ? 'END REHEARSAL' : 'REHEARSE');
    set('debug-rehearse-info', REHEARSAL
      ? 'REHEARSAL: launch ' + day(REHEARSAL) + ' UTC, first visit ' + day(state.firstVisit || Date.now())
        + ' UTC. On another device open: ' + location.origin + location.pathname + '?rehearse=' + REHEARSAL
      : (state.debugJoin === null ? 'Set JOIN DAY, then REHEARSE makes it real on this browser.' : 'REHEARSE makes this joining date real on this browser.'));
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
    loadOpened();
    if (!state.firstVisit) { state.firstVisit = Date.now(); saveState(); }
    notePreviousVisit();
    createDebugPanel();
    document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave() } }));

    // Re-check the clock every minute — a wave or drip that unlocks
    // mid-session appears without a reload (subtle notification via app.js).
    let lastWave = getWave();
    let lastDay = daysSinceLaunch();
    setInterval(() => {
      if (state.debugOverride !== null || state.debugJoin !== null) return;
      const w = computeWaveFromClock();
      const day = daysSinceLaunch();
      if (w !== lastWave) {
        const prev = lastWave;
        lastWave = w;
        lastDay = day;
        document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: w } }));
        document.dispatchEvent(new CustomEvent('waveunlock', { detail: { wave: w, previousWave: prev } }));
      } else if (day !== lastDay) {
        // a new story day inside the wave (every few hours for a visitor who is catching up)
        lastDay = day;
        document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: w } }));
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
    isSafeOpened,
    getSafeKey,
    forgetSafe,
    isUVLampFound,
    isLiveEntryShown,
    isGalleryLive, hoursSinceOpening,
    toggleDebugPanel,
    getItemAgeDays,
    setDay: setDayDebug,
    stepDay: stepDayDebug,
    isOpened,
    getOpened: () => [...opened],
    adoptProgress,
    markOpened,
    forgetOpened,
    getClock: clock,
    getFirstVisit: () => state.firstVisit,
    isRehearsal: () => !!REHEARSAL,
    isFirstVisit: () => prevDay === null,
    getStrip,
    paceFor,
    setJoin: setJoinDebug
  };
})();
