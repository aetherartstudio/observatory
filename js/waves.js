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

  // THE TEST CLOCK (testing before launch, debug panel): a browser can be given its own launch
  // date in the past, so that the story clock really runs on it — first visit, catch-up,
  // countdown, account. Kept in localStorage `kanaputz_rehearsal` (ms); a signed-in browser
  // shares it with its account (js/signin.js), so every device of that account follows.
  // ?rehearse=<ms> in the address sets it too, ?rehearse=off ends it. Visitors never have it.
  const REHEARSAL_KEY = 'kanaputz_rehearsal';
  const REHEARSAL_DIRTY = 'kanaputz_rehearsal_dirty';   // changed here, not yet told to the account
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
  let rehearsal = (function () {
    try {
      const v = Number(localStorage.getItem(REHEARSAL_KEY));
      return (v > 0 && v <= Date.now()) ? v : null;
    } catch (e) { return null; }
  })();
  let LAUNCH_DATE = rehearsal ? new Date(rehearsal) : REAL_LAUNCH;

  // Gallery opening day (Week 12). Flips the Source Monitor from
  // installation footage to the live crystal feed. Adjust to the real
  // date once the Gallery team fixes it.
  let GALLERY_DATE = new Date(LAUNCH_DATE.getTime() + 34 * 86400000);
  function setLaunch(ms) {
    rehearsal = (ms > 0) ? Math.round(ms) : null;
    LAUNCH_DATE = rehearsal ? new Date(rehearsal) : REAL_LAUNCH;
    GALLERY_DATE = new Date(LAUNCH_DATE.getTime() + 34 * 86400000);
    try {
      if (rehearsal) localStorage.setItem(REHEARSAL_KEY, String(rehearsal));
      else localStorage.removeItem(REHEARSAL_KEY);
    } catch (e) { /* ignore */ }
  }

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
    const now = Date.now();
    const live = Math.max(0, (now - LAUNCH_DATE.getTime()) / DAY_MS);
    const first = Math.max(0, ((state.firstVisit || now) - LAUNCH_DATE.getTime()) / DAY_MS);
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
    state.firstVisit = Date.now();   // a browser that forgot everything: a first visit again
    state.lastDay = null;
    prevDay = null;
    opened = new Set();
    saveOpened();
    state.debugOverride = null;
    state.debugDay = null;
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
  // While the debug panel shows one wave or day (a look at the content, not a visit), what is
  // opened is remembered only until the look ends: never saved, never sent to the account.
  let lookOpened = new Set();
  const isOpened = (uid) => opened.has(uid) || lookOpened.has(uid);
  // One identifier or a list. Fires `kanaputz:opened` on document when something was added.
  function markOpened(uids) {
    let added = false;
    const into = (state.debugOverride !== null) ? lookOpened : opened;
    [].concat(uids).forEach(u => {
      if (typeof u === 'string' && u && !isOpened(u)) { into.add(u); added = true; }
    });
    if (!added) return;
    if (into === opened) saveOpened();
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
  function forgetOpened() {
    opened = new Set();
    lookOpened = new Set();
    saveOpened();
    document.dispatchEvent(new CustomEvent('kanaputz:opened'));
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
    if (Date.now() < LAUNCH_DATE.getTime()) return null;
    const c = clock();
    const today = Math.floor(c.story + 1e-9);
    const src = stripSources();
    const since = prevDay;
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
  // ===== THE TEST CLOCK (debug panel) =====
  // { join, since }: the story day of the first visit and the days gone by since — null when
  // the real launch date applies.
  function getTestClock() {
    if (!rehearsal) return null;
    const now = Date.now();
    const fv = state.firstVisit || now;
    return { join: Math.max(0, (fv - rehearsal) / DAY_MS), since: Math.max(0, (now - fv) / DAY_MS) };
  }
  // Sets it: the game started `join` days before this visitor's first visit, and `since` days
  // have gone by since that visit. Both are made real by moving the launch date and the first
  // visit into the past — like setting the computer's clock forward, without touching it.
  // join === null: back to the real launch date, a first visit again.
  function setTestClock(join, since) {
    const now = Date.now();
    const before = getTestClock();
    state.debugOverride = null;
    state.debugDay = null;
    lookOpened = new Set();
    if (join === null) {
      setLaunch(null);
      state.firstVisit = now;
      prevDay = null;
    } else {
      join = Math.max(0, Math.min(99, Math.round(join)));
      since = Math.max(0, Math.min(60, Math.round(since * 4) / 4));
      // time moved forward on the same joining day: the moment before counts as the last visit
      const forward = before && Math.round(before.join) === join && since > before.since;
      prevDay = forward ? daysSinceLaunch() : null;
      state.firstVisit = Math.round(now - since * DAY_MS);
      setLaunch(now - (join + since) * DAY_MS);
    }
    state.lastDay = daysSinceLaunch();
    try {
      localStorage.setItem(REHEARSAL_DIRTY, String(now) + '.' + Math.random().toString(36).slice(2, 8));   // one mark per change
      sessionStorage.setItem('kanaputz_prev_day', prevDay === null ? '' : String(prevDay));
    } catch (e) { /* ignore */ }
    saveState();
    document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave(), debug: true } }));
    document.dispatchEvent(new CustomEvent('kanaputz:testclock'));
    updateDebugPanel();
  }
  // The account's test clock arrives on this browser (js/signin.js): taken as it is
  function adoptTestClock(launchMs, firstVisitMs) {
    setLaunch(launchMs > 0 ? launchMs : null);
    if (typeof firstVisitMs === 'number' && firstVisitMs > 0) state.firstVisit = firstVisitMs;
    state.lastDay = daysSinceLaunch();
    saveState();
    document.dispatchEvent(new CustomEvent('wavechange', { detail: { wave: getWave(), debug: true } }));
    updateDebugPanel();
  }

  // START OVER (debug panel): this browser forgets everything — progress, safe, lamp, sign-in,
  // test clock — and the account it is signed in with is deleted on the server. The language stays.
  async function startOver() {
    const signed = (typeof Signin !== 'undefined') && Signin.isSignedIn && Signin.isSignedIn();
    const text = 'START OVER\n\nThis browser forgets everything: what was opened, the safe, the lamp, the sign-in and the test clock.\n\n'
      + (signed ? 'The account this browser is signed in with is deleted on the server: its address and its progress.'
                : 'This browser is not signed in, so nothing is deleted on the server. To delete an account, sign in with its address first, then press START OVER.');
    if (!window.confirm(text)) return;
    if (signed) {
      const done = await Signin.erase();
      if (!done && !window.confirm('The account could not be deleted on the server (no connection, or the service has not been updated). Clear this browser anyway?')) return;
    }
    try {
      Object.keys(localStorage).filter(k => k.indexOf('kanaputz_') === 0 && k !== 'kanaputz_lang').forEach(k => localStorage.removeItem(k));
      sessionStorage.removeItem('kanaputz_prev_day');
    } catch (e) { /* ignore */ }
    location.reload();
  }

  function clearDebugOverride() {
    state.debugOverride = null;
    state.debugDay = null;
    lookOpened = new Set();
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
      <div class="debug-title">TEST PANEL</div>
      <div class="debug-section">1 · TEST AS A VISITOR <span>real: kept, and shared with your account</span></div>
      <div class="debug-days">
        <span>JOINED ON DAY</span>
        <button class="debug-action-btn" id="debug-join-prev" title="First visit one story day earlier (Shift: 5)">◀</button>
        <span id="debug-join-label"></span>
        <button class="debug-action-btn" id="debug-join-next" title="First visit one story day later (Shift: 5)">▶</button>
      </div>
      <div class="debug-days">
        <span>TIME SINCE</span>
        <button class="debug-action-btn" id="debug-since-prev" title="Clock 6 hours back (Shift: 1 day)">◀</button>
        <span id="debug-since-label"></span>
        <button class="debug-action-btn" id="debug-since-next" title="Clock 6 hours forward (Shift: 1 day)">▶</button>
        <button class="debug-action-btn" id="debug-join-off" title="End the test: the real launch date applies again">REAL DATE</button>
      </div>
      <div class="debug-day-info" id="debug-join-info"></div>
      <div class="debug-days">
        <span>REMINDER MAIL</span>
        <button class="debug-action-btn" id="debug-remind-check" title="What the account service sees for your account now. Not a visit">CHECK</button>
        <button class="debug-action-btn" id="debug-remind-send" title="Send the mail that is due, now, to your own address (test clock only)">SEND NOW</button>
      </div>
      <div class="debug-day-info" id="debug-remind-info">Move TIME SINCE forward, then CHECK: it says what the service sees for your account.</div>
      <div class="debug-section">2 · LOOK AT ONE DAY <span>content check: nothing is kept</span></div>
      <div class="debug-waves">
        <span>WAVE</span>
        ${[1,2,3,4,5].map(w => `<button class="debug-wave-btn" data-wave="${w}">${w}</button>`).join('')}
      </div>
      <div class="debug-days">
        <button class="debug-action-btn" id="debug-day-prev" title="Previous day ( [ )">◀</button>
        <span id="debug-day-label"></span>
        <button class="debug-action-btn" id="debug-day-next" title="Next day ( ] )">▶</button>
        <button class="debug-action-btn" id="debug-day-all" title="The whole wave">ALL</button>
        <button class="debug-action-btn" id="debug-organic" title="Stop looking: back to the visit of part 1">END LOOK</button>
      </div>
      <div class="debug-day-info" id="debug-day-info"></div>
      <div class="debug-section">3 · TOOLS</div>
      <div class="debug-actions">
        <button class="debug-action-btn" id="debug-safe-toggle"></button>
        <button class="debug-action-btn" id="debug-signin" title="Open the sign-in card (Shift: as in the TikTok browser)">SIGN-IN CARD</button>
        <button class="debug-action-btn debug-reset" id="debug-reset" title="This browser forgets everything, and its account is deleted on the server">START OVER</button>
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
    // The test clock: the story day of the first visit, and the time gone by since
    const join = (dJoin, dSince) => (e) => {
      const t = getTestClock();
      const big = e.shiftKey;
      setTestClock((t ? Math.round(t.join) : 0) + (t ? dJoin * (big ? 5 : 1) : 0),
                   (t ? Math.round(t.since * 4) / 4 : 0) + (t ? dSince * (big ? 1 : 0.25) : 0));
    };
    document.getElementById('debug-join-prev').addEventListener('click', join(-1, 0));
    document.getElementById('debug-join-next').addEventListener('click', join(1, 0));
    document.getElementById('debug-since-prev').addEventListener('click', join(0, -1));
    document.getElementById('debug-since-next').addEventListener('click', join(0, 1));
    document.getElementById('debug-join-off').addEventListener('click', () => setTestClock(null, 0));
    // REMINDER MAIL: ask the account service what it sees for this account, or have the due mail sent now
    const remind = (send) => async () => {
      const box = document.getElementById('debug-remind-info');
      if (typeof Signin === 'undefined' || !Signin.isSignedIn()) { box.textContent = 'Sign in first: reminders go to accounts only.'; return; }
      box.textContent = 'Asking the service…';
      const r = await Signin.reminder(send);
      if (!r || r.error) { box.textContent = r && r.error === 404 ? 'The service does not know this yet: paste its newest code into Cloudflare.' : 'The service did not answer.'; return; }
      const parts = ['The service’s switch for all visitors is ' + (r.on ? 'ON' : 'OFF (setting REMINDERS)')];
      if (!r.mail) parts.push('mail service not set up');
      if (!r.schedule) parts.push('the release schedule could not be read');
      else {
        parts.push('YOUR ACCOUNT: last visit ' + r.away + ' days ago, on story day ' + r.seen);
        parts.push('now story day ' + r.today + ': ' + r.fresh + ' new observations');
        parts.push(r.sent + ' reminder' + (r.sent === 1 ? '' : 's') + ' sent since that visit');
        if (!r.testClock) parts.push('no test clock on the account');
        parts.push(r.due ? 'DUE NOW: ' + (r.due === 'final' ? 'the last mail' : 'a reminder') : 'nothing due — ' + r.why);
      }
      if (r.ceiling) parts.push('DAILY CEILING: ' + r.ceiling.today + ' of ' + r.ceiling.limit + ' reminders sent today');
      if (r.hook && r.hook.on) parts.push('POSTMARK NOTICES: ' + (r.hook.error ? r.hook.error : 'in place'));
      if (r.news) parts.push('NEWS LIST (BREVO): ' + (!r.news.on ? 'not set up in the service' : r.news.error ? r.news.error : r.news.sent ? 'you were added to the list' : r.news.state === 'subscribed' ? 'you are on the list' : r.news.state === 'unsubscribed' ? 'you unsubscribed' : 'news box not ticked'));
      if (r.crm) parts.push('AIRTABLE: ' + (!r.crm.on ? 'not set up in the service' : r.crm.error ? r.crm.error : r.crm.sent ? 'your record was updated' : 'your record is up to date'));
      // what the user ticked or set in the Fans table (Remove, Category, VIP); a service that does not answer this is the version before 2 Jan 2027
      if (r.fans) parts.push('FANS TABLE: ' + (!r.fans.on ? 'not set up in the service' : r.fans.error ? r.fans.error : r.fans.wait ? 'read less than a minute ago: wait, then CHECK again' : r.fans.read + ' marked lines read, ' + r.fans.removed + ' removed, ' + r.fans.groups + ' sent to Brevo'));
      else if (r.crm) parts.push('FANS TABLE: the service online is the older version (paste the new one into Cloudflare)');
      if (send) parts.push(r.sentNow ? 'MAIL SENT: look in your inbox and spam' : 'NOT SENT' + (r.refused ? ' — ' + r.refused : ''));
      box.textContent = parts.join(' · ');
    };
    document.getElementById('debug-remind-check').addEventListener('click', remind(false));
    document.getElementById('debug-remind-send').addEventListener('click', remind(true));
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
    document.getElementById('debug-signin').addEventListener('click', (e) => {
      if (typeof Signin !== 'undefined') Signin.open(e.shiftKey ? 'TikTok' : null);
    });
    document.getElementById('debug-organic').addEventListener('click', clearDebugOverride);
    document.getElementById('debug-reset').addEventListener('click', startOver);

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
    // which wave and day of that wave a story day falls in
    const where = (day) => {
      let w = 1;
      for (let i = 2; i <= MAX_WAVE; i++) if (day >= TIME_GATES[i]) w = i;
      return 'wave ' + w + ' day ' + (day - TIME_GATES[w]);
    };
    const span = (d) => { const h = Math.round(d * 24); return Math.floor(h / 24) + ' d' + (h % 24 ? ' ' + (h % 24) + ' h' : ''); };
    const t = getTestClock();
    set('debug-join-label', t ? String(Math.round(t.join)) : 'off');
    set('debug-since-label', t ? span(t.since) : '—');
    const strip = t ? getStrip() : null;
    const nextIn = (strip && strip.nextInMs !== null) ? span(strip.nextInMs / DAY_MS) : null;
    set('debug-join-info', !t
      ? 'Off: the real launch date applies and the story has not started. Press an arrow to start a test.'
      : 'You are on story day ' + f1(c.story) + ' (' + where(Math.floor(c.story + 1e-9)) + '). '
        + (c.caughtUp ? 'You have caught up with the story.' : 'The story itself is on day ' + f1(c.live)
          + ': you catch up in ' + f1(c.catchUp) + ' d, at ' + (Math.round(c.speed * 100) / 100) + ' story days a day.')
        + (nextIn ? ' Next content in ' + nextIn + '.' : ' Everything is released.')
        + (state.debugOverride !== null ? ' (Hidden while part 2 shows one day.)' : ''));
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
      set('debug-day-label', state.debugOverride === null ? 'off' : 'DAY: all');
      set('debug-day-info', state.debugOverride === null ? 'Off: the desk shows the visit of part 1. Choose a wave to look at its content.' : 'Wave ' + w + ', all days. Content arrives on days ' + dropDays.join(', '));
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
      btn.classList.toggle('active', state.debugOverride !== null && parseInt(btn.dataset.wave) === getWave());   // lit only while looking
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
      if (state.debugOverride !== null) return;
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
    forgetVisitor: resetState,          // sign-out: this browser starts from the beginning
    isRehearsal: () => !!rehearsal,
    getRehearsal: () => rehearsal || 0,
    getTestClock, setTestClock, adoptTestClock,
    isFirstVisit: () => prevDay === null,
    getStrip,
    paceFor
  };
})();
