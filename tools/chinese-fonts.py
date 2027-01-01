# -*- coding: utf-8 -*-
"""The Chinese fonts of the site, cut down to the characters the site uses.

    python -I -X utf8 tools/chinese-fonts.py <folder with the source fonts> [<translation check file>]

The check file (kanaputz_translation_check_vN.docx) gives the characters of the dossier, which is
not in js/text.zh-*.js; without it the typed font covers the dossier only by the system font.

Run it again after every change to js/text.zh-*.js (a new character would otherwise be
drawn in the visitor's own system font). It writes, in assets/fonts/:

    zh-hand-tw.woff2   the researcher, Traditional   (Yozai)
    zh-hand-cn.woff2   the researcher, Simplified    (Yozai)
    zh-m-tw.woff2      M., Traditional               (ChenYuluoyan Thin)
    zh-m-cn.woff2      M., Simplified                (Long Cang: ChenYuluoyan has no
                                                      Simplified characters)
    zh-screen-tw.woff2 the screens, Traditional      (Fusion Pixel 12)
    zh-screen-cn.woff2 the screens, Simplified       (Fusion Pixel 12)
    zh-typed-tw.woff2  typed pages, Traditional      (Zhuque Fangsong)
    zh-typed-cn.woff2  typed pages, Simplified       (Zhuque Fangsong)
    OFL-chinese-fonts.txt   whose fonts these are, and their licence

The source fonts (Yozai-Regular.ttf, ChenYuluoyan-Thin.ttf, LongCang-Regular.ttf,
fusion-pixel-12px-proportional-zh_hant.ttf / -zh_hans.ttf, ZhuqueFangsong-Regular.ttf) are
kept outside the repository, in "backup observatory assets/assets/chinese fonts".
All are under the SIL Open Font License 1.1; the cut-down files carry another
family name, as that licence asks for a changed font.

Needs: fonttools, brotli; with a check file also python-docx and opencc.
"""
import io, json, os, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
OUT = os.path.join(REPO, 'assets', 'fonts')

# what is written by hand: the notebook, the pinboard, the UV writing, the notebook's buttons
HAND = ('page-', 'pin-', 'uv-', 'ui.notebook.')
FONTS = [  # file written, source font, language, M.'s notes or the researcher, family name inside the file
    ('zh-hand-tw.woff2', 'Yozai-Regular.ttf', 'zh-TW', False, 'Kanaputz Hand TC'),
    ('zh-hand-cn.woff2', 'Yozai-Regular.ttf', 'zh-CN', False, 'Kanaputz Hand SC'),
    ('zh-m-tw.woff2', 'ChenYuluoyan-Thin.ttf', 'zh-TW', True, 'Kanaputz M TC'),
    ('zh-m-cn.woff2', 'LongCang-Regular.ttf', 'zh-CN', True, 'Kanaputz M SC'),
    ('zh-screen-tw.woff2', 'fusion-pixel-12px-proportional-zh_hant.ttf', 'zh-TW', 'screen', 'Kanaputz Screen TC'),
    ('zh-screen-cn.woff2', 'fusion-pixel-12px-proportional-zh_hans.ttf', 'zh-CN', 'screen', 'Kanaputz Screen SC'),
    ('zh-typed-tw.woff2', 'ZhuqueFangsong-Regular.ttf', 'zh-TW', 'typed', 'Kanaputz Typed TC'),
    ('zh-typed-cn.woff2', 'ZhuqueFangsong-Regular.ttf', 'zh-CN', 'typed', 'Kanaputz Typed SC'),
]
# the typed pages: the safe's pages, the Source's feed line, the labels; the dossier comes from the check file
TYPED = ('safe.', 'source.', 'ui.')
DOSSIER = {}   # language -> the dossier's texts


def table(code):
    s = io.open(os.path.join(REPO, 'js', 'text.%s.js' % code), encoding='utf-8').read()
    return json.loads(s[s.index('] = ') + 4:].rstrip().rstrip(';'))


def dossier(check):
    import docx
    from docx.oxml.ns import qn
    from opencc import OpenCC
    def remark(r):
        c = r.font.color
        return bool(r.bold) and c is not None and c.type is not None and str(c.rgb) == 'C00000'
    tw = []
    for t in docx.Document(check).tables:
        for row in t.rows:
            c = row.cells
            if len(c) >= 4 and c[1].text.strip().startswith('dossier.'):
                tw.append(''.join((n.text or '') for p in c[3].paragraphs for r in p.runs if not remark(r) for n in r._r if n.tag == qn('w:t')))
    cc = OpenCC('tw2sp')
    DOSSIER['zh-TW'] = tw; DOSSIER['zh-CN'] = [cc.convert(x) for x in tw]
    print('dossier: %d texts from the check file' % len(tw))


def characters(code, m):
    out = set()
    texts = []
    for k, v in table(code).items():
        if m == 'screen':
            if not k.startswith(HAND): texts.append(v)
        elif m == 'typed':
            if k.startswith(TYPED) and not k.startswith(HAND): texts.append(v)
        elif k.startswith(HAND) and k.endswith('.m') == m:
            texts.append(v)
    if m == 'typed': texts += DOSSIER.get(code, [])
    for v in texts:
        out |= {c for c in re.sub(r'<br>|\[/?\w+\]', '', v) if ord(c) >= 0x2E80 or c in '…—·“”‘’'}
    return out


def main(src, check=None):
    if check: dossier(check)
    notes = []
    for name, font, code, m, family in FONTS:
        path = os.path.join(src, font)
        need = characters(code, m)
        have = set(TTFont(path, lazy=True).getBestCmap())
        missing = sorted(c for c in need if ord(c) not in have and ord(c) >= 0x2E80)
        o = subset.Options()
        o.flavor = 'woff2'; o.hinting = False; o.notdef_outline = True; o.name_IDs = [0, 1, 2, 3, 4, 6, 13, 14]
        ft = subset.load_font(path, o)
        if not any(r.nameID == 0 for r in ft['name'].names) or font not in [n[1] for n in notes]:
            notes.append((name, font, ft['name'].getDebugName(1), (ft['name'].getDebugName(0) or '').strip()))
        ss = subset.Subsetter(o); ss.populate(text=''.join(sorted(need))); ss.subset(ft)
        for rec in ft['name'].names:
            if rec.nameID in (1, 4): rec.string = family
            elif rec.nameID == 6: rec.string = family.replace(' ', '')
            elif rec.nameID == 3: rec.string = family + ' (cut down for the Kanaputz Observatory)'
        subset.save_font(ft, os.path.join(OUT, name), o)
        print('%-18s %4d characters, %3d KB%s' % (name, len(need), round(os.path.getsize(os.path.join(OUT, name)) / 1024),
              '  MISSING in %s: %s' % (font, ''.join(missing)) if missing else ''))
    with io.open(os.path.join(OUT, 'OFL-chinese-fonts.txt'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('The Chinese fonts in this folder are cut-down copies (only the characters the site\n'
                'uses, under another family name) of fonts published under the SIL Open Font License, Version 1.1:\n'
                'https://openfontlicense.org\n\n')
        for name, font, family, copyright_ in notes:
            f.write('%s  from  %s\n    %s\n\n' % (name, family, copyright_.replace('\n', '\n    ')))
        f.write('Made by tools/chinese-fonts.py.\n')


if __name__ == '__main__':
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    main(*sys.argv[1:])
