// ============================================================
// KANAPUTZ OBSERVATORY — the strip at the foot of the desk
// ============================================================
// One short line, outside the story, that tells a visitor new content is coming and in
// how long: NEW CONTENT IN 3 H — or, when something arrived since their last visit,
// NEW: PINBOARD 2, NOTEBOOK 1 · MORE IN 9 H. A countdown, never a clock time (visitors
// are in every time zone); no wave, no day, no word about catching up. Nothing is shown
// before launch, or once everything has been released and seen.
// The figures come from WaveSystem.getStrip(), which follows the visitor's own clock.

(function () {
  'use strict';

  // The English texts; the Chinese ones come from js/i18n.js under strip.<key>
  const TEXT = {
    en: {
      soon: 'NEW CONTENT IN {t}',
      fresh: 'NEW: {list}',
      more: ' · MORE IN {t}',
      entries: '{n} ENTRIES',
      min: '{n} MIN', hour: '{n} H', days: '{n} DAYS',
      names: { terminal: 'TERMINAL', map: 'MAP', journal: 'NOTEBOOK', pinboard: 'PINBOARD', tapes: 'TAPES' }
    }
  };
  // A longer list of objects becomes "N ENTRIES" (the desk is narrow on a phone); shorter
  // still while SIGN IN (or SIGNED IN) stands beside the line
  const maxList = () => {
    const b = document.getElementById('strip-save');
    const max = (b && !b.hidden) ? 20 : 34;
    return (window.KanaputzText && KanaputzText.chinese) ? Math.round(max * 0.6) : max;   // Chinese characters are wider
  };

  function texts() {
    if (!window.KanaputzText || !KanaputzText.chinese) return TEXT.en;
    const t = KanaputzText.table('strip', TEXT.en);
    if (t.more !== TEXT.en.more) t.more = ' · ' + t.more;      // the table holds the words only
    return t;
  }

  // Minutes below one hour, hours up to 48, days beyond
  function wait(ms, t) {
    const min = ms / 60000;
    if (min < 60) return t.min.replace('{n}', Math.max(1, Math.round(min)));
    const h = min / 60;
    if (h <= 48) return t.hour.replace('{n}', Math.round(h));
    return t.days.replace('{n}', Math.round(h / 24));
  }

  function line() {
    const s = WaveSystem.getStrip();
    if (!s) return '';
    const t = texts();
    const next = s.nextInMs === null ? '' : wait(s.nextInMs, t);
    const kinds = Object.keys(s.fresh).filter(k => s.fresh[k] > 0);
    if (!kinds.length) return next ? t.soon.replace('{t}', next) : '';
    let list = kinds.map(k => t.names[k] + ' ' + s.fresh[k]).join(', ');
    if (list.length > maxList()) {
      list = t.entries.replace('{n}', kinds.reduce((n, k) => n + s.fresh[k], 0));
    }
    return t.fresh.replace('{list}', list) + (next ? t.more.replace('{t}', next) : '');
  }

  function paint() {
    const el = document.getElementById('strip-line');
    if (!el) return;
    const txt = line();
    el.textContent = txt;
    el.hidden = !txt;
  }

  document.addEventListener('DOMContentLoaded', () => {
    paint();
    setInterval(paint, 30000);
  });
  document.addEventListener('wavechange', paint);
  document.addEventListener('kanaputz:opened', paint);
  document.addEventListener('kanaputz:strip', paint);
  document.addEventListener('kanaputz:lang', paint);
})();
