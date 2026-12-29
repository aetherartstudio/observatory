// ============================================================
// KANAPUTZ OBSERVATORY — "Save my progress": the sign-in card
// ============================================================
// Signing in is optional: an email address, no password. The card explains why (progress
// is kept in this browser only) and is shown by itself twice at most — when a visitor
// closes their third desk object on a first visit (the pinboard counts as one), and on
// their first return visit — and at any time through SAVE MY PROGRESS on the strip.
//
// NO SERVER YET: while ACCOUNT_API is empty nothing is sent anywhere, and visitors never
// see the card or the button. Both are shown in debug mode only (D key), to be judged;
// the debug panel's SIGN-IN CARD button opens it (Shift: as seen in the TikTok browser).
// When the account service exists, set ACCOUNT_API to its address: the card then goes live.

const Signin = (function () {
  'use strict';

  const ACCOUNT_API = '';                 // address of the account service (empty = not built yet)
  const KEY = 'kanaputz_signin';          // { objects: [...], askedFirst, askedReturn, signedIn }
  const OBJECTS_BEFORE_ASKING = 3;

  // THE SENDER is named by its registered Chinese name only, never by its English name and
  // never with a Shilin address: the English name leads straight to where the Source is,
  // which the story gives away in Wave 5 only (decided 29 Dec 2026).
  // Texts by language (only English exists; the others fall back to it)
  const TEXT = {
    en: {
      title: 'Save your progress',
      why: 'New content appears on this desk over the coming days. {where} If the browser clears its data, or if you change device, you start again from the beginning.',
      here: 'Your progress is kept in this browser only.',
      inApp: 'You are in the {app} browser, which may not remember you next time.',
      offer: 'Leave your email to keep your progress everywhere, and to be told when new content arrives.',
      email: 'email address',
      news: 'Also send me news from the Kanaputz world.',
      privacyLink: 'What happens to my address?',
      privacy: 'Kanaputz is a project of 以太藝術有限公司, Taipei, Taiwan, which uses your address to keep your progress and to tell you when new content arrives. News about the Kanaputz world is sent only if you tick the box. Every mail has a link that stops them. Questions, or to have your data deleted: hello@kanaputz.com.',
      save: 'SAVE MY PROGRESS',
      later: 'Not now',
      bad: 'Please check the email address.',
      preview: 'Preview only: the sign-in is not connected yet. Nothing was sent.',
      sent: 'Check your mail: the link in it brings you back here, signed in.',
      failed: 'That did not work. Please try again in a moment.',
      strip: 'SAVE MY PROGRESS'
    }
  };
  const t = () => TEXT[(window.KanaputzLang && KanaputzLang.get()) || 'en'] || TEXT.en;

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
  const live = () => !!ACCOUNT_API;
  const available = () => (live() || debugOn()) && !mem.signedIn;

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
        <p class="signin-msg" role="status" hidden></p>
        <div class="signin-actions">
          <button type="submit" class="signin-save"></button>
          <button type="button" class="signin-later"></button>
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
    q('.signin-later').addEventListener('click', close);
    q('.signin-privacy-link').addEventListener('click', () => { q('.signin-privacy').hidden = !q('.signin-privacy').hidden; });
    q('.signin-card').addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    return card;
  }

  function say(text, kind) {
    const m = card.querySelector('.signin-msg');
    m.textContent = text;
    m.dataset.kind = kind || '';
    m.hidden = !text;
  }

  // `app` forces the in-app wording (debug)
  function open(app) {
    build();
    const x = t(), q = (s) => card.querySelector(s);
    const inApp = app || inAppBrowser();
    q('.signin-title').textContent = x.title;
    q('.signin-why').textContent = x.why.replace('{where}', inApp ? x.inApp.replace('{app}', inApp) : x.here);
    q('.signin-offer').textContent = x.offer;
    q('.signin-email').placeholder = x.email;
    q('.signin-email').setAttribute('aria-label', x.email);
    q('.signin-news span').textContent = x.news;
    q('.signin-privacy-link').textContent = x.privacyLink;
    q('.signin-privacy').textContent = x.privacy;
    q('.signin-privacy').hidden = true;
    q('.signin-save').textContent = x.save;
    q('.signin-later').textContent = x.later;
    say('');
    card.hidden = false;
  }
  function close() { if (card) card.hidden = true; }

  async function submit() {
    const x = t();
    const email = card.querySelector('.signin-email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say(x.bad, 'bad'); return; }
    if (!live()) { say(x.preview, 'bad'); return; }      // nothing leaves the browser
    const btn = card.querySelector('.signin-save');
    btn.disabled = true;
    try {
      const clock = WaveSystem.getClock();
      const r = await fetch(ACCOUNT_API + '/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          news: card.querySelector('[name=news]').checked,
          firstVisit: WaveSystem.getFirstVisit(),
          lang: (window.KanaputzLang && KanaputzLang.get()) || 'en',
          storyDay: Math.floor(clock.story)
        })
      });
      if (!r.ok) throw new Error(String(r.status));
      say(x.sent, 'ok');
    } catch (e) {
      say(x.failed, 'bad');
    }
    btn.disabled = false;
  }

  // SAVE MY PROGRESS on the strip
  function paintStrip() {
    const b = document.getElementById('strip-save');
    if (!b) return;
    b.textContent = t().strip;
    const show = available();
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
    if (!live() || mem.signedIn || mem.askedFirst || !WaveSystem.isFirstVisit()) return;
    if (mem.objects.length >= OBJECTS_BEFORE_ASKING) {
      mem.askedFirst = true; save();
      setTimeout(() => open(), 600);     // once the view has closed
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    load();
    const b = document.getElementById('strip-save');
    if (b) b.addEventListener('click', (e) => { e.stopPropagation(); open(); });
    paintStrip();
    // debug mode switches the preview on and off
    const room = document.getElementById('room');
    if (room) new MutationObserver(paintStrip).observe(room, { attributes: true, attributeFilter: ['class'] });
    // The first return visit, not signed in: once, a moment after the desk is there
    if (live() && !mem.signedIn && !mem.askedReturn && !WaveSystem.isFirstVisit()) {
      mem.askedReturn = true; mem.askedFirst = true; save();
      setTimeout(() => open(), 2500);
    }
  });
  document.addEventListener('kanaputz:closed', (e) => objectClosed(e.detail && e.detail.view));
  document.addEventListener('kanaputz:lang', paintStrip);

  return { open, close, available };
})();
