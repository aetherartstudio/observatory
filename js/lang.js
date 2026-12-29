// ============================================================
// KANAPUTZ — choice of language
// ============================================================
// Three languages: English, Traditional Chinese, Simplified Chinese.
// The choice is made on the entry page (landing/) or with the menu on the
// desk, and kept in localStorage under KEY — the entry page and the
// Observatory share one address, so they share that key.
//
// Order of preference: ?lang= in the address (links in mails), then the
// stored choice, then the browser's own language.
//
// ONLY ENGLISH HAS CONTENT TODAY. A Chinese choice is remembered and marked
// on <html> (lang attribute, data-lang), and every text stays English until
// the translation phase. Listen for 'kanaputz:lang' to repaint when it changes.

const KanaputzLang = (() => {
  const KEY = 'kanaputz_lang';
  const LANGS = [
    { code: 'en',    html: 'en',      short: 'EN', name: 'English' },
    { code: 'zh-TW', html: 'zh-Hant', short: '繁', name: '繁體中文' },
    { code: 'zh-CN', html: 'zh-Hans', short: '简', name: '简体中文' }
  ];

  // any spelling of a language tag → one of the three codes, or null
  function normalise(tag) {
    if (!tag) return null;
    const t = String(tag).toLowerCase().replace(/_/g, '-');
    if (t === 'en' || t.indexOf('en-') === 0) return 'en';
    if (t.indexOf('zh') !== 0) return null;
    if (/hant|-tw|-hk|-mo/.test(t)) return 'zh-TW';
    return 'zh-CN';
  }

  function fromAddress() {
    try { return normalise(new URLSearchParams(location.search).get('lang')); } catch (e) { return null; }
  }
  function stored() {
    try { return normalise(localStorage.getItem(KEY)); } catch (e) { return null; }
  }
  function fromBrowser() {
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
    for (let i = 0; i < list.length; i++) {
      const code = normalise(list[i]);
      if (code) return code;
    }
    return null;
  }

  let current = fromAddress() || stored() || fromBrowser() || 'en';
  // a language asked for in the address is a choice: keep it
  if (fromAddress()) { try { localStorage.setItem(KEY, current); } catch (e) { /* storage blocked */ } }

  function info(code) { return LANGS.filter(l => l.code === code)[0] || LANGS[0]; }

  function mark() {
    const root = document.documentElement;
    root.lang = info(current).html;
    root.setAttribute('data-lang', current);
    document.querySelectorAll('[data-lang-opt]').forEach(el => {
      const on = el.getAttribute('data-lang-opt') === current;
      el.classList.toggle('active', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function set(code) {
    const next = normalise(code);
    if (!next || next === current) return;
    current = next;
    try { localStorage.setItem(KEY, current); } catch (e) { /* storage blocked */ }
    mark();
    document.dispatchEvent(new CustomEvent('kanaputz:lang', { detail: { lang: current } }));
  }

  // One listener for every language button on the page (data-lang-opt="code").
  // The click stops here: on the desk it must not count as a click on the picture.
  function bind() {
    mark();
    document.addEventListener('click', e => {
      const opt = e.target.closest && e.target.closest('[data-lang-opt]');
      if (!opt) return;
      e.stopPropagation();
      set(opt.getAttribute('data-lang-opt'));
    }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();

  return { get: () => current, set, list: () => LANGS.slice(), info, KEY };
})();
