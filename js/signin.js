// ============================================================
// KANAPUTZ OBSERVATORY — SIGN IN: the sign-in card (called "Save my progress" until 30 Dec 2026)
// ============================================================
// Signing in is optional: an email address, no password. The card explains why (progress
// is kept in this browser only) and is shown by itself twice at most — when a visitor
// closes their third desk object on a first visit (the pinboard counts as one), and on
// their first return visit — and at any time through SIGN IN on the strip.
//
// OPEN TO EVERY VISITOR since 29 Dec 2026 (ACCOUNT_OPEN true). To hide it again set
// ACCOUNT_OPEN to false: visitors then never see the card or the button and nothing is sent for them. A
// browser becomes a tester's once debug mode has been opened in it (D key, or three quick
// taps on the empty desk), or when it arrives through the link of a sign-in mail; it stays
// one (localStorage kanaputz_signin_test). The debug panel's SIGN-IN CARD button opens the
// card (Shift: as seen in the TikTok browser). Set ACCOUNT_OPEN to true to show it to all.
// The account service is written (a Cloudflare Worker, code kept outside this repository:
// POST /signin, /confirm, /sync, /signout). Once it is deployed, set ACCOUNT_API to its
// address: the card then goes live.
//
// How it works: the card sends the address, the first-visit date and what was opened; the
// service mails a link (and a six-digit code for a mail read on another device). The link
// opens this page with ?signin=<key>; the page presents the key and receives a device key,
// kept in this browser. From then on the browser sends new openings when a view is closed
// and takes back the account's progress: earliest first visit, merged list of openings.

