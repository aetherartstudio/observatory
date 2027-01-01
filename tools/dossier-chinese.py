# -*- coding: utf-8 -*-
"""The dossier in Chinese: safe-dossier.zh-TW.json and safe-dossier.zh-CN.json, written next to
safe-dossier.json (in "text assets for observatory", outside this repo: the readable dossier
never belongs here).

    python -X utf8 tools/dossier-chinese.py <safe-dossier.json> <translation check file>
    node tools/encrypt-dossier.mjs <safe-dossier.json> <code>      (encrypts the three languages)

The Chinese comes from the rows dossier.* of the check file (kanaputz_translation_check_vN.docx);
the checker's remarks (bold red) are left out. Simplified is converted from Traditional (OpenCC,
mainland quotation marks). The tool stops when the check file's English is not the dossier's
English: the dossier changed, and the translation file must be made again first.

Needs: python-docx, opencc.
"""
import copy, io, json, os, re, sys
import docx
from docx.oxml.ns import qn
from opencc import OpenCC


def is_remark(run):
    c = run.font.color
    return bool(run.bold) and c is not None and c.type is not None and str(c.rgb) == 'C00000'


def cell_text(cell, remarks=False):
    out = []
    for p in cell.paragraphs:
        t = ''
        for r in p.runs:
            if not remarks and is_remark(r): continue
            for n in r._r:
                if n.tag == qn('w:t'): t += n.text or ''
                elif n.tag in (qn('w:br'), qn('w:cr')): t += '\n'
        out.append(t)
    return '\n'.join(out).strip()


cc = OpenCC('tw2sp')
def simplified(s):
    return cc.convert(s).translate(str.maketrans('「」『』', '“”‘’'))

norm = lambda s: re.sub(r'\s+', ' ', s or '').strip()


def main(src, check):
    dos = json.load(io.open(src, encoding='utf-8'))
    rows = {}
    for t in docx.Document(check).tables:
        for row in t.rows:
            c = row.cells
            if len(c) >= 4 and c[1].text.strip().startswith('dossier.'):
                rows[c[1].text.strip()] = (cell_text(c[2], True), cell_text(c[3]))
    used, faults = set(), []

    def zh(ident, english):
        if english is None or not str(english).strip(): return english
        if ident not in rows: faults.append('%s: no row in the check file' % ident); return english
        used.add(ident)
        en, tw = rows[ident]
        if norm(en) != norm(english): faults.append('%s: the English differs from the dossier' % ident)
        if not tw: faults.append('%s: no Chinese' % ident)
        return tw

    out = copy.deepcopy(dos)
    out['title'] = zh('dossier.title', dos.get('title'))
    if dos.get('subtitle') is not None: out['subtitle'] = zh('dossier.subtitle', dos.get('subtitle'))
    for si, s in enumerate(out['sections'], 1):
        s['title'] = zh('dossier.s%02d.title' % si, s['title'])
        for bi, b in enumerate(s['blocks'], 1):
            i = 'dossier.s%02d.b%02d' % (si, bi)
            if 'lines' in b:
                lines = zh(i, '\n'.join(b['lines'])).split('\n')
                if len(lines) != len(b['lines']): faults.append('%s: %d lines in English, %d in Chinese' % (i, len(b['lines']), len(lines)))
                b['lines'] = lines
            elif b.get('who'): b['text'] = zh(i + '.' + b['who'].strip('.').lower(), b['text'])
            else: b['text'] = zh(i, b.get('text'))
    for k in sorted(set(rows) - used): faults.append('%s: a row of the check file that the dossier no longer has' % k)
    if faults:
        sys.exit('NOTHING WRITTEN:\n  ' + '\n  '.join(faults))

    def convert(x):
        if isinstance(x, str): return simplified(x)
        if isinstance(x, list): return [convert(v) for v in x]
        if isinstance(x, dict): return {k: (v if k in ('type', 'style', 'who') else convert(v)) for k, v in x.items()}
        return x
    base = re.sub(r'\.json$', '', src)
    for code, doc in (('zh-TW', out), ('zh-CN', convert(out))):
        path = '%s.%s.json' % (base, code)
        with io.open(path, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(doc, f, ensure_ascii=False, indent=1)
        print('%s: %d texts' % (os.path.basename(path), len(used)))


if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
