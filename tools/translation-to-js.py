# -*- coding: utf-8 -*-
"""The Chinese texts of the site, from the translation check file.

    python tools/translation-to-js.py <kanaputz_translation_check_vN.docx>

Reads the four-column tables of the check file (row number, identifier, English, Chinese)
and writes js/text.zh-TW.js and js/text.zh-CN.js: one table  identifier -> text  each.
The Simplified table is converted from the Traditional one (OpenCC, Taiwan phrases to
mainland ones). Remarks of the checker (bold red text between square brackets) are left out.
In a cell, breaks become <br><br> or <br>, whichever the English text of the row uses.
The dossier's rows (dossier.*) and the mails' rows (mail.*, mailpage.*) are not written:
the dossier ships encrypted and the mails are the account service's.
Needs: pip install python-docx opencc-python-reimplemented
"""
import io, json, os, re, sys
import docx
from docx.oxml.ns import qn
from opencc import OpenCC

src = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = ('dossier.', 'mail.', 'mailpage.')
TOKEN = r'\{\w+\}|\[/?(?:u|black|later)\]|%%'

def is_remark(run):
    c = run.font.color
    return bool(run.bold) and c is not None and c.type is not None and str(c.rgb) == 'C00000'

def cell_text(cell):
    paras = []
    for p in cell.paragraphs:
        out = ''
        for r in p.runs:
            if is_remark(r): continue
            for node in r._r:
                if node.tag == qn('w:t'): out += node.text or ''
                elif node.tag in (qn('w:br'), qn('w:cr')): out += '<br>'
        paras.append(re.sub(r'[ \t]+', ' ', out).strip())
    return '<br><br>'.join(p for p in paras if p)

table = {}; english = {}
for t in docx.Document(src).tables:
    for row in t.rows:
        c = row.cells
        if len(c) < 4: continue
        ident = c[1].text.strip()
        if not ident or ident.startswith(SKIP): continue
        assert ident not in table, 'identifier twice: ' + ident
        en = cell_text(c[2]); zh = cell_text(c[3])
        # the breaks of the Chinese follow the English: where the English only has blank lines
        # between paragraphs, every break of the Chinese is one (a checker's line break included)
        lone = re.search(r'(?<!<br>)<br>(?!<br>)', en)
        zh = re.sub(r'(?:<br>)+', '<br>' if lone or '<br>' not in en else '<br><br>', zh)
        table[ident] = zh; english[ident] = en

bad = [i for i in table if sorted(re.findall(TOKEN, table[i])) != sorted(re.findall(TOKEN, english[i]))]
assert not bad, 'placeholders or markers differ from the English in: ' + ', '.join(bad)
empty = [i for i in table if not table[i]]
assert not empty, 'empty rows: ' + ', '.join(empty)

cc = OpenCC('tw2sp')
def simplified(s):
    # the tokens and Latin words are kept as they are
    s = s.translate(str.maketrans('「」『』', '“”‘’'))   # mainland quotation marks
    return ''.join(part if re.fullmatch(TOKEN + r'|<br>', part) else cc.convert(part) for part in re.split('(' + TOKEN + r'|<br>)', s))

for code, conv in (('zh-TW', lambda s: s), ('zh-CN', simplified)):
    body = json.dumps({k: conv(v) for k, v in table.items()}, ensure_ascii=False, indent=0)
    path = os.path.join(root, 'js', 'text.' + code + '.js')
    io.open(path, 'w', encoding='utf-8', newline='\n').write(
        '// MADE BY tools/translation-to-js.py FROM THE TRANSLATION CHECK FILE: DO NOT EDIT BY HAND.\n'
        '// The texts of the site in ' + code + ', by identifier. Read by js/i18n.js.\n'
        'window.KANAPUTZ_TEXT = window.KANAPUTZ_TEXT || {};\n'
        'window.KANAPUTZ_TEXT[' + json.dumps(code) + '] = ' + body + ';\n')
    print(path, len(table), 'texts', os.path.getsize(path), 'bytes')
