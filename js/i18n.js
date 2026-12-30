// ============================================================
// KANAPUTZ OBSERVATORY — the texts in the chosen language
// ============================================================
// English is the site as written: data.js, the page and the programs hold it.
// For a Chinese choice (js/lang.js), index.html loads js/text.<code>.js before this
// file: one table  identifier -> text, made by tools/translation-to-js.py from the
// translation check file. This file then
//   - replaces the story texts in the data of data.js, by their identifiers
//     (term-<#>, map-<ID>.city/.place/.text, page-<n>.date/.text/.margin,
//     pin-<#> or pin-<#>.m, uv-<#>, sys.<line>, safe.teaser.*, source.*);
//   - replaces the labels written in the page (PAGE_TEXTS below);
//   - gives every program  tr(identifier, english): the text in the chosen
//     language, or the English one when the table has none.
// A change of language reloads the page: every view is then drawn again from
// the right texts. Loaded after data.js and before the programs that draw.
// Text inside pictures (camera prints, tape labels, the TAIPEI button) stays English.

const KanaputzText = (() => {
  const lang = KanaputzLang.get();
  const T = (window.KANAPUTZ_TEXT || {})[lang] || null;
  const tr = (id, en) => (T && typeof T[id] === 'string' && T[id]) ? T[id] : en;
  const put = (obj, key, id) => { if (obj && T[id]) obj[key] = T[id]; };

  function applyData() {
    SIGHTINGS.forEach(s => put(s, 'description', s.uid));
    Object.keys(TERMINAL_LINES).forEach(k => put(TERMINAL_LINES, k, 'sys.' + k));
    MAP_SIGHTINGS.forEach(d => { put(d, 'city', d.uid + '.city'); put(d, 'location', d.uid + '.place'); put(d, 'description', d.uid + '.text'); });
    SHILIN_DOTS.forEach(d => { put(d, 'location', d.uid + '.place'); put(d, 'description', d.uid + '.text'); });
    JOURNAL_PAGES.forEach(p => { put(p, 'date', p.uid + '.date'); put(p, 'text', p.uid + '.text'); put(p, 'marginNote', p.uid + '.margin'); });
    PINBOARD_ITEMS.forEach(i => { if (i.type === 'postit') put(i, 'text', i.uid + (i.author === 'm' ? '.m' : '')); });
    PINBOARD_UV.forEach(u => put(u, 'text', u.uid));
    put(SAFE_TEASER, 'title', 'safe.teaser.title'); put(SAFE_TEASER, 'text', 'safe.teaser.text');
    put(SOURCE_MONITOR.pre, 'status', 'source.pre.status'); put(SOURCE_MONITOR.pre, 'feed', 'source.pre.feed');
    put(SOURCE_MONITOR.live, 'status', 'source.live.status'); put(SOURCE_MONITOR.live, 'feed', 'source.live.feed');
    put(SOURCE_MONITOR.live, 'action', 'source.live.button');
  }

  // Labels written in index.html: [selector, identifier, how]. how: 'title' = the hover
  // hint; a string with {t} = the label keeps its sign (an arrow, the torch)
  const PAGE_TEXTS = [
    ['#rotate-prompt p, .rotate-prompt p, .rotate-device p', 'ui.rotate'],
    ['.crt-brand', 'ui.map.network'],
    ['#map-zoom-btn', 'ui.map.zoom.hint', 'title'],
    ['#map-zoom-out', 'ui.map.back.hint', 'title'],
    ['#map-zoom-out', 'ui.map.global', '⊖ {t}'],
    ['.pinboard-header', 'ui.pinboard.title'],
    ['#uv-toggle', 'ui.pinboard.uv.hint', 'title'],
    ['#uv-toggle', 'ui.pinboard.uv', '🔦 {t}'],
    ['#journal-prev', 'ui.notebook.prev', '◂ {t}'],
    ['#journal-next', 'ui.notebook.next', '{t} ▸'],
    ['#cassette-play', 'ui.tape.play', 'title'],
    ['#cassette-stop', 'ui.tape.stop', 'title'],
    ['#cassette-rewind', 'ui.tape.rewind', 'title'],
    ['.safe-plate', 'ui.safe.plate'],
    ['#safe-display', 'ui.safe.locked'],
    ['#dossier-contents', 'ui.dossier.contents'],
    ['#dossier-prev', 'ui.dossier.back', '◀ {t}'],
    ['#dossier-next', 'ui.dossier.next', '{t} ▶'],
    ['.source-header', 'source.title']
  ];
  function applyPage() {
    if (T['ui.page.title']) document.title = T['ui.page.title'];
    PAGE_TEXTS.forEach(([sel, id, how]) => {
      if (!T[id]) return;
      document.querySelectorAll(sel).forEach(el => {
        if (how === 'title') el.title = T[id];
        else el.textContent = how ? how.replace('{t}', T[id]) : T[id];
      });
    });
  }

  if (T) {
    applyData();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyPage);
    else applyPage();
  }
  document.addEventListener('kanaputz:lang', () => { location.reload(); });

  // tables of interface texts (strip.js, signin.js): the English table with every
  // text the chosen language has, by  <prefix>.<key>  (one level of nesting)
  function table(prefix, en) {
    if (!T) return en;
    const out = {};
    Object.keys(en).forEach(k => {
      if (en[k] && typeof en[k] === 'object') { out[k] = {}; Object.keys(en[k]).forEach(k2 => { out[k][k2] = tr(prefix + '.' + k + '.' + k2, en[k][k2]); }); }
      else out[k] = tr(prefix + '.' + k, en[k]);
    });
    return out;
  }

  return { tr, table, lang, chinese: !!T };
})();
const tr = KanaputzText.tr;

window.KanaputzText = KanaputzText;   // a const is not a property of window: the programs ask for window.KanaputzText