const Signin = (function () {
  'use strict';

  const ACCOUNT_API = 'https://kanaputz-accounts.kanaputz.workers.dev';   // the account service (empty = nothing is sent)
  const ACCOUNT_OPEN = true;              // true = every visitor sees the card; false = testers only
  const TEST_KEY = 'kanaputz_signin_test';
  const KEY = 'kanaputz_signin';          // { objects: [...], askedFirst, askedReturn, signedIn, device, email, pending: { id, email, at } }
  const OBJECTS_BEFORE_ASKING = 3;

  // THE SENDER is named by its registered Chinese name only, never by its English name and
  // never with a Shilin address: the English name leads straight to where the Source is,
  // which the story gives away in Wave 5 only (decided 29 Dec 2026).
  // Texts by language (only English exists; the others fall back to it)
  const TEXT = {
    en: {
      title: 'Sign in',
      why: 'New content appears on this desk over the coming days. {where} If the browser clears its data, or if you change device, you start again from the beginning.',
      here: 'Your progress is kept in this browser only.',
      inApp: 'You are in the {app} browser, which may not remember you next time.',
      offer: 'Sign in with your email to keep your progress on every device, and to be told when new content arrives. No password: a link is sent to you. Signed in before? Use the same email and your progress comes back.',
      email: 'email address',
      news: 'Also send me news from the Kanaputz world.',
      privacyLink: 'What happens to my address?',
      privacy: 'Kanaputz is a project of 以太藝術有限公司, Taipei, Taiwan, which uses your address to keep your progress and to tell you when new content arrives. News about the Kanaputz world is sent only if you tick the box. Every mail has a link that stops them. Questions, or to have your data deleted: hello@kanaputz.com.',
      save: 'SIGN IN / SIGN UP',          // one button for a returning and a new visitor
      later: 'Not now',
      bad: 'Please check the email address.',
      preview: 'Preview only: the sign-in is not connected yet. Nothing was sent.',
      sent: 'Check your mail: the link in it brings you back here, signed in.',
      sentTitle: 'Check your mail',
      sentWhy: 'A link was sent to {email}. Open it on this device and you are signed in. Not there after a minute? Look in your spam folder.',
      codeAsk: 'Reading the mail on another device? Type the six-digit code from the mail here:',
      again: 'Use another address',
      resend: 'Send the mail again',
      resent: 'A new mail is on its way. Use the newest one.',
      closeBtn: 'Close',
      codeGo: 'OK',
      codeBad: 'That code does not match.',
      expired: 'That link or code no longer works. Ask for a new one.',
      codeUsed: 'That code was already used. If you opened the link in the mail, you are signed in in that window. Otherwise ask for a new one.',
      codeTries: 'Too many wrong codes. Ask for a new one.',
      tooMany: 'Too many requests. Please try again in an hour.',
      linkTitle: 'Finish signing in',
      linkWhy: 'Press the button to sign in on this device.',
      linkGo: 'SIGN IN',
      checking: 'One moment…',
      robot: 'The check that you are not a robot did not finish. If a box appeared above, tick it; if not, switch off your content blocker for this page or try another browser, then press the button again.',
      saved: 'Your progress is saved.',
      doneTitle: 'You are signed up',
      doneWhy: 'Your progress is now saved under {email}. What you open is kept, even if the browser clears its data.',
      doneWhyBare: 'Your progress is now saved. What you open is kept, even if the browser clears its data.',
      backTitle: 'Welcome back',
      backAs: 'You are signed in again as {email}.',
      backAsBare: 'You are signed in again.',
      backLoaded: 'Your saved progress is loaded.',
      doneOffer: 'On another phone or computer, press SIGN IN there and use the same email address.',
      doneOk: 'OK',
      failed: 'That did not work. Please try again in a moment.',
      strip: 'SIGN IN',
      stripSigned: 'SIGNED IN',
      accTitle: 'You are signed in',
      accWhy: 'This browser is signed in as {email}. Your progress is kept on that account.',
      accWhyBare: 'This browser is signed in. Your progress is kept on your account.',
      accOut: 'On a shared or public device, sign out when you leave: this browser is then cleared. Your progress stays stored on your account and comes back when you sign in again with the same email.',
      signOut: 'Sign out'
    }
  };
  // the Chinese texts come from js/i18n.js under signin.<key>
  let texts = null;
  const t = () => texts || (texts = (window.KanaputzText && KanaputzText.chinese) ? KanaputzText.table('signin', TEXT.en) : TEXT.en);

  // The browsers built into these apps often forget a visitor between two visits
  function inAppBrowser() {
    const ua = navigator.userAgent || '';
    if (/TikTok|musical_ly|BytedanceWebview/i.test(ua)) return 'TikTok';
    if (/Instagram/i.test(ua)) return 'Instagram';
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'Facebook';
    return null;
  }

  let mem = { objects: [], askedFirst: false, askedReturn: false, signedIn: false };
  function load() {
    try { mem = Object.assign(mem, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ }
    if (!Array.isArray(mem.objects)) mem.objects = [];
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* ignore */ }
  }

  const debugOn = () => !!document.querySelector('#room.debug');
  // The card exists for visitors only once the account service does
  const tester = () => { try { return localStorage.getItem(TEST_KEY) === '1'; } catch (e) { return false; } };
  const beTester = () => { try { localStorage.setItem(TEST_KEY, '1'); } catch (e) { /* ignore */ } };
  const live = () => {
    if (!ACCOUNT_API) return false;
    if (debugOn()) beTester();
    return ACCOUNT_OPEN || tester();
  };
  const available = () => (live() || debugOn()) && !mem.signedIn;
  const onStrip = () => live() || debugOn();          // the strip's button: SIGN IN, or SIGNED IN

  let card = null;
  function build() {
    if (card) return card;
    card = document.createElement('div');
    card.className = 'signin-overlay';
    card.hidden = true;
    card.innerHTML = `
      <form class="signin-card" role="dialog" aria-modal="true" aria-labelledby="signin-title" novalidate>
        <h2 class="signin-title" id="signin-title"></h2>
        <p class="signin-why"></p>
        <p class="signin-offer"></p>
        <input class="signin-email" type="email" name="email" autocomplete="email" inputmode="email" spellcheck="false">
        <label class="signin-news"><input type="checkbox" name="news"> <span></span></label>
        <button type="button" class="signin-privacy-link"></button>
        <p class="signin-privacy" hidden></p>
        <div class="signin-robot"></div>
        <p class="signin-msg" role="status" hidden></p>
        <div class="signin-code" hidden>
          <span class="signin-code-ask"></span>
          <input class="signin-code-in" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*">
          <button type="button" class="signin-code-go"></button>
        </div>
        <div class="signin-actions">
          <button type="submit" class="signin-save"></button>
          <button type="button" class="signin-later"></button>
          <button type="button" class="signin-resend signin-again"></button>
          <button type="button" class="signin-again signin-other"></button>
        </div>
      </form>`;
    document.body.appendChild(card);
    const q = (s) => card.querySelector(s);

    // Typing here must not reach the desk's keyboard shortcuts (D, Space, arrows)
    ['keydown', 'keyup'].forEach(ev => card.addEventListener(ev, (e) => {
      e.stopPropagation();
      if (ev === 'keydown' && e.key === 'Escape') close();
    }));
    card.addEventListener('click', (e) => { if (e.target === card) close(); });
    q('.signin-later').addEventListener('click', () => { if (q('.signin-card').classList.contains('signin-account')) signOut(); else close(); });
    q('.signin-privacy-link').addEventListener('click', () => { q('.signin-privacy').hidden = !q('.signin-privacy').hidden; });
    q('.signin-card').addEventListener('submit', (e) => {
      e.preventDefault();
      const c = q('.signin-card').classList;
      if (c.contains('signin-link')) useLink();
      else if (c.contains('signin-done')) close();
      else if (c.contains('signin-sent')) sendCode();
      else submit();
    });
    q('.signin-code-go').addEventListener('click', sendCode);
    // a message about the address or the code goes away as soon as it is corrected
    [q('.signin-email'), q('.signin-code-in')].forEach(el => el.addEventListener('input', () => say('')));
    q('.signin-other').addEventListener('click', () => { mem.pending = null; save(); open(); });
    q('.signin-resend').addEventListener('click', () => { const w = pending(); if (w) submit(w); else { mem.pending = null; save(); open(); } });
    return card;
  }

  function say(text, kind) {
    const m = card.querySelector('.signin-msg');
    m.textContent = text;
    m.dataset.kind = kind || '';
    m.hidden = !text;
  }

  // A sign-in mail is on its way: the request waits for its link or its code, 30 minutes
  const PENDING_MS = 30 * 60 * 1000;
  const pending = () => (mem.pending && Date.now() - mem.pending.at < PENDING_MS) ? mem.pending : null;

  // `app` forces the in-app wording (debug). SIGN IN ALWAYS OPENS THE FORM, and sending it
  // always sends a new mail (user's decision of 31 Dec 2026): "a link was sent" must never
  // mean an older mail. The last address asked for is filled in, to be sent again or changed
  function open(app) {
    openForm(app);
    const w = pending(), box = card.querySelector('.signin-email');
    if (w && !box.value) box.value = w.email;
  }
  function openForm(app) {
    build();
    const x = t(), q = (s) => card.querySelector(s);
    const inApp = app || inAppBrowser();
    q('.signin-card').classList.remove('signin-done', 'signin-sent', 'signin-account', 'signin-link');
    q('.signin-title').textContent = x.title;
    q('.signin-why').textContent = x.why.replace('{where}', inApp ? x.inApp.replace('{app}', inApp) : x.here);
    q('.signin-offer').textContent = x.offer;
    q('.signin-offer').hidden = false;
    q('.signin-email').placeholder = x.email;
    q('.signin-email').setAttribute('aria-label', x.email);
    q('.signin-news span').textContent = x.news;
    q('.signin-privacy-link').textContent = x.privacyLink;
    q('.signin-privacy').textContent = x.privacy;
    q('.signin-privacy').hidden = true;
    q('.signin-save').textContent = x.save;
    q('.signin-later').textContent = x.later;
    q('.signin-code-ask').textContent = x.codeAsk;
    q('.signin-code-go').textContent = x.codeGo;
    q('.signin-other').textContent = x.again;
    q('.signin-resend').textContent = x.resend;
    q('.signin-code').hidden = true;
    q('.signin-code-in').value = '';
    say('');
    card.hidden = false;
    if (live()) mountRobotCheck();
  }
  function close() { if (card) card.hidden = true; }

  // After the address is sent: where the mail went, and the box for its code
  function showSent() {
    openForm();
    const x = t(), q = (sel) => card.querySelector(sel), w = pending();
    q('.signin-card').classList.add('signin-sent');
    q('.signin-title').textContent = x.sentTitle;
    q('.signin-why').textContent = x.sentWhy.replace('{email}', w ? w.email : '');
    q('.signin-later').textContent = x.closeBtn;
    q('.signin-code').hidden = false;
  }

  // ----- the robot check (Cloudflare Turnstile) -----
  // Every sign-in request carries a token from Cloudflare's check, which the account service
  // verifies: without it a script could have mails sent to thousands of addresses. The check
  // shows nothing to most visitors and one tick box (in .signin-robot) to a few. The key below
  // is the public one. '' switches the check off on the site.
  const TURNSTILE_KEY = '0x4AAAAAAHIsyAAKUaiskXCA';
  const robot = { id: null, token: '', wait: null, loading: null };
  function loadRobotCheck() {
    if (!TURNSTILE_KEY) return Promise.resolve(false);
    if (!robot.loading) robot.loading = new Promise((done) => {
      const el = document.createElement('script');
      el.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      el.async = true;
      el.onload = () => done(!!window.turnstile);
      el.onerror = () => { robot.loading = null; done(false); };
      document.head.appendChild(el);
    });
    return robot.loading;
  }
  async function mountRobotCheck() {
    if (!(await loadRobotCheck()) || robot.id !== null || !card) return;
    try {
      robot.id = window.turnstile.render(card.querySelector('.signin-robot'), {
        sitekey: TURNSTILE_KEY, appearance: 'interaction-only', theme: 'dark', size: 'flexible',
        callback: (tok) => { robot.token = tok; if (robot.wait) robot.wait(tok); },
        'expired-callback': () => { robot.token = ''; try { window.turnstile.reset(robot.id); } catch (e) {} },
        'error-callback': () => { robot.token = ''; return true; }
      });
    } catch (e) { robot.id = null; }
    // when the tick box appears the card grows: on a phone the button below it must stay in view
    if (robot.id !== null && window.ResizeObserver && !robot.watch) {
      robot.watch = new ResizeObserver(() => {
        const box = card.querySelector('.signin-robot'), btn = card.querySelector('.signin-save');
        if (!card.hidden && box.offsetHeight > 10 && btn.getBoundingClientRect().bottom > window.innerHeight - 8) btn.scrollIntoView({ block: 'end' });
      });
      robot.watch.observe(card.querySelector('.signin-robot'));
    }
  }
  // The token for one request: waits for the check (and for the visitor's tick), 20 s at most
  async function robotToken() {
    if (!TURNSTILE_KEY) return '';
    await mountRobotCheck();
    if (robot.token || robot.id === null) return robot.token;
    return new Promise((done) => {
      const timer = setTimeout(() => { robot.wait = null; done(''); }, 20000);
      robot.wait = (tok) => { clearTimeout(timer); robot.wait = null; done(tok); };
    });
  }
  // a token works once: the check is asked for the next one
  function spendRobotToken() {
    robot.token = '';
    if (robot.id !== null && window.turnstile) try { window.turnstile.reset(robot.id); } catch (e) {}
  }

  // ----- talking to the account service -----
  async function api(path, body, device) {
    const headers = { 'Content-Type': 'application/json' };
    if (device) headers.Authorization = 'Bearer ' + device;
    const r = await fetch(ACCOUNT_API + path, { method: 'POST', headers, body: JSON.stringify(body || {}) });
    let data = {};
    try { data = await r.json(); } catch (e) { /* ignore */ }
    return { status: r.status, ok: r.ok, data };
  }
  // the language the site is shown in (KanaputzLang is a top-level const of lang.js: not a property of window)
  const siteLang = () => { try { return (typeof KanaputzLang !== 'undefined' && KanaputzLang.get()) || 'en'; } catch (e) { return 'en'; } };
  const safeNotes = () => ({ safe: WaveSystem.isSafeOpened(), dossier: WaveSystem.isOpened('safe-dossier') });

  // `again` = the waiting request, when the visitor asks for the mail once more
  async function submit(again) {
    const x = t();
    const email = again ? again.email : card.querySelector('.signin-email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say(x.bad, 'bad'); return; }
    if (!live()) { say(x.preview, 'bad'); return; }      // nothing leaves the browser
    const btn = card.querySelector('.signin-save');
    btn.disabled = true;
    try {
      let slow = setTimeout(() => say(x.checking), 600);
      const turnstile = await robotToken();
      clearTimeout(slow);
      const r = await api('/signin', Object.assign({
        email, turnstile,
        news: again ? !!again.news : card.querySelector('[name=news]').checked,
        firstVisit: WaveSystem.getFirstVisit(),
        opened: WaveSystem.getOpened(),
        lang: siteLang(),
        origin: inAppBrowser() || (document.referrer ? 'site' : 'direct')
      }, safeNotes()));
      if (r.ok) {
        mem.pending = { id: r.data.request, email, at: Date.now(), news: again ? !!again.news : card.querySelector('[name=news]').checked };
        save();
        showSent();
        if (again) say(x.resent);
      } else say(r.status === 429 ? x.tooMany : r.data.error === 'robot check' ? x.robot : x.failed, 'bad');
    } catch (e) {
      say(x.failed, 'bad');
    }
    spendRobotToken();
    btn.disabled = false;
  }

  async function sendCode() {
    const x = t();
    const code = card.querySelector('.signin-code-in').value.replace(/\D/g, '');
    const w = pending();
    if (!w) { mem.pending = null; save(); openForm(); say(x.expired, 'bad'); return; }
    if (code.length !== 6) { say(x.codeBad, 'bad'); return; }
    try {
      const r = await api('/confirm', { request: w.id, code, rehearsal: WaveSystem.getRehearsal() });
      if (r.ok) { signedIn(r.data); showDone(); }
      else if (r.data.error === 'wrong code') say(x.codeBad, 'bad');
      else {
        const why = r.data.error === 'code used' ? x.codeUsed : r.data.error === 'too many tries' ? x.codeTries : x.expired;
        mem.pending = null; save(); openForm(); say(why, 'bad');
      }
    } catch (e) { say(x.failed, 'bad'); }
  }

  // The confirmation after signing in: the card without its form, closed by its one button
  function showDone() {
    openForm();
    const x = t(), q = (sel) => card.querySelector(sel);
    q('.signin-card').classList.add('signin-done');
    const j = lastJoin, back = !!(j && j.known);
    q('.signin-title').textContent = back ? x.backTitle : x.doneTitle;
    q('.signin-why').textContent = !back
      ? (mem.email ? x.doneWhy.replace('{email}', mem.email) : x.doneWhyBare)
      : (mem.email ? x.backAs.replace('{email}', mem.email) : x.backAsBare) + ' '
        + x.backLoaded;
    q('.signin-offer').textContent = back ? '' : x.doneOffer;   // a returning visitor knows how it works
    q('.signin-offer').hidden = back;
    q('.signin-save').textContent = x.doneOk;
    say('');
    q('.signin-save').focus();
  }

  // The strip's button of a signed-in browser opens this: which address, and Sign out
  function showAccount() {
    openForm();
    const x = t(), q = (sel) => card.querySelector(sel);
    q('.signin-card').classList.add('signin-done', 'signin-account');
    q('.signin-title').textContent = x.accTitle;
    q('.signin-why').textContent = mem.email ? x.accWhy.replace('{email}', mem.email) : x.accWhyBare;
    q('.signin-offer').textContent = x.accOut;
    q('.signin-save').textContent = x.doneOk;
    q('.signin-later').textContent = x.signOut;
    say('');
    q('.signin-save').focus();
  }
  // Sign out: the last openings go to the account, then this browser leaves it and is cleared
  // (what was opened, the first visit, the safe, the lamp), so that the next person on a shared
  // device starts from the beginning. The progress stays on the account.
  async function signOut() {
    const key = mem.device;
    close();
    await sync();
    mem = { objects: [], askedFirst: true, askedReturn: true, signedIn: false };   // no card by itself right after
    sentUids = new Set();
    save();
    WaveSystem.forgetVisitor();
    paintStrip();
    if (key) { try { await api('/signout', {}, key); } catch (e) { /* the key is forgotten here anyway */ } }
  }

  // This browser is now signed in: keep its device key and take the account's progress
  let lastJoin = null;          // { known, added }: what the account brought to this browser
  function signedIn(data) {
    const had = new Set(WaveSystem.getOpened());
    const added = (data.opened || []).filter(u => !had.has(u)).length;
    lastJoin = { known: data.known === true || (data.known === undefined && added > 0), added };
    mem.email = data.email || (mem.pending && mem.pending.email) || null;
    mem.device = data.device;
    mem.signedIn = true;
    mem.pending = null;
    save();
    sentUids = new Set(data.opened || []);
    takeProgress(data);
    paintStrip();
    if (clockChanged()) sync();          // a test clock set here before signing in goes to the account
  }

  // THE TEST CLOCK (debug panel, js/waves.js) is shared through the account. A browser that
  // changed it tells the account (`setClock`); any other browser of the account takes the
  // account's, with its first visit as it is. Without a test clock on either side this is the
  // ordinary rule: the earliest first visit wins.
  const clockMark = () => { try { return localStorage.getItem('kanaputz_rehearsal_dirty') || ''; } catch (e) { return ''; } };
  const clockChanged = () => !!clockMark();
  function takeProgress(data) {
    if (data.email && data.email !== mem.email) { mem.email = data.email; save(); paintStrip(); }
    const theirs = Number(data.rehearsal) || 0;
    if (data.rehearsal !== undefined && !clockChanged() && theirs !== WaveSystem.getRehearsal()) {
      WaveSystem.adoptTestClock(theirs, data.firstVisit);
      WaveSystem.adoptProgress(null, data.opened);
    } else {
      WaveSystem.adoptProgress(data.firstVisit, data.opened);
    }
  }

  // The link of the sign-in mail: ?signin=<key>. A company's mail filter opens every link of a
  // mail to test it, scripts included, before the mail reaches its reader, and a key used on
  // arrival by anyone was then already spent (found 31 Dec 2026). So THE KEY IS USED AT ONCE
  // ONLY IN A BROWSER THAT KNOWS THE VISITOR: one that asked for a sign-in mail in the last 30
  // minutes, or that is or was signed in (a reminder's link). A filter's browser knows nothing;
  // like any browser that never asked (the mail read on another device), it gets the card
  // "Finish signing in" and the key is used on its button. The key leaves the address bar and
  // waits in sessionStorage, so that a reload keeps it.
  const LINK_KEY = 'kanaputz_signin_key';
  function linkKey() { try { return sessionStorage.getItem(LINK_KEY); } catch (e) { return null; } }
  function arriveByLink() {
    const url = new URL(location.href);
    const key = url.searchParams.get('signin');
    if (key) {
      try { sessionStorage.setItem(LINK_KEY, key); } catch (e) { /* asked again below */ }
      url.searchParams.delete('signin');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
    const k = key || linkKey();
    if (!k || !ACCOUNT_API) return false;
    if (!ACCOUNT_OPEN) beTester();        // a key can only come from a sign-in mail
    arrivedKey = k;
    if (pending() || mem.device || mem.email) useLink(true);   // this browser asked: no second click
    else showLinkCard();
    return true;
  }
  function showLinkCard() {
    openForm();
    const x = t(), q = (sel) => card.querySelector(sel);
    q('.signin-card').classList.add('signin-done', 'signin-link');
    q('.signin-title').textContent = x.linkTitle;
    q('.signin-why').textContent = x.linkWhy;
    q('.signin-offer').textContent = ''; q('.signin-offer').hidden = true;
    q('.signin-save').textContent = x.linkGo;
    say('');
    q('.signin-save').focus();
  }
  let arrivedKey = null;
  // quiet = used on arrival, with no card on screen until the answer is there
  async function useLink(quiet) {
    const x = t(), key = arrivedKey;
    if (!key) { open(); return; }
    const btn = quiet ? null : card.querySelector('.signin-save');
    if (btn) btn.disabled = true;
    try {
      const r = await api('/confirm', { token: key, rehearsal: WaveSystem.getRehearsal() });
      arrivedKey = null;
      try { sessionStorage.removeItem(LINK_KEY); } catch (e) { /* ignore */ }
      if (r.ok) { signedIn(r.data); showDone(); }
      else { mem.pending = null; save(); openForm(); say(x.expired, 'bad'); }
    } catch (e) {                               // offline: the key is kept, the button tries again
      if (quiet) showLinkCard();
      say(x.failed, 'bad');
    }
    if (btn) btn.disabled = false;
  }

  // A signed-in browser: a visit, and what was opened since the last exchange
  let sentUids = new Set();
  let syncing = false;
  async function sync() {
    if (!live() || !mem.device || syncing) return;
    syncing = true;
    let again = false;
    try {
      const fresh = WaveSystem.getOpened().filter(u => !sentUids.has(u));
      const mark = clockMark();           // the change being told; a later one keeps its own mark
      const setClock = !!mark;
      const r = await api('/sync', Object.assign({ opened: fresh, firstVisit: WaveSystem.getFirstVisit(),
        rehearsal: WaveSystem.getRehearsal(), lang: siteLang() },
        setClock ? { setClock: true } : {}, safeNotes()), mem.device);
      if (r.ok) {
        if (setClock && clockMark() === mark) { try { localStorage.removeItem('kanaputz_rehearsal_dirty'); } catch (e) { /* ignore */ } }
        fresh.forEach(u => sentUids.add(u));
        (r.data.opened || []).forEach(u => sentUids.add(u));
        takeProgress(r.data);
        again = clockChanged();           // the clock was changed again meanwhile: tell that too
      } else if (r.status === 401) {
        // the account is gone, or this browser was signed out: back to an unsigned visitor
        mem.device = null; mem.signedIn = false; mem.email = null; save(); paintStrip();
      }
    } catch (e) { /* offline: the next view closed tries again */ }
    syncing = false;
    if (again) sync();
  }

  // SIGN IN on the strip — or, signed in, SIGNED IN (the card it opens names the address)
  function paintStrip() {
    const b = document.getElementById('strip-save');
    if (!b) return;
    const x = t();
    b.textContent = mem.signedIn ? x.stripSigned : x.strip;   // the address is in the card only, never on the desk
    const show = onStrip();
    if (b.hidden === show) {
      b.hidden = !show;
      document.dispatchEvent(new CustomEvent('kanaputz:strip'));   // the line beside it has less room
    }
  }

  // A desk object was closed: the third different one on a first visit brings the card
  function objectClosed(view) {
    if (!view) return;
    const name = view === 'dossier-detail' ? 'safe-detail' : view;
    if (!mem.objects.includes(name)) { mem.objects.push(name); save(); }
    if (mem.device) { sync(); return; }
    if (!live() || mem.signedIn || mem.askedFirst || !WaveSystem.isFirstVisit()) return;
    if (mem.objects.length >= OBJECTS_BEFORE_ASKING) {
      mem.askedFirst = true; save();
      setTimeout(() => open(), 600);     // once the view has closed
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    load();
    if (!live()) { mem.device = null; mem.signedIn = false; }   // nothing to be signed in to
    const b = document.getElementById('strip-save');
    if (b) b.addEventListener('click', (e) => { e.stopPropagation(); if (mem.signedIn) showAccount(); else open(); });
    paintStrip();
    // debug mode switches the preview on and off
    const room = document.getElementById('room');
    if (room) new MutationObserver(paintStrip).observe(room, { attributes: true, attributeFilter: ['class'] });
    if (arriveByLink()) return;
    if (mem.device) { sync(); return; }
    // The first return visit, not signed in: once, a moment after the desk is there
    if (live() && !mem.signedIn && !mem.askedReturn && !WaveSystem.isFirstVisit()) {
      mem.askedReturn = true; mem.askedFirst = true; save();
      setTimeout(() => open(), 2500);
    }
  });
  // Signed in or out in another window of this browser (the mail's link opens one): this
  // window starts again, so that it never shows a card or a list that is no longer true
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    let now = false;
    try { now = !!(JSON.parse(e.newValue || '{}').signedIn); } catch (err) { /* ignore */ }
    if (now !== !!mem.signedIn) location.reload();
  });
  document.addEventListener('kanaputz:closed', (e) => objectClosed(e.detail && e.detail.view));
  document.addEventListener('kanaputz:testclock', () => sync());

  // START OVER in the debug panel: the account this browser is signed in with is deleted
  async function erase() {
    if (!mem.device) return true;
    try { const r = await api('/erase', {}, mem.device); return r.ok || r.status === 401; } catch (e) { return false; }
  }
  document.addEventListener('kanaputz:lang', paintStrip);

  // The test panel's REMINDER MAIL line: what the account service sees for this account (not a
  // visit), and with `send` the mail that is due goes out now (an account on a test clock only)
  async function reminder(send) {
    if (!live() || !mem.device) return null;
    try { const r = await api('/reminder', send ? { send: true } : {}, mem.device); return r.ok ? r.data : { error: r.status }; }
    catch (e) { return { error: 'offline' }; }
  }
  return { open, close, available, showDone, erase, reminder, isSignedIn: () => !!mem.device };
})();
